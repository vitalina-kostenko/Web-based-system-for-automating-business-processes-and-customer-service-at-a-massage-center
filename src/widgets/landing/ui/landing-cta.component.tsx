import Link from "next/link";
import { ArrowRight, CalendarCheck, ShieldCheck, Sparkles } from "lucide-react";

const perks = [
  { icon: CalendarCheck, text: "Запис за хвилину, 24/7" },
  { icon: Sparkles, text: "Бонуси й знижки за кожен візит" },
  { icon: ShieldCheck, text: "Дані під захистом" },
];

// component
export function LandingCta() {
  // return
  return (
    <section className="relative mt-12 overflow-hidden bg-brand text-white dark:text-bg">
      <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 size-80 rounded-full bg-white/10 blur-2xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-32 right-0 size-96 rounded-full bg-white/10 blur-3xl" />
      <div className="relative mx-auto flex max-w-6xl flex-col items-center gap-8 px-4 py-20 text-center">
        <h2 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Час подбати про себе</h2>
        <p className="max-w-xl text-lg opacity-90">Створіть акаунт і запишіться на масаж за хвилину. Перший крок до спокою — одна кнопка.</p>
        <ul className="flex flex-wrap justify-center gap-x-8 gap-y-3 text-sm">
          {perks.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-2">
              <Icon className="size-5" /> {text}
            </li>
          ))}
        </ul>
        <Link href="/sign-up" className="btn h-14 bg-surface px-8 text-base text-fg shadow-lg hover:opacity-90">
          Записатись <ArrowRight className="size-5" />
        </Link>
      </div>
    </section>
  );
}
