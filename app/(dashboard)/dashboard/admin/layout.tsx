import type { ReactNode, FC } from "react";
import { requireAdmin } from "@/shared/services/auth/session.service";

// interface
interface IProps {
  children: ReactNode;
}

// page
const AdminLayout: FC<Readonly<IProps>> = async (props) => {
  const { children } = props;
  await requireAdmin();

  return children;
};

export default AdminLayout;
