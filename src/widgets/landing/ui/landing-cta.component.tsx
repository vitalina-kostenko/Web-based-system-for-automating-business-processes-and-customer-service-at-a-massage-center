import Link from "next/link";
import { ArrowRight } from "lucide-react";

// component
export function LandingCta() {
  // return
  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-col items-start justify-between gap-5 rounded-3xl bg-brand px-8 py-8 text-white sm:flex-row sm:items-center dark:text-bg">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-semibold tracking-tight">Час подбати про себе</h2>
          <p className="text-sm opacity-90">Створіть акаунт і запишіться на масаж за хвилину.</p>
        </div>
        <Link href="/sign-up" className="btn h-12 shrink-0 bg-surface px-6 text-fg hover:opacity-90">
          Записатись <ArrowRight className="size-4" />
        </Link>
      </div>
    </section>
  );
}
