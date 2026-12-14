import {
  DEMO_OTP,
  loadStore,
  newId,
  saveStore,
  tokenFor,
  userIdFromToken,
  type DemoListing,
  type DemoStore,
  type DemoUser,
} from "./demo-store";

type DemoResponse<T> = {
  ok: boolean;
  status: number;
  data: T | null;
  raw: unknown;
};

function ok<T>(data: T, status = 200): DemoResponse<T> {
  return { ok: true, status, data, raw: { data } };
}

function fail(status: number, code: string, message: string): DemoResponse<null> {
  const raw = { error: { code, message } };
  return { ok: false, status, data: null, raw };
}

function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("243") && digits.length === 12) return `+${digits}`;
  if (digits.startsWith("0") && digits.length === 10) return `+243${digits.slice(1)}`;
  if (digits.length === 9) return `+243${digits}`;
  if (raw.startsWith("+")) return `+${digits}`;
  return `+${digits}`;
}

function isValidCongolesePhone(phone: string) {
  return /^\+243[0-9]{9}$/.test(phone);
}

function containsContactShare(text: string) {
  return [
    /\+243[\s\-.]?\d{9}/i,
    /\b243[\s\-.]?\d{9}\b/,
    /\b0[89]\d{8}\b/,
    /whats\s*app/i,
    /\bwa\.me\b/i,
  ].some((pattern) => pattern.test(text));
}

function computeCommission(totalUsd: number) {
  return Math.max(totalUsd * 0.06, 0.2);
}

function publicUser(user: DemoUser) {
  return {
    id: user.id,
    phone: user.phone,
    name: user.name,
    role: user.role,
    city: user.city,
    province: user.province,
  };
}

function listingWithSeller(store: DemoStore, listing: DemoListing, revealPhone: boolean) {
  const seller = store.users.find((u) => u.id === listing.sellerId);
  return {
    ...listing,
    seller: {
      id: seller?.id ?? listing.sellerId,
      name: seller?.name ?? "Producteur",
      city: seller?.city ?? listing.city,
      phone: revealPhone ? seller?.phone ?? null : null,
    },
  };
}

function currentUser(store: DemoStore, token: string | null) {
  const userId = userIdFromToken(token);
  if (!userId) return null;
  return store.users.find((u) => u.id === userId) ?? null;
}

