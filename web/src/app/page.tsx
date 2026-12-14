"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { HowItWorks } from "@/components/how-it-works";
import { ListingCard } from "@/components/listing-card";
import { apiFetch } from "@/lib/api-client";
import { HERO_IMAGE } from "@/lib/product-visual";

type Listing = {
  id: string;
  title: string;
  productType: string;
  quantity: number;
  unit: string;
  city: string;
  priceUsd: number;
};

export default function HomePage() {
  const [listings, setListings] = useState<Listing[]>([]);

  useEffect(() => {
    apiFetch<{ listings: Listing[] }>("/api/listings").then((res) => {
      setListings((res.data?.listings ?? []).slice(0, 6));
    });
  }, []);

  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-3xl text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={HERO_IMAGE}
          alt="Champs agricoles"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/90 via-emerald-900/75 to-emerald-800/40" />
        <div className="relative p-8 sm:p-12">
          <p className="text-sm font-medium uppercase tracking-wide text-emerald-200">
            Marketplace agro · RDC
          </p>
          <h1 className="mt-2 max-w-xl text-3xl font-bold sm:text-4xl">
            Vendre la récolte avant qu’elle ne se perde
          </h1>
          <p className="mt-3 max-w-xl text-emerald-50">
            AgroConnect met en relation producteurs et acheteurs : publier, discuter,
            payer et livrer localement, surtout pour les produits périssables.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/produits"
              className="rounded-full bg-white px-5 py-2.5 font-medium text-emerald-800"
            >
              Voir les produits
            </Link>
            <Link
              href="/connexion"
              className="rounded-full border border-white/70 px-5 py-2.5"
            >
              Se connecter
            </Link>
          </div>
        </div>
      </section>

      <HowItWorks />

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Dernières annonces</h2>
          <Link href="/produits" className="text-sm text-emerald-800 underline">
            Tout voir
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((listing) => (
            <ListingCard key={listing.id} {...listing} />
          ))}
          {listings.length === 0 && (
            <p className="text-stone-600">
              Aucune annonce pour le moment. Publie une offre ou lance le mode démo.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
