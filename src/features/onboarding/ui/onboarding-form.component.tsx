"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Sparkles } from "lucide-react";
import { cn } from "@/shared/utils/cn.util";
import {
  FREQUENCY_LABELS,
  GOAL_LABELS,
  INTENSITIES,
  INTENSITY_LABELS,
  MAX_GOALS,
  TIME_OF_DAY_LABELS,
  TIMES_OF_DAY,
  VISIT_FREQUENCIES,
  WELLNESS_GOALS,
  type Intensity,
  type TimeOfDay,
  type WellnessGoal,
} from "@/shared/constants/wellness.constants";
import { saveOnboardingAction, type OnboardingInput } from "@/features/onboarding/api/onboarding.actions";
import { useT } from "@/shared/i18n";
import { Card } from "@/shared/ui";

// interface
interface IProps { initial?: OnboardingInput | null; cities?: { id: string; city: string }[]; initialCity?: string | null }
interface IOption<T> { value: T; label: string; hint?: string }

const STEPS = [
  { title: "У якому місті вам зручно?", hint: "Покажемо майстрів і вільний час саме там" },
  { title: "Що ви чекаєте від масажу?", hint: `Оберіть до ${MAX_GOALS} варіантів` },
  { title: "Яку інтенсивність любите?", hint: "Майстер завжди підлаштує тиск на місці" },
  { title: "Як часто хочете приходити?", hint: "За цим графіком ми будемо нагадувати про запис" },
  { title: "Коли вам зручніше?", hint: "Покажемо цей час першим під час запису" },
  { title: "Нагадувати про наступний сеанс?", hint: "Нагадування з'являться в огляді та календарі" },
] as const;

const INTENSITY_HINTS: Record<Intensity, string> = {
  soft: "Погладжування, розслаблення",
  medium: "Класичне опрацювання м'язів",
  strong: "Глибоке опрацювання, спорт",
};

// component
function OnboardingFormComponent({ initial, cities = [], initialCity = null }: IProps) {
  const t = useT();
  const router = useRouter();
  const [step, setStep] = useState(cities.length ? 0 : 1);
  const [city, setCity] = useState(initialCity ?? "");
  const [goals, setGoals] = useState<WellnessGoal[]>(initial?.goals ?? []);
  const [intensity, setIntensity] = useState<Intensity | undefined>(initial?.intensity);
  const [frequencyDays, setFrequency] = useState<number | undefined>(initial?.frequencyDays);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay | undefined>(initial?.timeOfDay);
  const [reminders, setReminders] = useState<boolean>(initial?.reminders ?? true);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const answered = [!!city, goals.length > 0, !!intensity, !!frequencyDays, !!timeOfDay, true][step];
  const last = step === STEPS.length - 1;

  function toggleGoal(goal: WellnessGoal) {
    setGoals((current) =>
      current.includes(goal)
        ? current.filter((g) => g !== goal)
        : current.length < MAX_GOALS
          ? [...current, goal]
          : current,
    );
  }

  function submit() {
    if (!intensity || !frequencyDays || !timeOfDay) return;
    setError("");
    startTransition(async () => {
      const result = await saveOnboardingAction({ goals, intensity, frequencyDays, timeOfDay, reminders, locationId: city || undefined });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push("/dashboard/onboarding");
      router.refresh();
    });
  }

  function choices<T extends string | number | boolean>(
    options: IOption<T>[],
    isActive: (value: T) => boolean,
    onPick: (value: T) => void,
  ) {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((option) => {
          const active = isActive(option.value);
          return (
            <button
              key={String(option.value)}
              type="button"
              aria-pressed={active}
              onClick={() => onPick(option.value)}
              className={cn(
                "flex items-start gap-3 rounded-2xl border p-4 text-left transition",
                active ? "border-brand bg-brand/10" : "border-border bg-surface hover:bg-soft",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border",
                  active ? "border-brand bg-brand text-white dark:text-bg" : "border-border",
                )}
              >
                {active && <Check className="size-3" />}
              </span>
              <span>
                <span className="block font-medium">{t(option.label)}</span>
                {option.hint && <span className="block text-sm text-muted">{t(option.hint)}</span>}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  // return
  return (
    <Card as="section" className="space-y-6">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm text-muted">
          <span>
            {t("Крок")}{" "}{step + 1} {t("з")}{" "}{STEPS.length}
          </span>
          <span className="flex items-center gap-1.5">
            <Sparkles className="size-4" /> {t("Безкоштовно")}</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-soft">
          <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
        </div>
      </div>

      <div>
        <h2 className="text-xl font-semibold">{t(STEPS[step].title)}</h2>
        <p className="text-sm text-muted">{t(STEPS[step].hint)}</p>
      </div>

      {step === 0 &&
        choices(
          cities.map((c) => ({ value: c.id, label: c.city })),
          (value) => value === city,
          setCity,
        )}
      {step === 1 &&
        choices(
          WELLNESS_GOALS.map((value) => ({ value, label: GOAL_LABELS[value] })),
          (value) => goals.includes(value),
          toggleGoal,
        )}
      {step === 2 &&
        choices(
          INTENSITIES.map((value) => ({ value, label: INTENSITY_LABELS[value], hint: INTENSITY_HINTS[value] })),
          (value) => value === intensity,
          setIntensity,
        )}
      {step === 3 &&
        choices(
          VISIT_FREQUENCIES.map((value) => ({ value, label: FREQUENCY_LABELS[value] })),
          (value) => value === frequencyDays,
          setFrequency,
        )}
      {step === 4 &&
        choices(
          TIMES_OF_DAY.map((value) => ({ value, label: TIME_OF_DAY_LABELS[value] })),
          (value) => value === timeOfDay,
          setTimeOfDay,
        )}
      {step === 5 &&
        choices(
          [
            { value: true, label: t("Так, нагадувати"), hint: t("Підкажемо, коли настане час наступного візиту") },
            { value: false, label: t("Ні, запишусь сам(а)"), hint: t("Залишимо лише нагадування про вже створені записи") },
          ],
          (value) => value === reminders,
          setReminders,
        )}

      {error && <p className="text-sm text-danger">{t(error)}</p>}

      <div className="flex items-center justify-between gap-3">
        <button type="button" className="btn-ghost" onClick={() => setStep((s) => s - 1)} disabled={step === (cities.length ? 0 : 1) || pending}>
          <ArrowLeft className="size-4" /> {t("Назад")}</button>
        {last ? (
          <button type="button" className="btn-primary" onClick={submit} disabled={pending}>
            {pending ? t("Зберігаємо…") : t("Показати рекомендації")}
          </button>
        ) : (
          <button type="button" className="btn-primary" onClick={() => setStep((s) => s + 1)} disabled={!answered}>
            {t("Далі")}{" "}<ArrowRight className="size-4" />
          </button>
        )}
      </div>
    </Card>
  );
}

export default OnboardingFormComponent;
