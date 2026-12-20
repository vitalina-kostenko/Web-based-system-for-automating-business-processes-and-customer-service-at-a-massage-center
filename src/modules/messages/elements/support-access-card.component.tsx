import { Headset } from "lucide-react";
import type { getSupportAccess } from "@/entities/chat";
import { OpenChatButton } from "@/features/chat";
import { BuyButtons } from "@/features/purchase";
import { FREE_SUPPORT_DAYS, SUPPORT_DAYS, SUPPORT_PRICE } from "@/shared/constants/wellness.constants";
import { cn } from "@/shared/utils/cn.util";
import { Badge, Card } from "@/shared/ui";
import { localeTags } from "@/shared/i18n";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import { SUPPORT_SOURCE_LABELS } from "../messages.constants";

// interface
type SupportAccessCardProps = {
  support: Awaited<ReturnType<typeof getSupportAccess>>;
  balance: number;
};

// component
export async function SupportAccessCard({ support, balance }: SupportAccessCardProps) {
  const t = await getT();
  const locale = await getLocale();
  // return
  return (
    <Card as="section" className={cn("space-y-3", support.allowed && "border-brand/40")}>
      <div className="flex items-start gap-3">
        <Headset className="size-6 text-brand" />
        <div className="flex-1">
          <h2 className="font-semibold">{t("Підтримка Calma")}</h2>
          <p className="text-sm text-muted">
            {support.allowed && support.source
              ? t("Доступна до {v1} ({v2}).", { v1: support.until!.toLocaleDateString(localeTags[locale]), v2: t(SUPPORT_SOURCE_LABELS[support.source]) })
              : t("Перші {FREE_SUPPORT_DAYS} дні після реєстрації безкоштовно, далі {SUPPORT_PRICE} ₴ за {SUPPORT_DAYS} днів або в будь-якому пакеті.", { FREE_SUPPORT_DAYS, SUPPORT_PRICE, SUPPORT_DAYS })}
          </p>
        </div>
        {support.allowed ? <Badge tone="success">{t("Відкрито")}</Badge> : <Badge>{t("Закрито")}</Badge>}
      </div>
      {support.allowed ? (
        <OpenChatButton target={{ kind: "support" }} label={t("Написати в підтримку")} />
      ) : (
        <BuyButtons target={{ kind: "support" }} walletBalance={balance} price={SUPPORT_PRICE} />
      )}
    </Card>
  );
}
