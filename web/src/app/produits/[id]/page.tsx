"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CreateOrderForm } from "@/components/create-order-form";
import { StartChatButton } from "@/components/start-chat-button";
import { apiFetch } from "@/lib/api-client";

type Listing = {
  id: string;
  title: string;
  productType: string;
  quantity: number;
  unit: string;
  priceUsd: number;
  city: string;
  description: string | null;
  seller: {
    id: string;
    name: string | null;
    city: string | null;
    phone: string | null;
  };
};

type PublicUser = {
  id: string;
  role: string | null;
};

export default function ProduitDetailPage() {
  const params = useParams<{ id: string }>();
  const [listing, setListing] = useState<Listing | null>(null);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const id = params.id;
    if (!id) return;

    apiFetch<{ listing: Listing }>(`/api/listings/${id}`).then((res) => {
      if (!res.ok || !res.data?.listing) {
        setError("Annonce introuvable");
        return;
      }
      setListing(res.data.listing);
    });

    apiFetch<{ user: PublicUser }>("/api/auth/me").then((res) => {
      setUser(res.ok ? res.data?.user ?? null : null);
    });
  }, [params.id]);

  if (error) {
    return <p className="text-stone-600">{error}</p>;
  }

  if (!listing) {
    return <p className="text-stone-600">Chargement...</p>;
  }

  return (
    <article className="rounded-2xl border bg-white p-6 shadow-sm">
      <p className="text-sm uppercase text-emerald-700">{listing.productType}</p>
      <h1 className="mt-1 text-2xl font-semibold">{listing.title}</h1>
      <p className="mt-3 text-stone-700">{listing.description ?? "Pas de description."}</p>
      <dl className="mt-5 grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-stone-500">Quantité disponible</dt>
          <dd>
            {listing.quantity} {listing.unit}
          </dd>
        </div>
        <div>
          <dt className="text-stone-500">Prix</dt>
          <dd>
            {listing.priceUsd.toFixed(2)} USD / {listing.unit}
          </dd>
        </div>
        <div>
          <dt className="text-stone-500">Ville</dt>
          <dd>{listing.city}</dd>
        </div>
        <div>
          <dt className="text-stone-500">Vendeur</dt>
          <dd>{listing.seller.name ?? "Producteur"}</dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-stone-500">Contact</dt>
          <dd>
            {listing.seller.phone
              ? listing.seller.phone
              : "Numéro masqué jusqu'au paiement de la commande (anti-contournement)."}
          </dd>
        </div>
      </dl>

      {user?.role === "BUYER" && (
        <>
          <StartChatButton listingId={listing.id} />
          <CreateOrderForm listingId={listing.id} maxQuantity={listing.quantity} />
        </>
      )}
      {!user && (
        <p className="mt-4 text-sm text-stone-600">
          <a href="/connexion" className="text-emerald-800 underline">
            Connecte-toi
          </a>{" "}
          pour contacter le vendeur ou commander.
        </p>
      )}
    </article>
  );
}
