import { Gem } from "lucide-react";
import type { getLoyalty } from "@/entities/loyalty";
import { getT } from "@/shared/i18n/get-t.server";
import { Card } from "@/shared/ui";

// interface
interface IProps { loyalty: ReturnType<typeof getLoyalty> }

// component
async function LoyaltyCardComponent({ loyalty }: IProps) {
  const t = await getT();
  // return
  return (
    <Card as="section" className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-soft text-brand">
            <Gem className="size-5" />
          </span>
          <div>
            <p className="font-semibold">{t("Рівень")}{" "}{t(loyalty.tier)}</p>
            <p className="text-sm text-muted">{loyalty.points} {t("балів")}</p>
          </div>
        </div>
        <span className="badge bg-brand/15 text-brand">{t("Знижка")}{" "}{loyalty.discountPercent}%</span>
      </div>
      <div className="h-2 rounded-full bg-soft">
        <div className="h-2 rounded-full bg-brand" style={{ width: `${loyalty.progress}%` }} />
      </div>
      <p className="text-sm text-muted">
        {loyalty.next
          ? t("До рівня {name} (знижка {discount}%) лишилось {pointsToGo} балів", { name: loyalty.next.name, discount: loyalty.next.discount, pointsToGo: loyalty.next.pointsToGo })
          : t("Ви досягли найвищого рівня")}
      </p>
    </Card>
  );
}

export default LoyaltyCardComponent;
