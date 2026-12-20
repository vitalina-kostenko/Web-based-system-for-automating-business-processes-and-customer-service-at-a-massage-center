import {
  BellRing,
  CalendarClock,
  Hourglass,
  ShieldCheck,
  Star,
  UserRound,
} from "lucide-react";
import { getT } from "@/shared/i18n/get-t.server";
import { Card } from "@/shared/ui";

// interface
const FEATURES = [
  {
    icon: CalendarClock,
    title: "Розумний запис",
    text: "Система сама показує лише вільні слоти з урахуванням тривалості процедури.",
  },
  {
    icon: Hourglass,
    title: "Лист очікування",
    text: "Немає потрібного часу? Станьте в чергу й отримайте сповіщення, щойно слот звільниться.",
  },
  {
    icon: Star,
    title: "Чесні відгуки",
    text: "Оцінити майстра можна лише після завершеного візиту, тож рейтинг не накручений.",
  },
  {
    icon: BellRing,
    title: "Сповіщення",
    text: "Підтвердження, зміни й нагадування про візит приходять у ваш кабінет.",
  },
  {
    icon: UserRound,
    title: "Особистий кабінет",
    text: "Історія візитів, статуси, перенесення та скасування окремо для кожного клієнта.",
  },
  {
    icon: ShieldCheck,
    title: "Безпека даних",
    text: "Захищена авторизація, ролі доступу та перевірка всіх дій на сервері.",
  },
];

// component
async function FeaturesSectionComponent() {
  const t = await getT();
  // return
  return (
    <section id="features" className="mx-auto max-w-6xl px-4 py-12">
      <h2 className="page-title mb-8">{t("Чому Calma")}</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <Card className="space-y-3" key={title}>
            <span className="flex size-10 items-center justify-center rounded-xl bg-soft text-brand">
              <Icon className="size-5" />
            </span>
            <h3 className="font-semibold">{t(title)}</h3>
            <p className="text-sm text-muted">{t(text)}</p>
          </Card>
        ))}
      </div>
    </section>
  );
}

export default FeaturesSectionComponent;
