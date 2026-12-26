"use client";

import type { FC } from "react";
import { Check } from "lucide-react";
import { useT } from "@/shared/i18n";

// interface
interface IProps { title: string; hint?: string; onEdit: () => void }

// component
const ChosenOptionComponent: FC<Readonly<IProps>> = (props) => {
  const { title, hint, onEdit } = props;
  const t = useT();

  // return
  return (
    <div className="flex items-center gap-3 rounded-xl border border-brand bg-soft p-3">
      <Check className="size-5 shrink-0 text-brand" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{t(title)}</span>
        {hint && <span className="block text-xs text-muted">{t(hint)}</span>}
      </span>
      <button type="button" className="btn-outline btn-sm shrink-0" onClick={onEdit}>{t("Change")}</button>
    </div>
  );
};

export default ChosenOptionComponent;
