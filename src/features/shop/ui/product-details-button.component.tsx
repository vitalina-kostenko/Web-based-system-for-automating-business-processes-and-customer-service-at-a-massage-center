"use client";

import { useContext } from "react";
import { PanelContext } from "../model/product-panel.context";

// interface
type ProductDetailsButtonProps = { productId: string; label: string; className?: string };

// component
export function ProductDetailsButton({ productId, label, className }: ProductDetailsButtonProps) {
  const context = useContext(PanelContext);
  // return
  return (
    <button type="button" className={className} onClick={() => context?.toggle(productId)}>
      {label}
    </button>
  );
}
