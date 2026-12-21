"use server";

import { actionLimit } from "@/shared/services/rate-limit/rate-limit.service";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, masterPhotos, masters } from "@/shared/models";
import { requireUser } from "@/shared/services/auth/session.service";
import { sniffImage } from "@/shared/utils/avatar.util";
import { PAIN_FOCUS_OPTIONS } from "@/shared/constants/wellness.constants";
import { audit } from "@/entities/audit";
import type { ActionResult } from "@/shared/interfaces";

const year = z.number().int().min(1970).max(new Date().getFullYear());

const schema = z.object({
  masterId: z.string().min(1),
  specialty: z.string().trim().min(2).max(120),
  bio: z.string().trim().max(1200),
  education: z.string().trim().max(300),
  experienceYears: z.number().int().min(0).max(60),
  painFocus: z.array(z.enum(PAIN_FOCUS_OPTIONS)).max(6),
  diploma: z.object({ title: z.string().trim().min(2).max(160), institution: z.string().trim().min(2).max(160), year }).nullable(),
  certificates: z.array(z.object({ title: z.string().trim().min(2).max(160), issuer: z.string().trim().min(2).max(160), year })).max(12),
  locationId: z.string().nullable().optional(),
});

async function canEdit(masterId: string) {
  const user = await requireUser();
  const [master] = await db.select().from(masters).where(eq(masters.id, masterId));
  if (!master) return { user, master: null, allowed: false };
  const allowed = user.role === "admin" || (user.role === "staff" && master.userId === user.id);

  return { user, master, allowed };
}

export async function saveMasterProfileAction(input: z.infer<typeof schema>): Promise<ActionResult> {
  const limited = await actionLimit("saveMasterProfileAction", 20, 60);
  if (limited) return { ok: false, error: limited };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the profile fields" };
  const { user, master, allowed } = await canEdit(parsed.data.masterId);
  if (!master || !allowed) return { ok: false, error: "Not enough permissions" };
  const { masterId, locationId, ...profile } = parsed.data;

  await db
    .update(masters)
    .set({ ...profile, painFocus: [...new Set(profile.painFocus)], ...(user.role === "admin" && locationId !== undefined ? { locationId } : {}) })
    .where(eq(masters.id, masterId));

  await audit(user, "master.profile", { type: "master", id: masterId }, { certificates: profile.certificates.length, focus: profile.painFocus.join(",") });
  revalidatePath("/", "layout");

  return { ok: true };
}

const MAX_PHOTO = 300 * 1024;

export async function uploadMasterPhotoAction(formData: FormData): Promise<ActionResult> {
  const limited = await actionLimit("uploadMasterPhotoAction", 20, 60);
  if (limited) return { ok: false, error: limited };
  const masterId = String(formData.get("masterId") ?? "");
  const file = formData.get("photo");
  const { user, master, allowed } = await canEdit(masterId);
  if (!master || !allowed) return { ok: false, error: "Not enough permissions" };
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "Choose a photo" };
  if (file.size > MAX_PHOTO) return { ok: false, error: "The photo is too large: up to 300 KB" };
  const bytes = Buffer.from(await file.arrayBuffer());
  const mime = sniffImage(bytes);
  if (!mime) return { ok: false, error: "JPEG, PNG or WebP are supported" };

  await db
    .insert(masterPhotos)
    .values({ masterId, mime, data: bytes })
    .onConflictDoUpdate({ target: masterPhotos.masterId, set: { mime, data: bytes, updatedAt: new Date() } });

  await db.update(masters).set({ hasPhoto: true }).where(eq(masters.id, masterId));
  await audit(user, "master.photo", { type: "master", id: masterId }, { bytes: bytes.length });
  revalidatePath("/", "layout");

  return { ok: true };
}

export async function removeMasterPhotoAction(input: { masterId: string }): Promise<ActionResult> {
  const { user, master, allowed } = await canEdit(input.masterId);
  if (!master || !allowed) return { ok: false, error: "Not enough permissions" };
  await db.delete(masterPhotos).where(eq(masterPhotos.masterId, input.masterId));
  await db.update(masters).set({ hasPhoto: false }).where(eq(masters.id, input.masterId));
  await audit(user, "master.photo_remove", { type: "master", id: input.masterId });
  revalidatePath("/", "layout");

  return { ok: true };
}
