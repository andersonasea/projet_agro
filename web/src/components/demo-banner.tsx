import { isDemoMode } from "@/lib/api-client";

export function DemoBanner() {
  if (!isDemoMode()) return null;

  return (
    <div className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-950">
      Mode démo sans backend — données locales dans le navigateur. OTP :{" "}
      <strong>123456</strong>
    </div>
  );
}
