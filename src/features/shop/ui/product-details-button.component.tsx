"use client";

import { useContext } from "react";
import { PanelContext } from "@/features/shop/model/product-panel.context";

// interface
interface IProps { productId: string; label: string; className?: string }

// component
function ProductDetailsButtonComponent({ productId, label, className }: IProps) {
  const context = useContext(PanelContext);
  // return
  return (
    <button type="button" className={className} onClick={() => context?.toggle(productId)}>
      {label}
    </button>
  );
}

export default ProductDetailsButtonComponent;
