"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { OrderActions } from "@/components/order-actions";
import { apiFetch } from "@/lib/api-client";

type Order = {
  id: string;
  quantity: number;
  totalUsd: number;
  status: string;
  commissionUsd: number | null;
  buyerId: string;
  sellerId: string;
  listing: {
    title: string;
    unit: string;
  };
};

type PublicUser = {
  id: string;
  role: string | null;
};

export default function CommandesPage() {
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const me = await apiFetch<{ user: PublicUser }>("/api/auth/me");
    if (!me.ok || !me.data?.user) {
      router.push("/connexion");
      return;
    }
    setUser(me.data.user);

    const res = await apiFetch<{ orders: Order[] }>("/api/orders");
    setOrders(res.data?.orders ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) {
    return <p className="text-stone-600">Chargement...</p>;
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Mes commandes</h1>
      {orders.map((order) => {
        const role =
          order.buyerId === user?.id
            ? "BUYER"
            : order.sellerId === user?.id
              ? "PRODUCER"
              : "ADMIN";

        return (
          <div key={order.id} className="rounded-2xl border bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-medium">{order.listing.title}</h2>
                <p className="text-sm text-stone-600">
                  {order.quantity} {order.listing.unit} · {order.totalUsd.toFixed(2)} USD
                </p>
                <p className="text-sm">
                  Statut: <strong>{order.status}</strong>
                </p>
                {order.commissionUsd != null && (
                  <p className="text-xs text-stone-500">
                    Commission plateforme: {order.commissionUsd.toFixed(2)} USD
                  </p>
                )}
              </div>
              <OrderActions
                orderId={order.id}
                status={order.status}
                role={role}
                onUpdated={load}
              />
            </div>
          </div>
        );
      })}
      {orders.length === 0 && <p className="text-stone-600">Aucune commande pour le moment.</p>}
    </div>
  );
}
