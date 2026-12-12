/**
 * MVP payment service: simulates Mobile Money confirmation.
 * Replace initiateSimulatedPayment with real provider (FlexPay/Moko/etc.).
 */
export function createPaymentReference(): string {
  return `MM-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

export async function initiateSimulatedPayment(input: {
  amountUsd: number;
  method?: string;
  phoneNumber?: string;
}) {
  return {
    provider: "SIMULATED_MOBILE_MONEY",
    paymentRef: createPaymentReference(),
    status: "SUCCESS" as const,
    amountUsd: input.amountUsd,
    method: input.method ?? "AIRTEL_MONEY",
    phoneNumber: input.phoneNumber ?? null,
    message:
      "Paiement simulé (MVP). Brancher ici l'API Mobile Money en production.",
  };
}
