import { type PaidOfferId } from "@/shared/constants/wellness.constants";
import { ClipboardList, MessagesSquare, HeartPulse } from "lucide-react";

// constant
export const ICONS: Record<PaidOfferId, typeof ClipboardList> = {
  consultation: MessagesSquare,
  plan: ClipboardList,
  tracking: HeartPulse,
};
