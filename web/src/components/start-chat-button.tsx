"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiFetch, getErrorMessage, getToken } from "@/lib/api-client";

type Props = {
  listingId: string;
};

export function StartChatButton({ listingId }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onClick() {
    if (!getToken()) {
      router.push("/connexion");
      return;
    }

    setLoading(true);
    setError(null);

    const res = await apiFetch<{ conversation: { id: string } }>(
      "/api/conversations",
      {
        method: "POST",
        body: JSON.stringify({ listingId }),
      }
    );
    setLoading(false);

    if (!res.ok || !res.data?.conversation) {
      setError(getErrorMessage(res.raw, "Impossible d'ouvrir le chat"));
      return;
    }

    router.push(`/messages/${res.data.conversation.id}`);
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={onClick}
        disabled={loading}
        className="rounded-lg border border-emerald-700 px-4 py-2 text-sm text-emerald-800 hover:bg-emerald-50 disabled:opacity-60"
      >
        {loading ? "Ouverture..." : "Contacter le vendeur"}
      </button>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
