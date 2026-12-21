"use server";

import { actionLimit } from "@/shared/services/rate-limit/rate-limit.service";
import { z } from "zod";
import { requireUser } from "@/shared/services/auth/session.service";
import { joinWaitlist } from "@/entities/waitlist";

const schema = z.object({
  serviceId: z.string().min(1),
  masterId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function joinWaitlistAction(input: z.infer<typeof schema>) {
  const limited = await actionLimit("joinWaitlistAction", 20, 60);
  if (limited) return { ok: false, message: limited };
  const user = await requireUser();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Invalid data" };
  const created = await joinWaitlist({ userId: user.id, ...parsed.data });

  return { ok: true, message: created ? "We will let you know if a slot opens up" : "You are already in the queue for this date" };
}
