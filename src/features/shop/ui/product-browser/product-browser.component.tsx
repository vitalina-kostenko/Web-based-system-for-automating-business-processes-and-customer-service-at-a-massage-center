"use client";

import { useState, type ReactNode, type FC } from "react";
import { cn } from "@/shared/utils/cn.util";
import type { IProductDetailsData } from "@/features/shop/lib/product-details.util";
import { PanelContext } from "@/features/shop/model/product-panel.context";
import ProductPanelComponent, { } from "@/features/shop/ui/product-panel/product-panel.component";

// interface
interface IProps {
  items: { data: IProductDetailsData; node: ReactNode }[];
  listClassName: string;
}

// component
const ProductBrowserComponent: FC<Readonly<IProps>> = (props) => {
  const { items, listClassName } = props;
  const [openId, setOpenId] = useState<string | null>(null);
  const open = items.find((item) => item.data.id === openId)?.data;

  // return
  return (
    <PanelContext.Provider value={{ openId, toggle: (id) => setOpenId((current) => (current === id ? null : id)) }}>
      <div className={cn("grid items-start gap-6", open && "lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]")}>
        <div className={cn("grid gap-4", open ? "lg:grid-cols-1" : listClassName)}>
          {items.map((item) => (
            <div key={item.data.id} className={cn("rounded-3xl", item.data.id === openId && "ring-2 ring-brand")}>
              {item.node}
            </div>
          ))}
        </div>
        {open && <ProductPanelComponent data={open} onClose={() => setOpenId(null)} />}
      </div>
    </PanelContext.Provider>
  );
};

export default ProductBrowserComponent;
