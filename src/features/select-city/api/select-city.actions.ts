"use server";

import { z } from "zod";
import { listLocations, setPreferredLocation } from "@/entities/location";
import { requireUser } from "@/shared/lib/auth/session.service";

/** Запам'ятовує обране місто: воно стає типовим на всіх пристроях. */
export async function setCityAction(input: { locationId: string }) {
  const user = await requireUser();
  const parsed = z.object({ locationId: z.string().min(1) }).safeParse(input);
  if (!parsed.success) return { ok: false as const };
  const exists = (await listLocations()).some((l) => l.id === parsed.data.locationId);
  if (!exists) return { ok: false as const };
  await setPreferredLocation(user.id, parsed.data.locationId);
  return { ok: true as const };
}
