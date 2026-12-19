"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

// interface
type ErrorPageProps = { error: Error & { digest?: string }; reset: () => void; scope?: "site" | "dashboard" };

// component
export function ErrorPage({ error, reset, scope = "site" }: ErrorPageProps) {
  // hook
  useEffect(() => {
    console.error(error);
  }, [error]);

  // return
  return (
    <div className={`flex flex-col items-center justify-center gap-5 p-6 text-center ${scope === "site" ? "min-h-dvh" : "min-h-[60vh]"}`}>
      <span className="flex size-16 items-center justify-center rounded-full bg-soft text-warn">
        <AlertTriangle className="size-8" />
      </span>
      <div className="max-w-md space-y-2">
        <h1 className="page-title">Щось пішло не так</h1>
        <p className="text-sm text-muted">
          Сторінка не змогла завантажитись. Ваші дані в безпеці. Спробуйте ще раз, а якщо помилка повторюється, поверніться на головну.
        </p>
        {error.digest && <p className="text-xs text-muted">Код помилки для підтримки: {error.digest}</p>}
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="btn-primary">
          <RotateCcw className="size-4" /> Спробувати ще раз
        </button>
        <Link href={scope === "dashboard" ? "/dashboard" : "/"} className="btn-outline">
          <Home className="size-4" /> {scope === "dashboard" ? "До кабінету" : "На головну"}
        </Link>
      </div>
    </div>
  );
}
