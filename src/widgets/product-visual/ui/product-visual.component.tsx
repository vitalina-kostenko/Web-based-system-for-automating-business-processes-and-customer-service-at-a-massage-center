import { Droplets, Flame, HandHeart, Shirt, Sparkles, type LucideIcon } from "lucide-react";
import { productPhoto, type ProductCategory } from "@/entities/shop/client";
import { cn } from "@/shared/utils/cn.util";

// constant
const looks: Record<ProductCategory, { icon: LucideIcon; tone: string }> = {
  oil: { icon: Droplets, tone: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300" },
  candle: { icon: Flame, tone: "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300" },
  clothing: { icon: Shirt, tone: "bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300" },
  self_massage: { icon: HandHeart, tone: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300" },
  care: { icon: Sparkles, tone: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300" },
};

// component
// Real product photo when one exists for the product id, otherwise a flat icon tile for the category.
export function ProductVisual({ category, productId, className }: { category: ProductCategory; productId?: string; className?: string }) {
  const photo = productId ? productPhoto(productId) : null;
  const { icon: Icon, tone } = looks[category];
  // return
  if (photo) {
    return <img src={photo} alt="" loading="lazy" className={cn("rounded-xl bg-soft object-cover", className)} />;
  }
  return (
    <div className={cn("flex items-center justify-center rounded-xl", tone, className)}>
      <Icon className="size-8" strokeWidth={1.5} />
    </div>
  );
}
