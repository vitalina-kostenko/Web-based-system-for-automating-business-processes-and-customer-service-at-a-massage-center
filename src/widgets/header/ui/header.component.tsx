import AuthHeaderComponent, { } from "@/widgets/header/ui/auth-header.component";
import DashboardHeaderComponent, { } from "@/widgets/header/ui/dashboard-header.component";
import LandingHeaderComponent, { } from "@/widgets/header/ui/landing-header.component";

// interface
interface IProps {
  variant: "landing" | "dashboard" | "auth";
  userId?: string;
}

// component
function HeaderComponent({ variant, userId }: IProps) {
  // return
  if (variant === "dashboard" && userId) return <DashboardHeaderComponent userId={userId} />;
  if (variant === "auth") return <AuthHeaderComponent />;
  return <LandingHeaderComponent />;
}

export default HeaderComponent;
