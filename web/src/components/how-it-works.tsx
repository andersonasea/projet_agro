const STEPS = [
  {
    title: "Publier",
    text: "Le producteur met en ligne sa récolte (quantité, prix, ville).",
    icon: "🧺",
  },
  {
    title: "Discuter",
    text: "L’acheteur contacte le vendeur dans le chat interne.",
    icon: "💬",
  },
  {
    title: "Payer",
    text: "La commande est payée dans l’app, la commission est sécurisée.",
    icon: "📱",
  },
  {
    title: "Livrer",
    text: "Remise locale, confirmation, moins de pertes périssables.",
    icon: "🚚",
  },
];

export function HowItWorks() {
  return (
    <section>
      <h2 className="text-xl font-semibold">Comment ça marche</h2>
      <p className="mt-1 text-sm text-stone-600">
        Une place de marché agricole simple, pensée pour la RDC.
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((step, index) => (
          <div
            key={step.title}
            className="rounded-2xl border border-emerald-900/10 bg-white p-4 shadow-sm"
          >
            <div className="flex items-center gap-2">
              <span className="text-2xl">{step.icon}</span>
              <span className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                Étape {index + 1}
              </span>
            </div>
            <h3 className="mt-2 font-medium">{step.title}</h3>
            <p className="mt-1 text-sm text-stone-600">{step.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
