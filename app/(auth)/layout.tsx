import type { ReactNode, FC } from "react";
import { AppLayoutModule } from "@/modules/layout";

export const metadata = { robots: { index: false, follow: false } };

// interface
interface IProps {
  children: ReactNode;
}

// page
const Layout: FC<Readonly<IProps>> = (props) => {
  const { children } = props;

  return <AppLayoutModule variant="auth">{children}</AppLayoutModule>;
};

export default Layout;
