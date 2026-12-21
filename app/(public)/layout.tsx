import type { ReactNode, FC } from "react";
import { AppLayoutModule } from "@/modules/layout";

// interface
interface IProps {
  children: ReactNode;
}

// page
const Layout: FC<Readonly<IProps>> = (props) => {
  const { children } = props;

  return <AppLayoutModule variant="public">{children}</AppLayoutModule>;
};

export default Layout;
