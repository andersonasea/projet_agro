"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LogoutButton } from "@/components/logout-button";
import { AUTH_CHANGED_EVENT, apiFetch, getToken } from "@/lib/api-client";

type PublicUser = {
  id: string;
  phone: string;
  name: string | null;
  role: string | null;
};

export function SiteHeader() {
  const pathname = usePathname();
  const [user, setUser] = useState<PublicUser | null>(null);

  useEffect(() => {
    let active = true;

    async function loadUser() {
      if (!getToken()) {
        if (active) setUser(null);
        return;
      }

      const res = await apiFetch<{ user: PublicUser }>("/api/auth/me");
      if (!active) return;
      setUser(res.ok ? res.data?.user ?? null : null);
    }

    loadUser();
    window.addEventListener(AUTH_CHANGED_EVENT, loadUser);
    window.addEventListener("focus", loadUser);

    return () => {
      active = false;
      window.removeEventListener(AUTH_CHANGED_EVENT, loadUser);
      window.removeEventListener("focus", loadUser);
    };
  }, [pathname]);

  return (
    <header className="border-b border-emerald-900/10 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold text-emerald-800">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-700 text-white">
            🌾
          </span>
          AgroConnect RDC
        </Link>
        <nav className="flex flex-wrap items-center gap-3 text-sm">
          <Link href="/produits" className="text-stone-700 hover:text-emerald-800">
            Produits
          </Link>
          {user?.role === "PRODUCER" && (
            <Link
              href="/produits/nouveau"
              className="text-stone-700 hover:text-emerald-800"
            >
              Publier
            </Link>
          )}
          {user && (
            <>
              <Link href="/messages" className="text-stone-700 hover:text-emerald-800">
                Messages
              </Link>
              <Link href="/commandes" className="text-stone-700 hover:text-emerald-800">
                Commandes
              </Link>
            </>
          )}
          {user?.role === "ADMIN" && (
            <Link href="/admin" className="text-stone-700 hover:text-emerald-800">
              Admin
            </Link>
          )}
          {user ? (
            <>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-900">
                {user.name ?? user.phone}
              </span>
              <LogoutButton />
            </>
          ) : (
            <Link
              href="/connexion"
              className="rounded-full bg-emerald-700 px-3 py-1.5 text-white hover:bg-emerald-800"
            >
              Connexion
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
