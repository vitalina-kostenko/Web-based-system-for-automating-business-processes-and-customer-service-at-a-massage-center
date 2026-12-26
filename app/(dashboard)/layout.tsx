import type { ReactNode, FC } from "react";
import { AppLayoutModule } from "@/modules/layout";
import { requireUser } from "@/shared/services/auth/session.service";

export const dynamic = "force-dynamic";

export const metadata = { robots: { index: false, follow: false } };

// interface
interface IProps {
  children: ReactNode;
}

// page
const Layout: FC<Readonly<IProps>> = async (props) => {
  const { children } = props;
  const user = await requireUser();

  return (
    <AppLayoutModule variant="dashboard" user={user}>
      {children}
    </AppLayoutModule>
  );
};

export default Layout;
