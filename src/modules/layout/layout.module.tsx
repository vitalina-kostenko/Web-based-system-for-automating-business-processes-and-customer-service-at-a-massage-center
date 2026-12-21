import { Suspense, type ReactNode, type FC } from "react";
import { PaymentResultComponent } from "@/modules/layout/elements/payment-result";
import { LiveSyncComponent } from "@/modules/layout/elements/live-sync";
import type { ISessionUser } from "@/shared/services/auth/session.service";
import { FooterComponent } from "@/widgets/footer/ui/footer";
import { HeaderComponent } from "@/widgets/header/ui/header";
import { SidebarComponent } from "@/widgets/sidebar/ui/sidebar";
import { PageBandComponent } from "@/modules/layout/elements/page-band";

// interface
type AppLayoutProps =
  | { variant: "dashboard"; user: ISessionUser; children: ReactNode }
  | { variant: "public" | "auth"; children: ReactNode };

// module
const AppLayoutModule: FC<Readonly<AppLayoutProps>> = (props) => {
  if (props.variant === "auth") {
    // return
    return (
      <div className="mx-auto flex min-h-dvh w-full flex-col items-center justify-center gap-6 p-4">
        <HeaderComponent variant="auth" />
        {props.children}
      </div>
    );
  }

  if (props.variant === "public") {
    // return
    return (
      <>
        <HeaderComponent variant="landing" />
        {props.children}
        <FooterComponent />
      </>
    );
  }

  if (props.variant !== "dashboard") return null;
  const { user, children } = props;

  // return
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[248px_1fr]">
      <LiveSyncComponent />
      <SidebarComponent user={user} variant="side" />
      <div className="flex min-w-0 flex-col">
        <HeaderComponent variant="dashboard" userId={user.id} />
        <main className="flex-1 p-4 pb-24 md:p-8 md:pb-24">
          <div className="mx-auto w-full max-w-6xl">
            <Suspense fallback={null}>
              <PaymentResultComponent />
            </Suspense>
            <PageBandComponent role={user.role} />
            <div className="stagger">{children}</div>
          </div>
        </main>
      </div>
      <SidebarComponent user={user} variant="bottom" />
    </div>
  );
};

export default AppLayoutModule;
