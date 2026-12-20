import { categoryLabels, productInfo, productPhoto, type ProductCategory } from "@/entities/shop/client";

// interface
export type ProductDetailsData = {
  id: string;
  name: string;
  category: string;
  partner: string;
  price: string;
  description: string;
  usedFor: string;
  photo: string | null;
  composition: string;
  origin: string;
  usage: string;
  caution: string;
  buyHref?: string;
};

type Source = { id: string; name: string; category: ProductCategory; description: string; usedInSessions: boolean; usedFor: string };

// utils
// Collects everything the details dialog shows, already translated, so the dialog itself can stay a small client component.
export function buildProductDetails(product: Source, partnerName: string, price: string, t: (text: string) => string, buyHref?: string): ProductDetailsData {
  const info = productInfo[product.id];
  return {
    id: product.id,
    name: t(product.name),
    category: t(categoryLabels[product.category]),
    partner: t(partnerName),
    price,
    description: t(product.description),
    usedFor: product.usedInSessions && product.usedFor ? t(product.usedFor) : "",
    photo: productPhoto(product.id),
    composition: info ? t(info.composition) : "",
    origin: info ? t(info.origin) : "",
    usage: info ? t(info.usage) : "",
    caution: info?.caution ? t(info.caution) : "",
    buyHref,
  };
}
