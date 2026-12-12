"use client";

import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { apiFetch, getErrorMessage } from "@/lib/api-client";

type Message = {
  id: string;
  body: string;
  senderId: string;
  createdAt: string;
  sender: { id: string; name: string | null; role: string | null };
};

type Conversation = {
  id: string;
  listing: { id: string; title: string; city: string };
  buyer: { id: string; name: string | null };
  seller: { id: string; name: string | null };
};

type PublicUser = { id: string };

export default function ConversationPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const [user, setUser] = useState<PublicUser | null>(null);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  async function load() {
    const me = await apiFetch<{ user: PublicUser }>("/api/auth/me");
    if (!me.ok || !me.data?.user) {
      router.push("/connexion");
      return;
    }
    setUser(me.data.user);

    const res = await apiFetch<{
      conversation: Conversation;
      messages: Message[];
    }>(`/api/conversations/${params.id}/messages`);

    if (!res.ok || !res.data) {
      setError(getErrorMessage(res.raw, "Conversation introuvable"));
      setLoading(false);
      return;
    }

    setConversation(res.data.conversation);
    setMessages(res.data.messages);
    setLoading(false);
  }

  useEffect(() => {
    if (!params.id) return;
    load();
    const timer = setInterval(load, 8000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function onSend(event: FormEvent) {
    event.preventDefault();
    if (!body.trim()) return;

    setSending(true);
    setError(null);

    const res = await apiFetch<{ message: Message }>(
      `/api/conversations/${params.id}/messages`,
      {
        method: "POST",
        body: JSON.stringify({ body }),
      }
    );
    setSending(false);

    if (!res.ok || !res.data?.message) {
      setError(getErrorMessage(res.raw, "Envoi impossible"));
      return;
    }

    setMessages((prev) => [...prev, res.data!.message]);
    setBody("");
  }

  if (loading) return <p className="text-stone-600">Chargement...</p>;
  if (!conversation) {
    return <p className="text-red-600">{error ?? "Conversation introuvable"}</p>;
  }

  const other =
    user?.id === conversation.buyer.id
      ? conversation.seller.name ?? "Producteur"
      : conversation.buyer.name ?? "Acheteur";

  return (
    <div className="flex h-[70vh] flex-col rounded-2xl border bg-white">
      <div className="border-b px-4 py-3">
        <Link href="/messages" className="text-sm text-emerald-800 underline">
          ← Messages
        </Link>
        <h1 className="mt-1 font-semibold">{conversation.listing.title}</h1>
        <p className="text-sm text-stone-600">
          Avec {other} · {conversation.listing.city}
        </p>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.map((message) => {
          const mine = message.senderId === user?.id;
          return (
            <div
              key={message.id}
              className={`flex ${mine ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                  mine
                    ? "bg-emerald-700 text-white"
                    : "bg-stone-100 text-stone-800"
                }`}
              >
                <p>{message.body}</p>
                <p className={`mt-1 text-[10px] ${mine ? "text-emerald-100" : "text-stone-400"}`}>
                  {new Date(message.createdAt).toLocaleTimeString("fr-FR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            </div>
          );
        })}
        {messages.length === 0 && (
          <p className="text-center text-sm text-stone-500">
            Démarre la discussion. Ne partage pas ton numéro ici.
          </p>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={onSend} className="border-t p-3">
        {error && <p className="mb-2 text-sm text-red-600">{error}</p>}
        <div className="flex gap-2">
          <input
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Écrire un message..."
            className="flex-1 rounded-xl border px-3 py-2 text-sm"
            maxLength={2000}
          />
          <button
            type="submit"
            disabled={sending || !body.trim()}
            className="rounded-xl bg-emerald-700 px-4 py-2 text-sm text-white disabled:opacity-60"
          >
            {sending ? "..." : "Envoyer"}
          </button>
        </div>
      </form>
    </div>
  );
}
