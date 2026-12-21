"use client";

import type { FC } from "react";
import { Ban } from "lucide-react";
import { useT } from "@/shared/i18n";

// interface
interface IProps {
  icon: typeof Ban;
  title: string;
  items: string[];
  tone?: "warn";
}

// component
const ServiceDetailsSectionComponent: FC<Readonly<IProps>> = (props) => {
  const { icon: Icon, title, items, tone, } = props;
  const t = useT();

  // return
  return (
    <section
      className={
        tone === "warn"
          ? "rounded-2xl border border-warn/40 bg-warn/10 p-5"
          : "rounded-2xl bg-soft p-5"
      }
    >
      <h4 className="flex items-center gap-2 text-base font-semibold">
        <Icon
          className={tone === "warn" ? "size-5 text-warn" : "size-5 text-brand"}
        />{" "}
        {t(title)}
      </h4>
      <ul className="mt-3 space-y-2 text-sm text-muted">
        {items.map((item) => (
          <li key={item} className="flex gap-2.5">
            <span
              className={
                tone === "warn"
                  ? "mt-2 size-1.5 shrink-0 rounded-full bg-warn"
                  : "mt-2 size-1.5 shrink-0 rounded-full bg-brand"
              }
            />
            {t(item)}
          </li>
        ))}
      </ul>
    </section>
  );
};

export default ServiceDetailsSectionComponent;
