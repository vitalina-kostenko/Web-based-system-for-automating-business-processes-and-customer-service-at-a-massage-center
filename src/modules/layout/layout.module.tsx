import type { FC, ReactNode } from "react";
import { ChatDockComponent } from "@/modules/layout/elements/chat-dock";
import { LiveSyncComponent } from "@/modules/layout/elements/live-sync";
import { loadDock } from "@/modules/layout/dock.service";
import type { ISessionUser } from "@/shared/services/auth/session.service";
import { SkipLinkComponent } from "@/modules/layout/elements/skip-link";
import { FooterComponent } from "@/widgets/footer/ui/footer";
import { HeaderComponent } from "@/widgets/header/ui/header";
import { SidebarComponent } from "@/widgets/sidebar/ui/sidebar";
import { PageBandComponent } from "@/modules/layout/elements/page-band";

// interface
type AppLayoutProps =
  | { variant: "dashboard"; user: ISessionUser; children: ReactNode }
  | { variant: "public" | "auth"; children: ReactNode };

// module
const AppLayoutModule: FC<Readonly<AppLayoutProps>> = async (props) => {
  if (props.variant === "auth") {
    // return
    return (
      <div className="mx-auto flex min-h-dvh w-full flex-col items-center justify-center gap-6 p-4">
        <HeaderComponent variant="auth" />
        <main id="content" className="flex w-full flex-col items-center gap-6">{props.children}</main>
      </div>
    );
  }

  if (props.variant === "public") {
    // return
    return (
      <>
        <SkipLinkComponent />
        <HeaderComponent variant="landing" />
        {props.children}
        <FooterComponent />
      </>
    );
  }

  if (props.variant !== "dashboard") return null;
  const { user, children } = props;
  const { conversations, unread } = await loadDock(user);

  // return
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[248px_1fr]">
      <SkipLinkComponent />
      <LiveSyncComponent />
      <SidebarComponent user={user} variant="side" unread={unread} />
      <div className="flex min-w-0 flex-col">
        <HeaderComponent variant="dashboard" userId={user.id} />
        <main id="content" className="flex-1 p-4 pb-24 md:p-8 md:pb-24">
          <div className="mx-auto w-full max-w-6xl">
            <PageBandComponent role={user.role} />
            <div className="stagger">{children}</div>
          </div>
        </main>
      </div>
      <SidebarComponent user={user} variant="bottom" unread={unread} />
      <ChatDockComponent meId={user.id} isClient={user.role === "client"} conversations={conversations} unread={unread} />
    </div>
  );
};

export default AppLayoutModule;
