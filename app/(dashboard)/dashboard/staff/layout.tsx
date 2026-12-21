import type { ReactNode, FC } from "react";
import { requireStaff } from "@/shared/services/auth/session.service";

// interface
interface IProps {
  children: ReactNode;
}

// page
const StaffLayout: FC<Readonly<IProps>> = async (props) => {
  const { children } = props;
  await requireStaff();

  return children;
};

export default StaffLayout;
