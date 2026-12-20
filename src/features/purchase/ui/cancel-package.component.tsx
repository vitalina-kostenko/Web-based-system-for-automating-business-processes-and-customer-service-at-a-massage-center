"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Undo2 } from "lucide-react";
import { cancelPackageAction } from "@/features/purchase/api/purchase.actions";
import { useT } from "@/shared/i18n";

// interface
interface IProps { clientPackageId: string; refund: number; used: number; total: number }

// component
function CancelPackageButtonComponent({ clientPackageId, refund, used, total }: IProps) {
  const t = useT();
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function cancel() {
    setError(undefined);
    startTransition(async () => {
      const result = await cancelPackageAction({ clientPackageId });
      if (!result.ok) return setError(result.error);
      router.refresh();
    });
  }

  // return
  if (!confirming) {
    return (
      <button type="button" className="inline-flex items-center gap-1.5 pt-1 text-sm text-muted hover:text-danger" onClick={() => setConfirming(true)}>
        <Undo2 className="size-4" /> {t("Скасувати пакет і повернути кошти")}
      </button>
    );
  }
  return (
    <div className="space-y-3 rounded-2xl border border-border bg-soft p-4 text-sm">
      <p className="font-medium">{t("Скасувати пакет?")}</p>
      <p className="text-muted">
        {t("Використано {used} із {total} сеансів. Невикористані сеанси буде скасовано, а їхню частку вартості ({refund} ₴) повернемо на гаманець.", { used, total, refund })}
      </p>
      <p className="text-xs text-muted">
        {t("Умови повернення описані в")}{" "}
        <Link href="/privacy#refunds" className="text-brand underline" target="_blank">
          {t("політиці конфіденційності")}
        </Link>
        . {t("Посилання на неї ми також надішлемо у сповіщенні й на email.")}
      </p>
      {error && <p className="text-danger">{t(error)}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-outline border-danger px-4 text-danger" disabled={pending || refund <= 0} onClick={cancel}>
          {t("Так, скасувати")}
        </button>
        <button type="button" className="btn-outline px-4" disabled={pending} onClick={() => setConfirming(false)}>
          {t("Залишити пакет")}
        </button>
      </div>
      {refund <= 0 && <p className="text-xs text-muted">{t("Усі сеанси вже використано, повертати нічого.")}</p>}
    </div>
  );
}

export default CancelPackageButtonComponent;
