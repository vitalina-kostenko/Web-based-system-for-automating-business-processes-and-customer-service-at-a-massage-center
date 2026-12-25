"use client";

import { useCallback, useTransition, type FC } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import FilterSearchComponent from "@/shared/components/filter-bar/filter-search.component";
import type { IFilterField } from "@/shared/components/filter-bar/filter-bar.types";
import { DatePicker, Select } from "@/shared/ui";
import { useT } from "@/shared/i18n";
import { cn } from "@/shared/utils/cn.util";

// interface
interface IProps { fields: IFilterField[]; found?: number }

// component
const FilterBarComponent: FC<Readonly<IProps>> = (props) => {
  const { fields, found } = props;
  const t = useT();
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const used = fields.some((field) => params.get(field.name));

  const apply = useCallback(
    (patch: Record<string, string>) => {
      const next = new URLSearchParams(params);
      next.delete("show");

      for (const [name, value] of Object.entries(patch)) {
        if (value) next.set(name, value);
        else next.delete(name);
      }

      startTransition(() => router.replace(next.size ? `${path}?${next}` : path, { scroll: false }));
    },
    [params, path, router],
  );

  const reset = () => apply(Object.fromEntries(fields.map((field) => [field.name, ""])));

  // return
  return (
    <div className="flex flex-wrap items-center gap-2" role="search" aria-label={t("Filters")} aria-busy={pending}>
      {fields.map((field) => {
        const value = params.get(field.name) ?? "";

        if (field.kind === "search") return <FilterSearchComponent key={field.name} value={value} placeholder={t(field.placeholder)} onChange={(next) => apply({ [field.name]: next })} />;

        if (field.kind === "date") {
          return (
            <DatePicker
              key={field.name}
              className="w-[calc(50%-0.25rem)] sm:w-48"
              value={value}
              min={field.min}
              max={field.max}
              placeholder={t(field.placeholder)}
              aria-label={t(field.placeholder)}
              onValueChange={(next) => apply({ [field.name]: next })}
            />
          );
        }

        return (
          <Select
            key={field.name}
            className="w-[calc(50%-0.25rem)] sm:w-48"
            value={field.options.some((option) => option.value === value) ? value : ""}
            aria-label={t(field.all)}
            onValueChange={(next) => apply({ ...Object.fromEntries((field.clears ?? []).map((name) => [name, ""])), [field.name]: next })}
          >
            <option value="">{t(field.all)}</option>
            {field.options.map((option) => (
              <option key={option.value} value={option.value}>{t(option.label)}</option>
            ))}
          </Select>
        );
      })}
      {used && (
        <button type="button" className="btn-ghost px-4" onClick={reset}>
          <X className="size-4" /> {t("Reset filters")}
        </button>
      )}
      {found !== undefined && <span className={cn("ml-auto text-sm text-muted transition-opacity", pending && "opacity-50")} aria-live="polite">{t("Found: {count}", { count: found })}</span>}
    </div>
  );
};

export default FilterBarComponent;