function parseBody(options: RequestInit): Record<string, unknown> {
  if (!options.body) return {};
  try {
    return JSON.parse(String(options.body)) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function parsePath(path: string) {
  const url = new URL(path, "http://demo.local");
  return { pathname: url.pathname.replace(/\/$/, "") || "/", search: url.searchParams };
}

export async function handleDemoRequest<T>(
  path: string,
  options: RequestInit = {},
  token: string | null
): Promise<DemoResponse<T>> {
  const method = (options.method ?? "GET").toUpperCase();
  const { pathname, search } = parsePath(path);
  const body = parseBody(options);
  const store = loadStore();
  const user = currentUser(store, token);

  const result = dispatch(method, pathname, search, body, store, user);
  return result as DemoResponse<T>;
}

function dispatch(
  method: string,
  pathname: string,
  search: URLSearchParams,
  body: Record<string, unknown>,
  store: DemoStore,
  user: DemoUser | null
): DemoResponse<unknown> {
  if (method === "POST" && pathname === "/api/auth/request-otp") {
    const phone = normalizePhone(String(body.phone ?? ""));
    if (!isValidCongolesePhone(phone)) {
      return fail(400, "INVALID_PHONE", "Utilise un numéro RDC valide (+243...)");
    }
    store.otps[phone] = DEMO_OTP;
    saveStore(store);
    return ok({ ok: true, phone, devCode: DEMO_OTP });
  }

  if (method === "POST" && pathname === "/api/auth/verify-otp") {
    const phone = normalizePhone(String(body.phone ?? ""));
    const code = String(body.code ?? "");
    if (!isValidCongolesePhone(phone)) return fail(400, "INVALID_PHONE", "Numéro invalide");
    if (code !== DEMO_OTP && store.otps[phone] !== code) {
      return fail(401, "INVALID_OTP", "Code OTP incorrect (démo: 123456)");
    }
    let found = store.users.find((u) => u.phone === phone);
    if (!found) {
      found = {
        id: newId("user"),
        phone,
        name: null,
        role: null,
        city: null,
        province: null,
      };
      store.users.push(found);
      saveStore(store);
    }
    return ok({
      token: tokenFor(found.id),
      needsOnboarding: !found.role || !found.name,
      user: publicUser(found),
    });
  }

  if (method === "GET" && pathname === "/api/auth/me") {
    if (!user) return fail(401, "UNAUTHORIZED", "Non authentifié");
    return ok({ user: publicUser(user) });
  }

  if (method === "POST" && pathname === "/api/auth/onboarding") {
    if (!user) return fail(401, "UNAUTHORIZED", "Non authentifié");
    user.name = String(body.name ?? "").trim() || user.name;
    user.role = body.role === "PRODUCER" ? "PRODUCER" : "BUYER";
    user.city = String(body.city ?? "").trim() || user.city;
    user.province = body.province ? String(body.province) : user.province;
    saveStore(store);
    return ok({ token: tokenFor(user.id), user: publicUser(user) });
  }

  if (method === "GET" && pathname === "/api/listings") {
    const q = (search.get("q") ?? "").trim().toLowerCase();
    const city = (search.get("city") ?? "").trim().toLowerCase();
    const listings = store.listings
      .filter((listing) => listing.active)
      .filter((listing) => !city || listing.city.toLowerCase().includes(city))
      .filter(
        (listing) =>
          !q ||
          listing.title.toLowerCase().includes(q) ||
          listing.productType.toLowerCase().includes(q) ||
          (listing.description ?? "").toLowerCase().includes(q)
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((listing) => listingWithSeller(store, listing, false));
    return ok({ listings });
  }

  const listingMatch = pathname.match(/^\/api\/listings\/([^/]+)$/);
  if (method === "GET" && listingMatch) {
    const listing = store.listings.find((item) => item.id === listingMatch[1] && item.active);
    if (!listing) return fail(404, "LISTING_NOT_FOUND", "Annonce introuvable");
    const paidOrder = user
      ? store.orders.find(
          (order) =>
            order.listingId === listing.id &&
            order.buyerId === user.id &&
            ["PAID", "PREPARING", "DELIVERED", "CONFIRMED", "CLOSED"].includes(order.status)
        )
      : null;
    const reveal = user?.role === "ADMIN" || !!paidOrder;
    return ok({ listing: listingWithSeller(store, listing, reveal) });
  }

  if (method === "POST" && pathname === "/api/listings") {
    if (!user || user.role !== "PRODUCER") {
      return fail(403, "FORBIDDEN", "Accès réservé aux producteurs");
    }
    const listing: DemoListing = {
      id: newId("listing"),
      title: String(body.title ?? ""),
      productType: String(body.productType ?? ""),
      quantity: Number(body.quantity),
      unit: String(body.unit ?? "kg"),
      priceUsd: Number(body.priceUsd),
      city: String(body.city ?? user.city ?? "Goma"),
      description: body.description ? String(body.description) : null,
      imageUrl: body.imageUrl ? String(body.imageUrl) : null,
      active: true,
      sellerId: user.id,
      createdAt: new Date().toISOString(),
    };
    store.listings.unshift(listing);
    saveStore(store);
    return ok({ listing }, 201);
  }

  if (method === "GET" && pathname === "/api/orders") {
    if (!user) return fail(401, "UNAUTHORIZED", "Non authentifié");
    const orders = store.orders
      .filter((order) => order.buyerId === user.id || order.sellerId === user.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((order) => {
        const listing = store.listings.find((item) => item.id === order.listingId);
        const buyer = store.users.find((item) => item.id === order.buyerId);
        const seller = store.users.find((item) => item.id === order.sellerId);
        return {
          ...order,
          listing: listing ?? { title: "Annonce", unit: "kg" },
          buyer: { id: buyer?.id, name: buyer?.name, phone: buyer?.phone },
          seller: { id: seller?.id, name: seller?.name, phone: seller?.phone },
        };
      });
    return ok({ orders });
  }

  if (method === "POST" && pathname === "/api/orders") {
    if (!user || user.role !== "BUYER") {
      return fail(403, "FORBIDDEN", "Accès réservé aux acheteurs");
    }
    const listing = store.listings.find((item) => item.id === body.listingId && item.active);
    if (!listing) return fail(404, "LISTING_UNAVAILABLE", "Annonce indisponible");
    const quantity = Number(body.quantity);
    if (quantity > listing.quantity) {
      return fail(400, "QUANTITY_TOO_HIGH", "Quantité demandée trop élevée");
    }
    const totalUsd = listing.priceUsd * quantity;
    const order = {
      id: newId("order"),
      listingId: listing.id,
      buyerId: user.id,
      sellerId: listing.sellerId,
      quantity,
      totalUsd,
      status: "PENDING_PAYMENT",
      commissionUsd: computeCommission(totalUsd),
      paymentRef: null,
      createdAt: new Date().toISOString(),
    };
    store.orders.unshift(order);
    saveStore(store);
    return ok({ order }, 201);
  }

  const payMatch = pathname.match(/^\/api\/orders\/([^/]+)\/pay$/);
  if (method === "POST" && payMatch) {
    if (!user) return fail(401, "UNAUTHORIZED", "Non authentifié");
    const order = store.orders.find((item) => item.id === payMatch[1]);
    if (!order) return fail(404, "ORDER_NOT_FOUND", "Commande introuvable");
    if (order.buyerId !== user.id) return fail(403, "FORBIDDEN", "Action non autorisée");
    if (order.status !== "PENDING_PAYMENT") {
      return fail(400, "INVALID_ORDER_STATUS", "Commande déjà payée ou clôturée");
    }
    order.status = "PAID";
    order.paymentRef = `DEMO-${Date.now()}`;
    saveStore(store);
    return ok({
      order,
      payment: { provider: "SIMULATED_MOBILE_MONEY", paymentRef: order.paymentRef },
      message: "Paiement simulé (mode démo, sans backend).",
    });
  }

  const statusMatch = pathname.match(/^\/api\/orders\/([^/]+)\/status$/);
  if (method === "PATCH" && statusMatch) {
    if (!user) return fail(401, "UNAUTHORIZED", "Non authentifié");
    const order = store.orders.find((item) => item.id === statusMatch[1]);
    if (!order) return fail(404, "ORDER_NOT_FOUND", "Commande introuvable");
    const nextStatus = String(body.status);
    const isBuyer = order.buyerId === user.id;
    const isSeller = order.sellerId === user.id;
    const allowed =
      (isSeller && nextStatus === "PREPARING" && order.status === "PAID") ||
      (isSeller && nextStatus === "DELIVERED" && order.status === "PREPARING") ||
      (isBuyer && nextStatus === "CONFIRMED" && order.status === "DELIVERED") ||
      user.role === "ADMIN";
    if (!allowed) return fail(403, "STATUS_TRANSITION_FORBIDDEN", "Transition non autorisée");
    order.status = nextStatus;
    saveStore(store);
    return ok({ order });
  }

  if (method === "GET" && pathname === "/api/admin/dashboard") {
    if (!user || user.role !== "ADMIN") return fail(403, "FORBIDDEN", "Accès admin requis");
    const recentOrders = store.orders.slice(0, 10).map((order) => {
      const listing = store.listings.find((item) => item.id === order.listingId);
      const buyer = store.users.find((item) => item.id === order.buyerId);
      const seller = store.users.find((item) => item.id === order.sellerId);
      return {
        id: order.id,
        status: order.status,
        listing: { title: listing?.title ?? "Annonce" },
        buyer: { name: buyer?.name ?? null, phone: buyer?.phone ?? "" },
        seller: { name: seller?.name ?? null, phone: seller?.phone ?? "" },
      };
    });
    return ok({
      stats: {
        users: store.users.length,
        listings: store.listings.length,
        orders: store.orders.length,
      },
      recentOrders,
    });
  }

  if (method === "GET" && pathname === "/api/conversations") {
    if (!user) return fail(401, "UNAUTHORIZED", "Non authentifié");
    const conversations = store.conversations
      .filter((c) => c.buyerId === user.id || c.sellerId === user.id)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((c) => {
        const listing = store.listings.find((item) => item.id === c.listingId);
        const buyer = store.users.find((item) => item.id === c.buyerId);
        const seller = store.users.find((item) => item.id === c.sellerId);
        const last = [...store.messages]
          .filter((m) => m.conversationId === c.id)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
        return {
          id: c.id,
          listing: { id: listing?.id, title: listing?.title ?? "Annonce", city: listing?.city ?? "" },
          buyer: { id: buyer?.id, name: buyer?.name },
          seller: { id: seller?.id, name: seller?.name },
          lastMessage: last
            ? { body: last.body, createdAt: last.createdAt, senderId: last.senderId }
            : null,
        };
      });
    return ok({ conversations });
  }

  if (method === "POST" && pathname === "/api/conversations") {
    if (!user) return fail(401, "UNAUTHORIZED", "Non authentifié");
    if (user.role !== "BUYER" && user.role !== "ADMIN") {
      return fail(403, "FORBIDDEN", "Seuls les acheteurs peuvent contacter un vendeur");
    }
    const listing = store.listings.find((item) => item.id === body.listingId && item.active);
    if (!listing) return fail(404, "LISTING_NOT_FOUND", "Annonce introuvable");
    if (listing.sellerId === user.id) {
      return fail(400, "SELF_CHAT_FORBIDDEN", "Tu ne peux pas chatter sur ta propre annonce");
    }
    let conversation = store.conversations.find(
      (c) => c.listingId === listing.id && c.buyerId === user.id
    );
    if (!conversation) {
      conversation = {
        id: newId("conv"),
        listingId: listing.id,
        buyerId: user.id,
        sellerId: listing.sellerId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      store.conversations.unshift(conversation);
      saveStore(store);
    }
    return ok({ conversation }, 201);
  }

  const messagesMatch = pathname.match(/^\/api\/conversations\/([^/]+)\/messages$/);
  if (messagesMatch) {
    if (!user) return fail(401, "UNAUTHORIZED", "Non authentifié");
    const conversation = store.conversations.find((c) => c.id === messagesMatch[1]);
    if (!conversation) return fail(404, "CONVERSATION_NOT_FOUND", "Conversation introuvable");
    const isParticipant =
      conversation.buyerId === user.id ||
      conversation.sellerId === user.id ||
      user.role === "ADMIN";
    if (!isParticipant) return fail(403, "FORBIDDEN", "Accès non autorisé");

    if (method === "GET") {
      const listing = store.listings.find((item) => item.id === conversation.listingId);
      const buyer = store.users.find((item) => item.id === conversation.buyerId);
      const seller = store.users.find((item) => item.id === conversation.sellerId);
      const messages = store.messages
        .filter((m) => m.conversationId === conversation.id)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .map((m) => {
          const sender = store.users.find((item) => item.id === m.senderId);
          return {
            ...m,
            sender: { id: sender?.id, name: sender?.name, role: sender?.role },
          };
        });
      return ok({
        conversation: {
          ...conversation,
          listing: { id: listing?.id, title: listing?.title ?? "Annonce", city: listing?.city ?? "" },
          buyer: { id: buyer?.id, name: buyer?.name },
          seller: { id: seller?.id, name: seller?.name },
        },
        messages,
      });
    }

    if (method === "POST") {
      const text = String(body.body ?? "").trim();
      if (!text) return fail(400, "VALIDATION_ERROR", "Message invalide");
      if (containsContactShare(text)) {
        return fail(
          400,
          "CONTACT_SHARE_FORBIDDEN",
          "Partage de numéro / WhatsApp interdit dans le chat."
        );
      }
      const message = {
        id: newId("msg"),
        conversationId: conversation.id,
        senderId: user.id,
        body: text,
        flagged: false,
        createdAt: new Date().toISOString(),
      };
      store.messages.push(message);
      conversation.updatedAt = message.createdAt;
      saveStore(store);
      return ok(
        {
          message: {
            ...message,
            sender: { id: user.id, name: user.name, role: user.role },
          },
        },
        201
      );
    }
  }

  return fail(404, "NOT_FOUND", "Endpoint démo introuvable");
}
