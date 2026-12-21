"use client";

import { useSyncExternalStore, type ReactNode, type FC } from "react";
import { useT } from "@/shared/i18n";

// interface
interface ITab { id: string; label: string; hint: string; icon: ReactNode; content: ReactNode }
interface IProps { tabs: ITab[] }

// component
const subscribe = (notify: () => void) => {
  window.addEventListener("hashchange", notify);

  return () => window.removeEventListener("hashchange", notify);
};

const readHash = () => window.location.hash.slice(1);
const serverHash = () => "";

// component
const ProfileTabsComponent: FC<Readonly<IProps>> = (props) => {
  const { tabs } = props;
  const t = useT();
  const hash = useSyncExternalStore(subscribe, readHash, serverHash);
  const current = tabs.find((tab) => tab.id === hash) ?? tabs[0];

  // return
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[17rem_1fr]">
      <nav aria-label={t("Profile sections")} className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:sticky lg:top-20 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0">
        {tabs.map((tab) => {
          const isActive = tab.id === current?.id;

          return (
            <a
              key={tab.id}
              href={`#${tab.id}`}
              aria-current={isActive ? "page" : undefined}
              className={`flex shrink-0 items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors lg:w-full ${
                isActive ? "border-brand/40 bg-soft" : "border-transparent hover:bg-soft/60 lg:border-border lg:bg-surface"
              }`}
            >
              <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${isActive ? "bg-brand text-white dark:text-bg" : "bg-soft text-brand"}`}>{tab.icon}</span>
              <span className="min-w-0">
                <span className="block text-sm font-medium">{t(tab.label)}</span>
                <span className="hidden truncate text-xs text-muted lg:block">{t(tab.hint)}</span>
              </span>
            </a>
          );
        })}
      </nav>
      <div key={current?.id} className="min-w-0">
        {current?.content}
      </div>
    </div>
  );
};

export default ProfileTabsComponent;
