"use client";

import { useRef, type FC } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Ellipsis, X } from "lucide-react";
import { SignOutButtonComponent } from "@/features/auth/ui/sign-out-button";
import type { Role } from "@/shared/constants/roles.constants";
import { cn } from "@/shared/utils/cn.util";
import { isActivePath, MESSAGES_PATH, mobileNavFor } from "@/widgets/sidebar/model/nav.config";
import { useT } from "@/shared/i18n";
import { CountBadge } from "@/shared/ui";

// interface
interface IProps { role: Role; unread: number }

// constant
const ITEM = "flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-medium transition-colors";

// component
const BottomNavComponent: FC<Readonly<IProps>> = (props) => {
  const { role, unread } = props;
  const t = useT();
  const pathname = usePathname();
  const sheet = useRef<HTMLDialogElement>(null);
  const { main, more } = mobileNavFor(role);
  const inMore = more.some((item) => isActivePath(pathname, item.href));
  const hiddenUnread = unread > 0 && more.some((item) => item.href === MESSAGES_PATH);
  const close = () => sheet.current?.close();

  // return
  return (
    <>
      <nav aria-label={t("Main menu")} className="flex gap-1">
        {main.map(({ href, label, icon: Icon }) => {
          const active = isActivePath(pathname, href);

          return (
            <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn(ITEM, active ? "bg-soft text-brand" : "text-muted hover:bg-soft hover:text-fg")}>
              <span className="relative">
                <Icon className="size-5" />
                {href === MESSAGES_PATH && unread > 0 && <CountBadge count={unread} className="absolute -top-1.5 -right-2.5" />}
              </span>
              <span className="max-w-full truncate">{t(href === MESSAGES_PATH ? "Chats" : label)}</span>
            </Link>
          );
        })}
        <button type="button" aria-haspopup="dialog" className={cn(ITEM, inMore ? "bg-soft text-brand" : "text-muted hover:bg-soft hover:text-fg")} onClick={() => sheet.current?.showModal()}>
          <span className="relative">
            <Ellipsis className="size-5" />
            {hiddenUnread && <CountBadge count={unread} className="absolute -top-1.5 -right-2.5" />}
          </span>
          <span>{t("More (menu)")}</span>
        </button>
      </nav>
      <dialog
        ref={sheet}
        aria-label={t("All sections")}
        className="sheet mx-auto mb-0 mt-auto max-h-[85dvh] w-full max-w-lg rounded-t-3xl border border-border bg-surface p-5 pb-8 text-fg md:hidden"
        onClick={(event) => event.target === event.currentTarget && close()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{t("All sections")}</h2>
          <button type="button" className="btn-ghost size-10 px-0" aria-label={t("Close")} onClick={close}>
            <X className="size-5" />
          </button>
        </div>
        <ul className="grid grid-cols-3 gap-2">
          {more.map(({ href, label, icon: Icon }) => {
            const active = isActivePath(pathname, href);

            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn("flex h-full min-h-20 flex-col items-center justify-center gap-1.5 rounded-2xl border p-2 text-center text-xs font-medium transition-colors", active ? "border-brand bg-soft text-brand" : "border-border hover:bg-soft")}
                  onClick={close}
                >
                  <span className="relative">
                    <Icon className="size-5" />
                    {href === MESSAGES_PATH && unread > 0 && <CountBadge count={unread} className="absolute -top-1.5 -right-2.5" />}
                  </span>
                  {t(label)}
                </Link>
              </li>
            );
          })}
        </ul>
        <SignOutButtonComponent labelled className="mt-5 w-full" />
      </dialog>
    </>
  );
};

export default BottomNavComponent;
