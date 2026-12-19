import { Droplets, Flame, HandHeart, Shirt, Sparkles, type LucideIcon } from "lucide-react";
import type { ProductCategory } from "@/entities/shop/client";
import { cn } from "@/shared/lib/cn.util";

const looks: Record<ProductCategory, { icon: LucideIcon; tone: string }> = {
  oil: { icon: Droplets, tone: "from-amber-100 to-amber-50 text-amber-700 dark:from-amber-500/20 dark:to-amber-500/5 dark:text-amber-300" },
  candle: { icon: Flame, tone: "from-orange-100 to-rose-50 text-orange-700 dark:from-orange-500/20 dark:to-rose-500/5 dark:text-orange-300" },
  clothing: { icon: Shirt, tone: "from-sky-100 to-slate-50 text-sky-700 dark:from-sky-500/20 dark:to-slate-500/5 dark:text-sky-300" },
  self_massage: { icon: HandHeart, tone: "from-emerald-100 to-teal-50 text-emerald-700 dark:from-emerald-500/20 dark:to-teal-500/5 dark:text-emerald-300" },
  care: { icon: Sparkles, tone: "from-violet-100 to-fuchsia-50 text-violet-700 dark:from-violet-500/20 dark:to-fuchsia-500/5 dark:text-violet-300" },
};

/** Ілюстрація товару за категорією (фото товарів додасть партнер). */
export function ProductVisual({ category, className }: { category: ProductCategory; className?: string }) {
  const { icon: Icon, tone } = looks[category];
  // return
  return (
    <div className={cn("flex items-center justify-center rounded-xl bg-gradient-to-br", tone, className)}>
      <Icon className="size-8" strokeWidth={1.5} />
    </div>
  );
}
