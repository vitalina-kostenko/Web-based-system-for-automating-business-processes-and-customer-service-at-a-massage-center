import type { FC } from "react";
import Link from "next/link";
import { getT } from "@/shared/i18n/get-t.server";
import { hrefWith, type Filters } from "@/shared/utils/filters.util";

// interface
interface IProps { path: string; filters: Filters; shown: number; total: number; step: number }

// component
const ShowMoreComponent: FC<Readonly<IProps>> = async (props) => {
  const { path, filters, shown, total, step } = props;
  if (total <= shown) return null;
  const t = await getT();

  // return
  return (
    <div className="flex flex-col items-center gap-2">
      <p className="text-sm text-muted">{t("Shown {shown} of {total}", { shown, total })}</p>
      <Link href={hrefWith(path, filters, { show: String(shown + step) })} scroll={false} className="btn-outline">{t("Show more")}</Link>
    </div>
  );
};

export default ShowMoreComponent;
