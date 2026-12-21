import type { FC } from "react";
import { Headset } from "lucide-react";
import type { getSupportAccess } from "@/entities/chat";
import { OpenChatButtonComponent } from "@/modules/messages/elements/open-chat-button";
import { BuyButtonsComponent } from "@/features/purchase/ui/buy-buttons";
import { FREE_SUPPORT_DAYS, SUPPORT_DAYS, SUPPORT_PRICE } from "@/shared/constants/wellness.constants";
import { cn } from "@/shared/utils/cn.util";
import { Badge, Card } from "@/shared/ui";
import { LOCALE_TAGS } from "@/shared/i18n";
import { getLocale, getT } from "@/shared/i18n/get-t.server";
import { SUPPORT_SOURCE_LABELS } from "@/modules/messages/messages.constants";

// interface
interface IProps {
  support: Awaited<ReturnType<typeof getSupportAccess>>;
  balance: number;
}

// component
const SupportAccessCardComponent: FC<Readonly<IProps>> = async (props) => {
  const { support, balance } = props;
  const t = await getT();
  const locale = await getLocale();

  // return
  return (
    <Card as="section" className={cn("space-y-3", support.allowed && "border-brand/40")}>
      <div className="flex items-start gap-3">
        <Headset className="size-6 text-brand" />
        <div className="flex-1">
          <h2 className="font-semibold">{t("Calma support")}</h2>
          <p className="text-sm text-muted">
            {support.allowed && support.source
              ? t("Available until {v1} ({v2}).", { v1: support.until!.toLocaleDateString(LOCALE_TAGS[locale]), v2: t(SUPPORT_SOURCE_LABELS[support.source]) })
              : t("The first {FREE_SUPPORT_DAYS} days after signing up are free, then {SUPPORT_PRICE} ₴ for {SUPPORT_DAYS} days or included in any package.", { FREE_SUPPORT_DAYS, SUPPORT_PRICE, SUPPORT_DAYS })}
          </p>
        </div>
        {support.allowed ? <Badge tone="success">{t("Open")}</Badge> : <Badge>{t("Closed")}</Badge>}
      </div>
      {support.allowed ? (
        <OpenChatButtonComponent target={{ kind: "support" }} label={t("Write to support")} />
      ) : (
        <BuyButtonsComponent target={{ kind: "support" }} walletBalance={balance} price={SUPPORT_PRICE} />
      )}
    </Card>
  );
};

export default SupportAccessCardComponent;
