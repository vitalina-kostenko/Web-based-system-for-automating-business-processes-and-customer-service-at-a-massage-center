import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getT } from "@/shared/i18n/get-t.server";

// component
const CtaSectionComponent = async () => {
  const t = await getT();

  // return
  return (
    <section className="relative mt-12 overflow-hidden bg-brand text-white dark:text-bg">
      <div
        className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full border border-white/15"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -bottom-28 left-1/3 size-64 rounded-full bg-white/[0.06]"
        aria-hidden
      />
      <div className="relative mx-auto flex max-w-6xl flex-col items-start justify-between gap-5 px-4 py-9 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            {t("Time to take care of yourself")}</h2>
          <p className="text-sm opacity-90">
            {t("Create an account and book a massage in a minute.")}</p>
        </div>
        <Link
          href="/sign-up"
          className="btn h-12 shrink-0 bg-surface px-6 text-fg hover:opacity-90"
        >
          {t("Book now")}{" "}<ArrowRight className="size-4" />
        </Link>
      </div>
    </section>
  );
};

export default CtaSectionComponent;
