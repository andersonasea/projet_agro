"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { apiFetch, getErrorMessage, isDemoMode, setToken } from "@/lib/api-client";

export function LoginForm() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function requestOtp(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const res = await apiFetch<{ ok: true; phone: string; devCode?: string }>(
      "/api/auth/request-otp",
      {
        method: "POST",
        body: JSON.stringify({ phone }),
      }
    );
    setLoading(false);

    if (!res.ok) {
      setError(getErrorMessage(res.raw, "Erreur OTP"));
      return;
    }

    if (res.data?.devCode) setDevCode(res.data.devCode);
    setStep("otp");
  }

  async function verifyOtp(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const res = await apiFetch<{
      token: string;
      needsOnboarding: boolean;
    }>("/api/auth/verify-otp", {
      method: "POST",
      body: JSON.stringify({ phone, code }),
    });
    setLoading(false);

    if (!res.ok || !res.data?.token) {
      setError(getErrorMessage(res.raw, "Code invalide"));
      return;
    }

    setToken(res.data.token);

    if (res.data.needsOnboarding) {
      router.push("/onboarding");
    } else {
      router.push("/produits");
    }
    router.refresh();
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-emerald-900/10 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-semibold text-emerald-900">Connexion</h1>
      <p className="mt-1 text-sm text-stone-600">
        {isDemoMode()
          ? "Mode démo : utilise un compte ci-dessous, puis le code 123456."
          : "Authentification par téléphone (OTP). En dev, le code s'affiche à l'écran."}
      </p>
      {isDemoMode() && (
        <ul className="mt-3 space-y-1 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-950">
          <li>Producteur : +243900000001</li>
          <li>Acheteur : +243900000002</li>
          <li>Admin : +243900000003</li>
        </ul>
      )}

      {step === "phone" ? (
        <form onSubmit={requestOtp} className="mt-5 space-y-3">
          <label className="block text-sm">
            Numéro (+243...)
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0812345678"
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
            />
          </label>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-emerald-700 py-2 text-white disabled:opacity-60"
          >
            {loading ? "Envoi..." : "Recevoir le code"}
          </button>
        </form>
      ) : (
        <form onSubmit={verifyOtp} className="mt-5 space-y-3">
          {devCode && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
              Code dev: <strong>{devCode}</strong>
            </p>
          )}
          <label className="block text-sm">
            Code OTP
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              maxLength={6}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
            />
          </label>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-emerald-700 py-2 text-white disabled:opacity-60"
          >
            {loading ? "Vérification..." : "Se connecter"}
          </button>
        </form>
      )}
    </div>
  );
}
