import Link from "next/link";
import { Coins, Gift, Sparkles } from "lucide-react";
import { TIERS } from "@/entities/loyalty";
import { CountUp } from "@/shared/ui";
import { getT } from "@/shared/i18n/get-t.server";

// constant
const LOOKS = [
  {
    badge: "bg-[#c9925f]",
    card: "bg-[#f3e5d6] text-[#4a3220]",
    height: "lg:h-56",
    note: "Стартовий рівень",
  },
  {
    badge: "bg-[#8fa3a0]",
    card: "bg-[#e1ebe9] text-[#243532]",
    height: "lg:h-72",
    note: "Постійна знижка на всі процедури",
  },
  {
    badge: "bg-[#d6a63c]",
    card: "bg-[#f7e7b8] text-[#4d3a08]",
    height: "lg:h-88",
    note: "Найвища знижка для постійних гостей",
  },
];

// component
async function LoyaltySectionComponent() {
  const t = await getT();
  // return
  return (
    <section id="loyalty" className="mx-auto max-w-6xl px-4 py-14">
      <div className="grid items-end gap-10 lg:grid-cols-[0.85fr_1.15fr]">
        <div className="space-y-5 lg:pb-2">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-brand text-white dark:text-bg">
            <Gift className="size-5" />
          </span>
          <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            {t("Чим частіше ви з нами - тим вигідніше")}</h2>
          <p className="text-muted">
            {t("За кожні 10 ₴ у чеку нараховується 1 бал. Бали накопичуються автоматично, а з ними росте постійна знижка, яка діє на кожен наступний запис.")}</p>
          <ul className="space-y-3 text-sm">
            <li className="flex items-center gap-3">
              <Coins className="size-5 text-brand" /> {t("Масаж за 800 ₴ приносить 80 балів")}</li>
            <li className="flex items-center gap-3">
              <Sparkles className="size-5 text-brand" /> {t("Рівень і прогрес видно в особистому кабінеті")}</li>
          </ul>
          <div className="rounded-2xl border border-border bg-surface p-4">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>{t("Приклад прогресу до Silver")}</span>
              <span>{t("240 / 300 балів")}</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-soft">
              <div
                className="bar-fill h-full rounded-full bg-brand"
                style={{ "--w": "80%" } as React.CSSProperties}
              />
            </div>
          </div>
          <Link href="/sign-up" className="btn-primary h-12 px-6">
            {t("Приєднатись")}</Link>
        </div>
        <ol className="grid items-end gap-4 sm:grid-cols-3">
          {TIERS.map((tier, i) => {
            const look = LOOKS[i] ?? LOOKS[0];
            return (
              <li
                key={tier.name}
                className={`flex flex-col justify-between rounded-3xl p-6 ${look.card} ${look.height} min-h-48`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold text-white ${look.badge}`}
                  >
                    {t(tier.name)}
                  </span>
                  <span className="text-xs opacity-70">{t("рівень")}{" "}{i + 1}</span>
                </div>
                <div>
                  <p className="font-display text-6xl font-semibold leading-none">
                    <CountUp to={tier.discount} suffix="%" />
                  </p>
                  <p className="mt-1 text-sm font-medium">{t("знижка")}</p>
                  <p className="mt-3 text-xs opacity-75">
                    {tier.min === 0
                      ? t("Одразу після реєстрації")
                      : t("від {min} балів", { min: tier.min })}
                  </p>
                  <p className="mt-1 text-xs opacity-75">{t(look.note)}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

export default LoyaltySectionComponent;
