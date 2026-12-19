import Link from "next/link";
import { Compass, Home } from "lucide-react";

// component
export function NotFoundPage() {
  // return
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 p-6 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-soft text-brand">
        <Compass className="size-8" />
      </span>
      <div className="max-w-md space-y-2">
        <p className="text-sm font-medium text-brand">Помилка 404</p>
        <h1 className="page-title">Такої сторінки немає</h1>
        <p className="text-sm text-muted">Можливо, посилання застаріло або містить помилку. Почніть із головної або запишіться на сеанс.</p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-primary">
          <Home className="size-4" /> На головну
        </Link>
        <Link href="/dashboard/book" className="btn-outline">
          Записатися
        </Link>
      </div>
    </div>
  );
}
