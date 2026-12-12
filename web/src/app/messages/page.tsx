"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, getErrorMessage } from "@/lib/api-client";

type Conversation = {
  id: string;
  listing: { id: string; title: string; city: string };
  buyer: { id: string; name: string | null };
  seller: { id: string; name: string | null };
  lastMessage: {
    body: string;
    createdAt: string;
    senderId: string;
  } | null;
};

type PublicUser = { id: string };

export default function MessagesPage() {
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const me = await apiFetch<{ user: PublicUser }>("/api/auth/me");
      if (!me.ok || !me.data?.user) {
        router.push("/connexion");
        return;
      }
      setUser(me.data.user);

      const res = await apiFetch<{ conversations: Conversation[] }>(
        "/api/conversations"
      );
      if (!res.ok) {
        setError(getErrorMessage(res.raw, "Impossible de charger les messages"));
        setLoading(false);
        return;
      }
      setConversations(res.data?.conversations ?? []);
      setLoading(false);
    }
    load();
  }, [router]);

  if (loading) return <p className="text-stone-600">Chargement...</p>;
  if (error) return <p className="text-red-600">{error}</p>;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Messages</h1>
        <p className="text-sm text-stone-600">
          Chat interne acheteur ↔ producteur. Les numéros et WhatsApp sont bloqués.
        </p>
      </div>

      <div className="space-y-3">
        {conversations.map((c) => {
          const other =
            user?.id === c.buyer.id
              ? c.seller.name ?? "Producteur"
              : c.buyer.name ?? "Acheteur";

          return (
            <Link
              key={c.id}
              href={`/messages/${c.id}`}
              className="block rounded-2xl border bg-white p-4 hover:border-emerald-300"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-medium">{c.listing.title}</h2>
                  <p className="text-sm text-stone-600">
                    {other} · {c.listing.city}
                  </p>
                  {c.lastMessage && (
                    <p className="mt-2 line-clamp-1 text-sm text-stone-500">
                      {c.lastMessage.body}
                    </p>
                  )}
                </div>
                {c.lastMessage && (
                  <span className="shrink-0 text-xs text-stone-400">
                    {new Date(c.lastMessage.createdAt).toLocaleDateString("fr-FR")}
                  </span>
                )}
              </div>
            </Link>
          );
        })}
        {conversations.length === 0 && (
          <p className="rounded-2xl border bg-white p-6 text-stone-600">
            Aucune conversation. Ouvre une annonce et clique sur « Contacter le vendeur ».
          </p>
        )}
      </div>
    </div>
  );
}
