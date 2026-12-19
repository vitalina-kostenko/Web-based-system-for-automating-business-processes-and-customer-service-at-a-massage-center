import Link from "next/link";
import { ArrowRight } from "lucide-react";

// component
export function LandingCta() {
  // return
  return (
    <section className="mx-auto max-w-6xl px-4 py-12">
      <div className="rounded-3xl bg-brand px-6 py-12 text-center text-white dark:text-bg">
        <h2 className="text-3xl font-semibold tracking-tight">Час подбати про себе</h2>
        <p className="mx-auto mt-3 max-w-md text-sm opacity-90">Створіть акаунт і запишіться на масаж за хвилину.</p>
        <Link href="/sign-up" className="btn mt-6 h-12 bg-surface px-6 text-fg hover:opacity-90">
          Записатись <ArrowRight className="size-4" />
        </Link>
      </div>
    </section>
  );
}
