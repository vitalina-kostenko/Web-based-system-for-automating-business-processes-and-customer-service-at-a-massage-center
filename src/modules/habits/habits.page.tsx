import { Flame, Gift, Trophy } from "lucide-react";
import { getHabitBoard, MILESTONES } from "@/entities/habit";
import { AddHabitFormComponent, CheckinButtonComponent, RemoveHabitButtonComponent } from "@/features/habits";
import { requireUser } from "@/shared/services/auth/session.service";
import { cn } from "@/shared/utils/cn.util";
import { getT } from "@/shared/i18n/get-t.server";
import type { TFunction } from "@/shared/i18n";
import { Card, PageTitle } from "@/shared/ui";
import { EmptyStateComponent } from "@/shared/components";

function daysWord(n: number, t: TFunction) {
  const last = n % 10;
  const teen = n % 100 >= 11 && n % 100 <= 14;
  return t(teen ? "днів" : last === 1 ? "день" : last >= 2 && last <= 4 ? "дні" : "днів");
}

// component
async function HabitsPageComponent() {
  const t = await getT();
  const user = await requireUser();
  const board = await getHabitBoard(user.id);
  const progress = board.next ? Math.round((board.streak / board.next.days) * 100) : 100;
  // return
  return (
    <div className="space-y-6">
      <div>
        <PageTitle>{t("Мої звички")}</PageTitle>
        <p className="text-sm text-muted">{t("Відмічайте щодня: результат масажу тримається довше, а за серію днів ви отримуєте бонуси на гаманець.")}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card as="section" className={cn("flex items-center gap-4", board.streak > 0 && "border-warn/40 bg-warn/5")}>
          <Flame className={cn("size-10", board.streak > 0 ? "text-warn" : "text-muted")} />
          <div>
            <p className="text-3xl font-semibold">
              {board.streak} <span className="text-base font-normal text-muted">{daysWord(board.streak, t)} {t("поспіль")}</span>
            </p>
            <p className="text-sm text-muted">{board.doneToday ? t("Сьогодні вже відмічено") : board.streak ? t("Відмітьте сьогодні, щоб не втратити серію") : t("Почніть серію сьогодні")}</p>
          </div>
        </Card>
        <Card as="section" className="space-y-2">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Gift className="size-4 text-brand" /> {board.next ? t("Наступна нагорода: {amount} ₴", { amount: board.next.amount }) : t("Усі нагороди отримано")}
          </p>
          <div className="h-2 rounded-full bg-soft">
            <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${progress}%` }} />
          </div>
          <p className="text-xs text-muted">{board.next ? t("{streak} з {days} днів", { streak: board.streak, days: board.next.days }) : t("Рекорд: {best} {v2}", { best: board.best, v2: daysWord(board.best, t) })}</p>
        </Card>
        <Card as="section" className="space-y-2">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Trophy className="size-4 text-brand" /> {t("Нагороди")}</p>
          <ul className="flex flex-wrap gap-2">
            {MILESTONES.map((m) => {
              const got = board.rewards.includes(m.days);
              return (
                <li key={m.days} className={cn("rounded-full border px-2.5 py-1 text-xs", got ? "border-brand bg-brand/10 text-brand" : "border-border text-muted")} title={t(m.title)}>
                  {m.days} {t("дн. ·")}{" "}{m.amount} ₴ {got ? "✓" : ""}
                </li>
              );
            })}
          </ul>
          <p className="text-xs text-muted">{t("Рекорд:")}{" "}{board.best} {daysWord(board.best, t)}</p>
        </Card>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="space-y-3">
          <h2 className="font-semibold">{t("Сьогодні")}</h2>
          {board.habits.length === 0 && <EmptyStateComponent>{t("Додайте першу звичку праворуч, наприклад «Розтяжка шиї й плечей».")}</EmptyStateComponent>}
          {board.habits.map((habit) => (
            <Card as="article" className="flex items-center gap-4" key={habit.id}>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <p className="truncate font-medium">{t(habit.title)}</p>
                  {habit.streak > 0 && (
                    <span className="flex items-center gap-0.5 text-xs text-warn">
                      <Flame className="size-3.5" /> {habit.streak}
                    </span>
                  )}
                </div>
                <div className="flex gap-1" aria-label={t("Останні 14 днів")}>
                  {habit.strip.map((day) => (
                    <span key={day.date} title={t(day.date)} className={cn("h-2 flex-1 rounded-full", day.done ? "bg-brand" : "bg-soft")} />
                  ))}
                </div>
                {habit.endDate && <p className="text-xs text-muted">{t("Тимчасова, до")}{" "}{habit.endDate.split("-").reverse().join(".")}</p>}
              </div>
              <RemoveHabitButtonComponent habitId={habit.id} />
              <CheckinButtonComponent habitId={habit.id} done={habit.doneToday} />
            </Card>
          ))}
        </section>
        <AddHabitFormComponent existing={board.habits.map((h) => h.template ?? "")} />
      </div>
    </div>
  );
}

export default HabitsPageComponent;
