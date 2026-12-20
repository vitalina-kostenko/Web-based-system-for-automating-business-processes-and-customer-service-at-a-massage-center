"use client";

import { useState, useTransition } from "react";
import { Star } from "lucide-react";
import { CLIENT_RATING_TAG_LABELS, clientRatingTags, type ClientRatingTag } from "@/entities/client-rating/client";
import { cn } from "@/shared/utils/cn.util";
import { rateClientAction } from "@/features/rate-client/api/rate-client.actions";
import { useT } from "@/shared/i18n";

const CRITERIA = [
  { key: "punctuality", label: "Пунктуальність" },
  { key: "politeness", label: "Ввічливість" },
  { key: "followsAdvice", label: "Дотримання рекомендацій" },
] as const;

// interface
interface IProps { appointmentId: string }

// component
function RateClientFormComponent({ appointmentId }: IProps) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [scores, setScores] = useState({ punctuality: 0, politeness: 0, followsAdvice: 0 });
  const [tags, setTags] = useState<ClientRatingTag[]>([]);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  if (done) return <p className="text-xs text-brand">{t("Оцінку клієнта збережено")}</p>;
  if (!open) {
    // return
    return (
      <button className="btn-ghost h-8 px-3 text-xs" onClick={() => setOpen(true)}>
        {t("Оцінити клієнта")}</button>
    );
  }
  const complete = Object.values(scores).every((v) => v > 0);
  // return
  return (
    <div className="w-full space-y-3 rounded-xl border border-border p-3">
      <p className="text-xs text-muted">{t("Оцінку бачать лише майстри й адміністратор. Вільного тексту немає, щоб оцінки лишались коректними.")}</p>
      {CRITERIA.map(({ key, label }) => (
        <div key={key} className="flex items-center justify-between gap-3 text-sm">
          <span>{t(label)}</span>
          <span className="flex gap-0.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" aria-label={`${label}: ${n}`} onClick={() => setScores((s) => ({ ...s, [key]: n }))}>
                <Star className={cn("size-5", n <= scores[key] ? "fill-warn text-warn" : "text-border")} />
              </button>
            ))}
          </span>
        </div>
      ))}
      <div className="flex flex-wrap gap-1.5">
        {clientRatingTags.map((tag) => {
          const active = tags.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              onClick={() => setTags((t) => (active ? t.filter((x) => x !== tag) : [...t, tag]))}
              className={cn("rounded-full border px-2.5 py-1 text-xs", active ? "border-brand bg-brand/10 text-brand" : "border-border")}
            >
              {t(CLIENT_RATING_TAG_LABELS[tag])}
            </button>
          );
        })}
      </div>
      {message && <p className="text-xs text-danger">{t(message)}</p>}
      <button
        className="btn-primary h-8 px-3"
        disabled={!complete || pending}
        onClick={() =>
          startTransition(async () => {
            const result = await rateClientAction({ appointmentId, ...scores, tags });
            if (!result.ok) return setMessage(result.error);
            setDone(true);
          })
        }
      >
        {t("Зберегти оцінку")}</button>
    </div>
  );
}

export default RateClientFormComponent;
