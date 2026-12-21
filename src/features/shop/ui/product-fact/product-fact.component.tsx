"use client";

import type { FC } from "react";
import { Leaf } from "lucide-react";

// interface
interface IProps { icon: typeof Leaf; title: string; text: string }

// component
const ProductFactComponent: FC<Readonly<IProps>> = (props) => {
  const { icon: Icon, title, text } = props;
  if (!text) return null;

  // return
  return (
    <section className="rounded-2xl bg-soft p-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <Icon className="size-4 text-brand" aria-hidden /> {title}
      </h3>
      <p className="mt-1.5 text-sm text-muted">{text}</p>
    </section>
  );
};

export default ProductFactComponent;
