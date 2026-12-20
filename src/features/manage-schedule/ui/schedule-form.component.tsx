import { saveScheduleAction } from "../api/manage-schedule.actions";
import { Select } from "@/shared/ui";
import { getT } from "@/shared/i18n/get-t.server";

// interface
type ScheduleFormProps = {
  masterId: string;
  schedule: { weekday: number; startMin: number; endMin: number }[];
};

const days = ["Нд", "Пн", "Вт", "Ср", "Чт", "Пт", "Сб"];
const order = [1, 2, 3, 4, 5, 6, 0];

function toTime(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

// Кроки по пів години з 06:00 до 23:30; нестандартні збережені значення теж лишаються в списку
function timeOptions(extra: number[]) {
  const steps = Array.from({ length: 36 }, (_, i) => 360 + i * 30);
  return [...new Set([...steps, ...extra])].sort((a, b) => a - b).map(toTime);
}

// component
export async function ScheduleForm({ masterId, schedule }: ScheduleFormProps) {
  const t = await getT();
  // return
  return (
    <form action={saveScheduleAction.bind(null, masterId)} className="space-y-4">
      <div className="space-y-2.5">
        {order.map((weekday) => {
          const row = schedule.find((s) => s.weekday === weekday);
          return (
            <div key={weekday} className="flex items-center gap-3 text-sm">
              <label className="flex w-16 shrink-0 items-center gap-2">
                <input type="checkbox" name={`day${weekday}`} defaultChecked={Boolean(row)} className="accent-brand" />
                {t(days[weekday])}
              </label>
              <Select name={`start${weekday}`} defaultValue={toTime(row?.startMin ?? 540)} aria-label={t("Початок")} className="w-28">
                {timeOptions(row ? [row.startMin] : []).map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </Select>
              <span className="text-muted">{t("до")}</span>
              <Select name={`end${weekday}`} defaultValue={toTime(row?.endMin ?? 1080)} aria-label={t("Кінець")} className="w-28">
                {timeOptions(row ? [row.endMin] : []).map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </Select>
            </div>
          );
        })}
      </div>
      <button className="btn-primary">{t("Зберегти графік")}</button>
    </form>
  );
}
