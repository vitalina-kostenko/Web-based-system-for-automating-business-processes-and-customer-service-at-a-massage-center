import Link from "next/link";
import { Star } from "lucide-react";

// interface
type LandingMastersProps = {
  masters: { id: string; name: string; specialty: string; rating?: number; reviews?: number }[];
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

// component
export function LandingMasters({ masters }: LandingMastersProps) {
  if (masters.length === 0) return null;
  // return
  return (
    <section id="masters" className="mx-auto max-w-6xl px-4 py-12">
      <h2 className="page-title mb-2">Ваш майстер</h2>
      <p className="mb-8 text-sm text-muted">Записуйтесь саме до того спеціаліста, якому довіряєте.</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {masters.map((master) => (
          <article key={master.id} className="card flex flex-wrap items-center gap-4 transition hover:-translate-y-0.5 hover:shadow-md">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-soft text-lg font-semibold text-brand">
              {initials(master.name)}
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold">{master.name}</h3>
              <p className="text-sm text-muted">{master.specialty}</p>
              {master.rating ? (
                <p className="mt-1 flex items-center gap-1 text-sm">
                  <Star className="size-3.5 fill-warn text-warn" /> {master.rating.toFixed(1)}
                  <span className="text-muted">· {master.reviews} відгуків</span>
                </p>
              ) : (
                <p className="mt-1 text-xs text-muted">Поки без відгуків</p>
              )}
            </div>
            <Link href="/dashboard/book" className="btn-outline w-full">
              Записатись
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
