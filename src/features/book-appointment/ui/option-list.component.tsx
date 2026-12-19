import { cn } from "@/shared/utils/cn.util";
import { getT } from "@/shared/i18n/get-t.server";

// interface
type Option = { id: string; title: string; hint?: string };

type OptionListProps = {
  options: Option[];
  value: string;
  onChange: (id: string) => void;
};

// component
export async function OptionList({ options, value, onChange }: OptionListProps) {
  const t = await getT();
  // return
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          onClick={() => onChange(option.id)}
          className={cn(
            "rounded-xl border p-3 text-left transition",
            value === option.id ? "border-brand bg-soft" : "border-border hover:bg-soft",
          )}
        >
          <span className="block text-sm font-medium">{t(option.title)}</span>
          {option.hint && <span className="text-xs text-muted">{t(option.hint)}</span>}
        </button>
      ))}
    </div>
  );
}
