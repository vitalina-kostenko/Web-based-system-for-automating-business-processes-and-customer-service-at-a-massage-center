"use client";

import type { FC } from "react";
import { Copy, Printer } from "lucide-react";
import { toast } from "@/shared/ui";
import { useT } from "@/shared/i18n";

// interface
interface IProps { text: string }

// component
const CardActionsComponent: FC<Readonly<IProps>> = (props) => {
  const { text } = props;
  const t = useT();

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(t("Text with the code copied"));
    } catch {
      toast.error(t("Could not copy. Select the code on the card by hand."));
    }
  }

  // return
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <button type="button" className="btn-primary" onClick={() => window.print()}>
        <Printer className="size-4" /> {t("Print or save as PDF")}
      </button>
      <button type="button" className="btn-outline" onClick={copy}>
        <Copy className="size-4" /> {t("Copy the text to send")}
      </button>
    </div>
  );
};

export default CardActionsComponent;
