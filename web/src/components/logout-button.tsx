"use client";

import { useRouter } from "next/navigation";
import { clearToken } from "@/lib/api-client";

export function LogoutButton() {
  const router = useRouter();

  function onLogout() {
    clearToken();
    router.push("/");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={onLogout}
      className="text-sm text-stone-600 underline hover:text-emerald-800"
    >
      Déconnexion
    </button>
  );
}
