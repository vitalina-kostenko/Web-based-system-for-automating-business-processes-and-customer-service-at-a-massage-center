import { CATEGORY_LABELS, PRODUCT_INFO, productPhoto, type ProductCategory } from "@/entities/shop/client";

// interface
export interface IProductDetailsData {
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
}

interface ISource { id: string; name: string; category: ProductCategory; description: string; usedInSessions: boolean; usedFor: string }

// utils
export function buildProductDetails(product: ISource, partnerName: string, price: string, t: (text: string) => string, buyHref?: string): IProductDetailsData {
  const info = PRODUCT_INFO[product.id];

  return {
    id: product.id,
    name: t(product.name),
    category: t(CATEGORY_LABELS[product.category]),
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
