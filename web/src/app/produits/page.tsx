"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api-client";

type Listing = {
  id: string;
  title: string;
  productType: string;
  city: string;
  priceUsd: number;
  unit: string;
};

export default function ProduitsPage() {
  const [q, setQ] = useState("");
  const [city, setCity] = useState("");
  const [listings, setListings] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  async function load(nextQ = q, nextCity = city) {
    setLoading(true);
    const params = new URLSearchParams();
    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (nextCity.trim()) params.set("city", nextCity.trim());
    const query = params.toString();
    const res = await apiFetch<{ listings: Listing[] }>(
      `/api/listings${query ? `?${query}` : ""}`
    );
    setListings(res.data?.listings ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onFilter(event: FormEvent) {
    event.preventDefault();
    load(q, city);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Catalogue produits</h1>
        <p className="text-sm text-stone-600">Recherche par produit ou ville.</p>
      </div>

      <form onSubmit={onFilter} className="grid gap-3 rounded-2xl border bg-white p-4 sm:grid-cols-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Rechercher..."
          className="rounded-lg border px-3 py-2 sm:col-span-2"
        />
        <input
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Ville"
          className="rounded-lg border px-3 py-2"
        />
        <button type="submit" className="rounded-lg bg-emerald-700 py-2 text-white sm:col-span-3">
          Filtrer
        </button>
      </form>

      {loading ? (
        <p className="text-stone-600">Chargement...</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {listings.map((listing) => (
            <Link
              key={listing.id}
              href={`/produits/${listing.id}`}
              className="rounded-2xl border bg-white p-4"
            >
              <h2 className="font-medium">{listing.title}</h2>
              <p className="text-sm text-stone-600">
                {listing.productType} · {listing.city}
              </p>
              <p className="mt-2 text-emerald-800">
                {listing.priceUsd.toFixed(2)} USD / {listing.unit}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
