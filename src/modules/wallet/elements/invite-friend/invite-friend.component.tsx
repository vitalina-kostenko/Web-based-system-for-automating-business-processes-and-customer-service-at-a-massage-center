"use client";

import type { FC } from "react";
import { Copy, UserPlus } from "lucide-react";
import { REFERRAL_BONUS, REFERRAL_MIN_PRICE } from "@/shared/constants/gift.constants";
import { Card, toast } from "@/shared/ui";
import { useT } from "@/shared/i18n";

// interface
interface IProps { link: string; invited: number; rewarded: number }

// component
const InviteFriendComponent: FC<Readonly<IProps>> = (props) => {
  const { link, invited, rewarded } = props;
  const t = useT();

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      toast.success(t("Link copied"));
    } catch {
      toast.error(t("Could not copy. Select the link by hand."));
    }
  }

  // return
  return (
    <Card as="section" className="space-y-4">
      <div>
        <h2 className="flex items-center gap-2 font-semibold"><UserPlus className="size-5 text-brand" /> {t("Invite a friend")}</h2>
        <p className="text-sm text-muted">
          {t("A friend signs up with your link, and after their first visit from {price} ₴ you both get {bonus} ₴ in the wallet.", { price: REFERRAL_MIN_PRICE, bonus: REFERRAL_BONUS })}
        </p>
      </div>
      <div className="flex gap-2">
        <input className="input" readOnly value={link} aria-label={t("Your link")} placeholder={t("Your link")} onFocus={(event) => event.target.select()} />
        <button type="button" className="btn-primary size-11 shrink-0 px-0" aria-label={t("Copy the link")} title={t("Copy the link")} onClick={copy}>
          <Copy className="size-4" />
        </button>
      </div>
      {invited > 0 && <p className="text-sm">{t("Signed up: {invited}. Came to a visit: {rewarded}.", { invited, rewarded })}</p>}
    </Card>
  );
};

export default InviteFriendComponent;
