"use client";

import { useContext, type FC } from "react";
import { PanelContext } from "@/features/shop/model/product-panel.context";

// interface
interface IProps { productId: string; label: string; className?: string }

// component
const ProductDetailsButtonComponent: FC<Readonly<IProps>> = (props) => {
  const { productId, label, className } = props;
  const context = useContext(PanelContext);

  // return
  return (
    <button type="button" className={className} onClick={() => context?.toggle(productId)}>
      {label}
    </button>
  );
};

export default ProductDetailsButtonComponent;
