"use client";

import { useState, type FC } from "react";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { authClient } from "@/shared/services/auth/auth.client";
import { useT } from "@/shared/i18n";
import { cn } from "@/shared/utils/cn.util";

// interface
interface IProps { labelled?: boolean; className?: string }

// component
const SignOutButtonComponent: FC<Readonly<IProps>> = (props) => {
  const { labelled = false, className } = props;
  const t = useT();
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onClick() {
    setPending(true);
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  // return
  return (
    <button type="button" aria-label={t("Sign out")} title={labelled ? undefined : t("Sign out")} disabled={pending} className={cn(labelled ? "btn-outline" : "btn-ghost size-10 shrink-0 px-0", className)} onClick={onClick}>
      <LogOut className={labelled ? "size-4" : "size-5"} />
      {labelled && t("Sign out")}
    </button>
  );
};

export default SignOutButtonComponent;
