import { Badge } from "@/shared/ui";
import { statusLabels, type AppointmentStatus } from "../model/appointment.types";
import { getT } from "@/shared/i18n/get-t.server";

// interface
const tones = {
  pending: "warn",
  confirmed: "success",
  completed: "neutral",
  cancelled: "danger",
  no_show: "danger",
} as const;

// component
export async function StatusBadge({ status }: { status: AppointmentStatus }) {
  const t = await getT();
  // return
  return <Badge tone={tones[status]}>{t(statusLabels[status])}</Badge>;
}
