"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, getErrorMessage } from "@/lib/api-client";

type Dashboard = {
  stats: { users: number; listings: number; orders: number };
  recentOrders: Array<{
    id: string;
    status: string;
    listing: { title: string };
    buyer: { name: string | null; phone: string };
    seller: { name: string | null; phone: string };
  }>;
};

export default function AdminPage() {
  const router = useRouter();
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Dashboard>("/api/admin/dashboard").then((res) => {
      if (!res.ok) {
        if (res.status === 401) {
          router.push("/connexion");
          return;
        }
        setError(getErrorMessage(res.raw, "Accès admin requis"));
        return;
      }
      setData(res.data);
    });
  }, [router]);

  if (error) {
    return <p className="text-red-600">{error}</p>;
  }

  if (!data) {
    return <p className="text-stone-600">Chargement...</p>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Administration</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-4">
          <p className="text-sm text-stone-500">Utilisateurs</p>
          <p className="text-2xl font-semibold">{data.stats.users}</p>
        </div>
        <div className="rounded-xl border bg-white p-4">
          <p className="text-sm text-stone-500">Annonces</p>
          <p className="text-2xl font-semibold">{data.stats.listings}</p>
        </div>
        <div className="rounded-xl border bg-white p-4">
          <p className="text-sm text-stone-500">Commandes</p>
          <p className="text-2xl font-semibold">{data.stats.orders}</p>
        </div>
      </div>

      <section>
        <h2 className="mb-3 font-medium">Dernières commandes</h2>
        <div className="overflow-x-auto rounded-xl border bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b bg-stone-50">
              <tr>
                <th className="px-3 py-2">Produit</th>
                <th className="px-3 py-2">Acheteur</th>
                <th className="px-3 py-2">Vendeur</th>
                <th className="px-3 py-2">Statut</th>
              </tr>
            </thead>
            <tbody>
              {data.recentOrders.map((order) => (
                <tr key={order.id} className="border-b last:border-0">
                  <td className="px-3 py-2">{order.listing.title}</td>
                  <td className="px-3 py-2">{order.buyer.name ?? order.buyer.phone}</td>
                  <td className="px-3 py-2">{order.seller.name ?? order.seller.phone}</td>
                  <td className="px-3 py-2">{order.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
