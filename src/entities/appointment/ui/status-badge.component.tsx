import { Badge } from "@/shared/ui";
import { STATUS_LABELS, type AppointmentStatus } from "@/entities/appointment/model/appointment.types";
import { getT } from "@/shared/i18n/get-t.server";

// interface
const TONES = {
  pending: "warn",
  confirmed: "success",
  completed: "neutral",
  cancelled: "danger",
  no_show: "danger",
} as const;

// interface
interface IProps { status: AppointmentStatus }

// component
async function StatusBadgeComponent({ status }: IProps) {
  const t = await getT();
  // return
  return <Badge tone={TONES[status]}>{t(STATUS_LABELS[status])}</Badge>;
}

export default StatusBadgeComponent;
