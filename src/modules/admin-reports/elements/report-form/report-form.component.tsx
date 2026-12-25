"use client";

import { useState, type FC } from "react";
import { Download } from "lucide-react";
import { Card, DatePicker } from "@/shared/ui";
import { useT } from "@/shared/i18n";

// interface
interface IProps { today: string; monthStart: string }

// component
const ReportFormComponent: FC<Readonly<IProps>> = (props) => {
  const { today, monthStart } = props;
  const t = useT();
  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(today);
  const tooLong = (Date.parse(to) - Date.parse(from)) / 86_400_000 >= 366;
  const ready = Boolean(from && to && from <= to && !tooLong);

  // return
  return (
    <Card as="section" className="space-y-4">
      <div>
        <h2 className="font-semibold">{t("Excel report")}</h2>
        <p className="text-sm text-muted">{t("Income, visits, pay of masters and returns for the chosen period in one file.")}</p>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full space-y-1.5 sm:w-56">
          <span className="text-sm font-medium">{t("First day")}</span>
          <DatePicker value={from} max={to || undefined} placeholder={t("First day")} aria-label={t("First day")} onValueChange={setFrom} />
        </div>
        <div className="w-full space-y-1.5 sm:w-56">
          <span className="text-sm font-medium">{t("Last day")}</span>
          <DatePicker value={to} min={from || undefined} placeholder={t("Last day")} aria-label={t("Last day")} onValueChange={setTo} />
        </div>
        {ready ? (
          <a className="btn-primary" href={`/api/admin/report?from=${from}&to=${to}`} download>
            <Download className="size-4" /> {t("Download report")}
          </a>
        ) : (
          <button type="button" className="btn-primary" disabled>
            <Download className="size-4" /> {t("Download report")}
          </button>
        )}
      </div>
      {tooLong && <p className="text-sm text-danger">{t("Choose a period of up to one year")}</p>}
    </Card>
  );
};

export default ReportFormComponent;
