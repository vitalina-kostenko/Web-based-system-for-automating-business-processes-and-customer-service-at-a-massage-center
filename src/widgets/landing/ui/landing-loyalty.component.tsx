import Link from "next/link";
import { Gift } from "lucide-react";
import { tiers } from "@/entities/loyalty";

// component
export function LandingLoyalty() {
  // return
  return (
    <section id="loyalty" className="mx-auto max-w-6xl px-4 py-12">
      <div className="card grid gap-8 p-8 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="space-y-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-soft text-brand">
            <Gift className="size-5" />
          </span>
          <h2 className="page-title">Програма лояльності</h2>
          <p className="text-sm text-muted">
            За кожен візит нараховуються бали, а з ними росте постійна знижка. Рівень і прогрес видно в особистому кабінеті.
          </p>
          <Link href="/sign-up" className="btn-primary mt-2">
            Приєднатись
          </Link>
        </div>
        <ul className="grid gap-3 sm:grid-cols-3">
          {tiers.map((tier) => (
            <li key={tier.name} className="rounded-xl border border-border p-4">
              <p className="text-sm text-muted">{tier.name}</p>
              <p className="mt-1 text-3xl font-semibold text-brand">{tier.discount}%</p>
              <p className="mt-2 text-xs text-muted">{tier.min === 0 ? "Одразу після реєстрації" : `від ${tier.min} балів`}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
