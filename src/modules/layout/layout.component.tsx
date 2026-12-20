import { Suspense, type ReactNode } from "react";
import { PaymentResult } from "@/features/checkout";
import { LiveSync } from "@/features/live-sync";
import type { SessionUser } from "@/shared/services/auth/session.service";
import { Footer } from "@/widgets/footer";
import { Header } from "@/widgets/header";
import { Sidebar } from "@/widgets/sidebar";
import { PageBand } from "./elements";

// interface
type AppLayoutProps =
  | { variant: "dashboard"; user: SessionUser; children: ReactNode }
  | { variant: "public" | "auth"; children: ReactNode };

// component
export function AppLayout(props: AppLayoutProps) {
  if (props.variant === "auth") {
    // return
    return (
      <div className="mx-auto flex min-h-dvh w-full flex-col items-center justify-center gap-6 p-4">
        <Header variant="auth" />
        {props.children}
      </div>
    );
  }

  if (props.variant === "public") {
    // return
    return (
      <>
        <Header variant="landing" />
        {props.children}
        <Footer />
      </>
    );
  }

  if (props.variant !== "dashboard") return null;
  const { user, children } = props;
  // return
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[248px_1fr]">
      <LiveSync />
      <Sidebar user={user} variant="side" />
      <div className="flex min-w-0 flex-col">
        <Header variant="dashboard" userId={user.id} />
        <main className="flex-1 p-4 pb-24 md:p-8 md:pb-24">
          <div className="mx-auto w-full max-w-6xl">
            <Suspense fallback={null}>
              <PaymentResult />
            </Suspense>
            <PageBand role={user.role} />
            <div className="stagger">{children}</div>
          </div>
        </main>
      </div>
      <Sidebar user={user} variant="bottom" />
    </div>
  );
}
