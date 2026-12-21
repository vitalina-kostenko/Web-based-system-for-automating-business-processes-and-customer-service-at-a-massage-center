import Link from "next/link";
import { Coins, Gift, Sparkles } from "lucide-react";
import { TIERS } from "@/entities/loyalty";
import { CountUp } from "@/shared/ui";
import { getT } from "@/shared/i18n/get-t.server";
import { LOOKS } from "@/modules/landing/elements/loyalty-section/loyalty-section.constants";

// constant
// component
const LoyaltySectionComponent = async () => {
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
            {t("The more often you visit, the better the deal")}</h2>
          <p className="text-muted">
            {t("For every 10 ₴ on your bill you earn 1 point. Points accumulate automatically, and with them grows a permanent discount that applies to every following booking.")}</p>
          <ul className="space-y-3 text-sm">
            <li className="flex items-center gap-3">
              <Coins className="size-5 text-brand" /> {t("An 800 ₴ massage earns 80 points")}</li>
            <li className="flex items-center gap-3">
              <Sparkles className="size-5 text-brand" /> {t("Your level and progress are visible in your dashboard")}</li>
          </ul>
          <div className="rounded-2xl border border-border bg-surface p-4">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>{t("Example of progress to Silver")}</span>
              <span>{t("240 / 300 points")}</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-soft">
              <div
                className="bar-fill h-full rounded-full bg-brand"
                style={{ "--w": "80%" } as React.CSSProperties}
              />
            </div>
          </div>
          <Link href="/sign-up" className="btn-primary h-12 px-6">
            {t("Join")}</Link>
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
                  <span className="text-xs opacity-70">{t("level")}{" "}{i + 1}</span>
                </div>
                <div>
                  <p className="font-display text-6xl font-semibold leading-none">
                    <CountUp to={tier.discount} suffix="%" />
                  </p>
                  <p className="mt-1 text-sm font-medium">{t("discount")}</p>
                  <p className="mt-3 text-xs opacity-75">
                    {tier.min === 0
                      ? t("Right after signing up")
                      : t("from {min} points", { min: tier.min })}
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
};

export default LoyaltySectionComponent;
