"use client";

import { useState, useTransition, type FC } from "react";
import { BellRing } from "lucide-react";
import { joinWaitlistAction } from "@/features/join-waitlist/api/join-waitlist.actions";
import { useT } from "@/shared/i18n";

// interface
interface IProps { serviceId: string; masterId: string; date: string }

// component
const WaitlistButtonComponent: FC<Readonly<IProps>> = (props) => {
  const { serviceId, masterId, date } = props;
  const t = useT();
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  // return
  return (
    <div className="space-y-2">
      <button
        type="button"
        className="btn-outline"
        disabled={pending}
        onClick={() => startTransition(async () => setMessage((await joinWaitlistAction({ serviceId, masterId, date })).message))}
      >
        <BellRing className="size-4" /> {t("Notify me if a slot opens up")}</button>
      {message && <p className="text-sm text-muted">{t(message)}</p>}
    </div>
  );
};

export default WaitlistButtonComponent;
