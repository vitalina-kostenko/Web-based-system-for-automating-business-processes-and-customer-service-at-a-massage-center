import type { FC } from "react";
import { getT } from "@/shared/i18n/get-t.server";

// interface
interface IProps { title: string; lines: string[] }

// component
const NoteSummaryComponent: FC<Readonly<IProps>> = async (props) => {
  const { title, lines } = props;
  const t = await getT();

  // return
  return (
    <div className="space-y-1 rounded-2xl bg-soft p-4 text-sm">
      <p className="font-medium">{t(title)}</p>
      {lines.map((line, index) => (
        <p key={index} className="whitespace-pre-line [overflow-wrap:anywhere] text-muted">{line}</p>
      ))}
    </div>
  );
};

export default NoteSummaryComponent;
