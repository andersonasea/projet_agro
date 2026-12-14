import Link from "next/link";
import { productCover, productEmoji } from "@/lib/product-visual";

type ListingCardProps = {
  id: string;
  title: string;
  productType: string;
  city: string;
  priceUsd: number;
  unit: string;
  quantity?: number;
};

export function ListingCard({
  id,
  title,
  productType,
  city,
  priceUsd,
  unit,
  quantity,
}: ListingCardProps) {
  const cover = productCover(title, productType);

  return (
    <Link
      href={`/produits/${id}`}
      className="group overflow-hidden rounded-2xl border border-emerald-900/10 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
    >
      <div className="relative h-40 overflow-hidden bg-emerald-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={cover}
          alt={title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-emerald-800">
          {productEmoji(title, productType)} {productType}
        </span>
      </div>
      <div className="p-4">
        <h3 className="font-medium text-stone-900">{title}</h3>
        <p className="mt-1 text-sm text-stone-600">
          {quantity != null ? `${quantity} ${unit} · ` : ""}
          {city}
        </p>
        <p className="mt-2 font-semibold text-emerald-800">
          {priceUsd.toFixed(2)} USD / {unit}
        </p>
      </div>
    </Link>
  );
}
