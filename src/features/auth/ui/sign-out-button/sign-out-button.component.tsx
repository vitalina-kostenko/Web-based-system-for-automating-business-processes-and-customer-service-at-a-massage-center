"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { authClient } from "@/shared/services/auth/auth.client";
import { useT } from "@/shared/i18n";

// component
const SignOutButtonComponent = () => {
  const t = useT();
  const router = useRouter();

  async function onClick() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  // return
  return (
    <button type="button" aria-label={t("Sign out")} className="btn-ghost size-10 px-0" onClick={onClick}>
      <LogOut className="size-5" />
    </button>
  );
};

export default SignOutButtonComponent;
