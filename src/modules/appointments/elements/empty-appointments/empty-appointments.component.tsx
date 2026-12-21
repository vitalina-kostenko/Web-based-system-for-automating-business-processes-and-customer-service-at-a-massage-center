import type { FC } from "react";
import Link from "next/link";
import { CalendarX } from "lucide-react";
import { getT } from "@/shared/i18n/get-t.server";
import { Card } from "@/shared/ui";

// interface
interface IProps { showAction: boolean }

// component
const EmptyAppointmentsComponent: FC<Readonly<IProps>> = async (props) => {
  const { showAction } = props;
  const t = await getT();

  // return
  return (
    <Card className="flex flex-col items-center gap-3 py-12 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-soft text-brand">
        <CalendarX className="size-6" />
      </span>
      <p className="font-medium">{t("It is empty here for now")}</p>
      <p className="text-sm text-muted">{t("There are no bookings in this category.")}</p>
      {showAction && (
        <Link href="/dashboard/book" className="btn-primary">
          {t("Massage booking")}</Link>
      )}
    </Card>
  );
};

export default EmptyAppointmentsComponent;
