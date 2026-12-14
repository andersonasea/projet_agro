"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { CreateOrderForm } from "@/components/create-order-form";
import { StartChatButton } from "@/components/start-chat-button";
import { apiFetch } from "@/lib/api-client";
import { productCover, productEmoji } from "@/lib/product-visual";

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

  const cover = productCover(listing.title, listing.productType);

  return (
    <article className="overflow-hidden rounded-2xl border bg-white shadow-sm">
      <div className="relative h-56 bg-emerald-100 sm:h-72">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cover} alt={listing.title} className="h-full w-full object-cover" />
        <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-sm text-emerald-800">
          {productEmoji(listing.title, listing.productType)} {listing.productType}
        </span>
      </div>
      <div className="p-6">
      <h1 className="text-2xl font-semibold">{listing.title}</h1>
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
      </div>
    </article>
  );
}
