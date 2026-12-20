import { AuthHeader } from "./auth-header.component";
import { DashboardHeader } from "./dashboard-header.component";
import { LandingHeader } from "./landing-header.component";

// interface
type HeaderProps = {
  variant: "landing" | "dashboard" | "auth";
  userId?: string;
};

// component
export function Header({ variant, userId }: HeaderProps) {
  // return
  if (variant === "dashboard" && userId) return <DashboardHeader userId={userId} />;
  if (variant === "auth") return <AuthHeader />;
  return <LandingHeader />;
}
