"use client";

import { Leaf } from "lucide-react";

// component
export function ProductFact({ icon: Icon, title, text }: { icon: typeof Leaf; title: string; text: string }) {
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
}
