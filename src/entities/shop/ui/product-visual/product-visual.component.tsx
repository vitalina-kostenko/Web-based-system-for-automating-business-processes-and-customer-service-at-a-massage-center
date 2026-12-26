import type { FC } from "react";
import Image from "next/image";
import { productPhoto } from "@/entities/shop/lib/product-photos.constants";
import type { ProductCategory } from "@/entities/shop/lib/shop.util";
import { cn } from "@/shared/utils/cn.util";
import { LOOKS } from "@/entities/shop/ui/product-visual/product-visual.constants";

// constant
// interface
interface IProps { category: ProductCategory; productId?: string; className?: string }

// component
const ProductVisualComponent: FC<Readonly<IProps>> = (props) => {
  const { category, productId, className } = props;
  const photo = productId ? productPhoto(productId) : null;
  const { icon: Icon, tone } = LOOKS[category];

  // return
  if (photo) {
    return <Image src={photo} alt="" width={320} height={320} sizes="(min-width: 640px) 320px, 100vw" className={cn("rounded-xl bg-soft object-cover", className)} />;
  }

  return (
    <div className={cn("flex items-center justify-center rounded-xl", tone, className)}>
      <Icon className="size-8" strokeWidth={1.5} />
    </div>
  );
};

export default ProductVisualComponent;
