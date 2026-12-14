const COVERS = {
  tomatoes:
    "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=900&q=80",
  bananas:
    "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=900&q=80",
  cassava:
    "https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=900&q=80",
  onions:
    "https://images.unsplash.com/photo-1508747703725-719777637510?auto=format&fit=crop&w=900&q=80",
  veggies:
    "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=900&q=80",
  fruits:
    "https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=900&q=80",
  market:
    "https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=1200&q=80",
  farm: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1400&q=80",
} as const;

export function productCover(
  title: string,
  productType: string,
  imageUrl?: string | null
) {
  if (imageUrl) return imageUrl;
  const key = `${title} ${productType}`.toLowerCase();
  if (key.includes("tomat")) return COVERS.tomatoes;
  if (key.includes("banan") || key.includes("plantain")) return COVERS.bananas;
  if (key.includes("manioc") || key.includes("cassava") || key.includes("tubercule")) {
    return COVERS.cassava;
  }
  if (key.includes("oignon") || key.includes("onion")) return COVERS.onions;
  if (key.includes("fruit")) return COVERS.fruits;
  if (key.includes("légume") || key.includes("legume")) return COVERS.veggies;
  return COVERS.market;
}

export function productEmoji(title: string, productType: string) {
  const key = `${title} ${productType}`.toLowerCase();
  if (key.includes("tomat")) return "🍅";
  if (key.includes("banan") || key.includes("plantain")) return "🍌";
  if (key.includes("manioc") || key.includes("tubercule")) return "🥔";
  if (key.includes("oignon")) return "🧅";
  if (key.includes("fruit")) return "🥭";
  if (key.includes("légume") || key.includes("legume")) return "🥬";
  return "🌾";
}

export const HERO_IMAGE = COVERS.farm;
