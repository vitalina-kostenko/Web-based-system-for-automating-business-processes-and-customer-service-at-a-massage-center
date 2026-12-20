"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CheckCircle2, Star } from "lucide-react";
import { cn } from "@/shared/utils/cn.util";
import { leaveReviewAction } from "@/features/leave-review/api/leave-review.actions";
import { useT } from "@/shared/i18n";

// interface
interface IProps { appointmentId: string }

// component
function ReviewFormComponent({ appointmentId }: IProps) {
  const t = useT();
  const router = useRouter();
  const [done, setDone] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function submit() {
    setError("");
    startTransition(async () => {
      const result = await leaveReviewAction({ appointmentId, rating, comment });
      if (result.ok || result.error === "Відгук уже залишено") {
        setDone(true);
        router.refresh();
        return;
      }
      setError(result.error ?? t("Помилка"));
    });
  }

  // return
  if (done) {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-soft p-3 text-sm font-medium text-brand">
        <CheckCircle2 className="size-5" /> {t("Дякуємо за відгук!")}
      </p>
    );
  }
  return (
    <div className="space-y-3 rounded-xl border border-border p-3">
      <p className="text-sm font-medium">{t("Оцініть візит")}</p>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((value) => (
          <button key={value} type="button" aria-label={`${value}`} onClick={() => setRating(value)}>
            <Star className={cn("size-6", value <= rating ? "fill-warn text-warn" : "text-muted")} />
          </button>
        ))}
      </div>
      <input
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={500}
        placeholder={t("Коментар (необов'язково)")}
        className="input"
      />
      {error && <p className="text-sm text-danger">{t(error)}</p>}
      <button className="btn-primary h-9" disabled={!rating || pending} onClick={submit}>
        {t("Надіслати відгук")}</button>
    </div>
  );
}

export default ReviewFormComponent;
