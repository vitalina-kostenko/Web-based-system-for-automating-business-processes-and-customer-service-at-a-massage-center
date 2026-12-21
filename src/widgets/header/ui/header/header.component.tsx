import type { FC } from "react";
import AuthHeaderComponent, { } from "@/widgets/header/ui/auth-header/auth-header.component";
import DashboardHeaderComponent, { } from "@/widgets/header/ui/dashboard-header/dashboard-header.component";
import LandingHeaderComponent, { } from "@/widgets/header/ui/landing-header/landing-header.component";

// interface
interface IProps {
  variant: "landing" | "dashboard" | "auth";
  userId?: string;
}

// component
const HeaderComponent: FC<Readonly<IProps>> = (props) => {
  const { variant, userId } = props;

  // return
  if (variant === "dashboard" && userId) return <DashboardHeaderComponent userId={userId} />;
  if (variant === "auth") return <AuthHeaderComponent />;

  return <LandingHeaderComponent />;
};

export default HeaderComponent;
