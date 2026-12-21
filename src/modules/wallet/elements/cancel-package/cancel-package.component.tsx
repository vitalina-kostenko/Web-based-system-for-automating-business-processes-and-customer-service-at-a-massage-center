"use client";

import Link from "next/link";
import { useState, useTransition, type FC } from "react";
import { useRouter } from "next/navigation";
import { Undo2 } from "lucide-react";
import { cancelPackageAction } from "@/features/purchase/api/purchase.actions";
import { useT } from "@/shared/i18n";

// interface
interface IProps { clientPackageId: string; refund: number; used: number; total: number }

// component
const CancelPackageButtonComponent: FC<Readonly<IProps>> = (props) => {
  const { clientPackageId, refund, used, total } = props;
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
        <Undo2 className="size-4" /> {t("Cancel package and get a refund")}
      </button>
    );
  }

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-soft p-4 text-sm">
      <p className="font-medium">{t("Cancel the package?")}</p>
      <p className="text-muted">
        {t("Used {used} of {total} sessions. Unused sessions will be cancelled and their share of the price ({refund} ₴) will go back to your wallet.", { used, total, refund })}
      </p>
      <p className="text-xs text-muted">
        {t("The refund terms are described in the")}{" "}
        <Link href="/privacy#refunds" className="text-brand underline" target="_blank">
          {t("privacy policy (dative)")}
        </Link>
        . {t("We will also send the link in a notification and by email.")}
      </p>
      {error && <p className="text-danger">{t(error)}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-outline border-danger px-4 text-danger" disabled={pending || refund <= 0} onClick={cancel}>
          {t("Yes, cancel")}
        </button>
        <button type="button" className="btn-outline px-4" disabled={pending} onClick={() => setConfirming(false)}>
          {t("Keep the package")}
        </button>
      </div>
      {refund <= 0 && <p className="text-xs text-muted">{t("All sessions are already used, nothing to refund.")}</p>}
    </div>
  );
};

export default CancelPackageButtonComponent;
