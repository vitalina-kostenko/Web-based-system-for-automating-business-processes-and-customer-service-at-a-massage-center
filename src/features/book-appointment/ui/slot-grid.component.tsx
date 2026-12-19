import { cn } from "@/shared/utils/cn.util";
import { formatTime } from "@/shared/utils/format.util";
import { getT } from "@/shared/i18n/get-t.server";

// interface
type SlotGridProps = {
  slots: string[];
  value: string;
  onChange: (iso: string) => void;
};

// component
export async function SlotGrid({ slots, value, onChange }: SlotGridProps) {
  const t = await getT();
  if (slots.length === 0) {
    return <p className="text-sm text-muted">{t("Немає вільного часу на цю дату")}</p>;
  }
  // return
  return (
    <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
      {slots.map((iso) => (
        <button
          key={iso}
          type="button"
          onClick={() => onChange(iso)}
          className={cn(
            "h-10 rounded-xl border text-sm transition",
            value === iso ? "border-brand bg-brand text-white dark:text-bg" : "border-border hover:bg-soft",
          )}
        >
          {formatTime(new Date(iso))}
        </button>
      ))}
    </div>
  );
}
