import type { FC } from "react";
import { Badge } from "@/shared/ui";
import { STATUS_LABELS, type AppointmentStatus } from "@/entities/appointment/model/appointment.types";
import { getT } from "@/shared/i18n/get-t.server";
import { TONES } from "@/entities/appointment/ui/status-badge/status-badge.constants";

// interface
// interface
interface IProps { status: AppointmentStatus }

// component
const StatusBadgeComponent: FC<Readonly<IProps>> = async (props) => {
  const { status } = props;
  const t = await getT();

  // return
  return <Badge tone={TONES[status]}>{t(STATUS_LABELS[status])}</Badge>;
};

export default StatusBadgeComponent;
