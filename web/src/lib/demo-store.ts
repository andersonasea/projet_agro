const STORE_KEY = "agro_demo_store_v2";

export type DemoUser = {
  id: string;
  phone: string;
  name: string | null;
  role: "BUYER" | "PRODUCER" | "ADMIN" | null;
  city: string | null;
  province: string | null;
};

export type DemoListing = {
  id: string;
  title: string;
  productType: string;
  quantity: number;
  unit: string;
  priceUsd: number;
  city: string;
  description: string | null;
  imageUrl: string | null;
  active: boolean;
  sellerId: string;
  createdAt: string;
};

export type DemoOrder = {
  id: string;
  listingId: string;
  buyerId: string;
  sellerId: string;
  quantity: number;
  totalUsd: number;
  status: string;
  commissionUsd: number | null;
  paymentRef: string | null;
  createdAt: string;
};

export type DemoConversation = {
  id: string;
  listingId: string;
  buyerId: string;
  sellerId: string;
  createdAt: string;
  updatedAt: string;
};

export type DemoMessage = {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  flagged: boolean;
  createdAt: string;
};

export type DemoStore = {
  users: DemoUser[];
  listings: DemoListing[];
  orders: DemoOrder[];
  conversations: DemoConversation[];
  messages: DemoMessage[];
  otps: Record<string, string>;
};

export const DEMO_OTP = "123456";

const PRODUCER_ID = "demo-producer";
const BUYER_ID = "demo-buyer";
const ADMIN_ID = "demo-admin";

function seedStore(): DemoStore {
  return {
    users: [
      {
        id: PRODUCER_ID,
        phone: "+243900000001",
        name: "Jean Producteur",
        role: "PRODUCER",
        city: "Goma",
        province: "Nord-Kivu",
      },
      {
        id: BUYER_ID,
        phone: "+243900000002",
        name: "Marie Acheteuse",
        role: "BUYER",
        city: "Goma",
        province: "Nord-Kivu",
      },
      {
        id: ADMIN_ID,
        phone: "+243900000003",
        name: "Admin Agro",
        role: "ADMIN",
        city: "Kinshasa",
        province: "Kinshasa",
      },
    ],
    listings: [
      {
        id: "demo-listing-tomates",
        title: "Tomates fraîches",
        productType: "Légumes",
        quantity: 200,
        unit: "kg",
        priceUsd: 0.8,
        city: "Goma",
        description: "Récolte du jour, livraison locale possible.",
        imageUrl: null,
        active: true,
        sellerId: PRODUCER_ID,
        createdAt: new Date().toISOString(),
      },
        {
        id: "demo-listing-bananes",
        title: "Bananes plantain",
        productType: "Fruits",
        quantity: 150,
        unit: "kg",
        priceUsd: 0.5,
        city: "Goma",
        description: "Qualité marché, disponible immédiatement.",
        imageUrl: null,
        active: true,
        sellerId: PRODUCER_ID,
        createdAt: new Date().toISOString(),
      },
      {
        id: "demo-listing-manioc",
        title: "Manioc frais",
        productType: "Tubercules",
        quantity: 300,
        unit: "kg",
        priceUsd: 0.35,
        city: "Goma",
        description: "Manioc de saison, idéal pour marchés et restaurants.",
        imageUrl: null,
        active: true,
        sellerId: PRODUCER_ID,
        createdAt: new Date().toISOString(),
      },
      {
        id: "demo-listing-oignons",
        title: "Oignons rouges",
        productType: "Légumes",
        quantity: 80,
        unit: "kg",
        priceUsd: 1.1,
        city: "Goma",
        description: "Oignons fermes, stockés à l'abri de l'humidité.",
        imageUrl: null,
        active: true,
        sellerId: PRODUCER_ID,
        createdAt: new Date().toISOString(),
      },
    ],
    orders: [],
    conversations: [],
    messages: [],
    otps: {},
  };
}

export function loadStore(): DemoStore {
  if (typeof window === "undefined") return seedStore();
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) {
      const seeded = seedStore();
      localStorage.setItem(STORE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as DemoStore;
    if (!parsed.users?.length) return seedStore();
    return parsed;
  } catch {
    return seedStore();
  }
}

export function saveStore(store: DemoStore) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORE_KEY, JSON.stringify(store));
}

export function newId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function tokenFor(userId: string) {
  return `demo_${userId}`;
}

export function userIdFromToken(token: string | null): string | null {
  if (!token?.startsWith("demo_")) return null;
  return token.slice("demo_".length);
}
