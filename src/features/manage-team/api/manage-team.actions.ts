"use server";

import { randomUUID } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { audit } from "@/entities/audit";
import { z } from "zod";
import { db, masters, staffInvites, user } from "@/shared/models";

import { requireAdmin } from "@/shared/services/auth/session.service";
import { createInviteToken, normalizeEmail } from "@/shared/services/auth/invite-token.util";
import type { ActionResult } from "@/shared/interfaces";

// interface
type ManageTeamResult = ActionResult<{ link: string }>;

const INVITE_DAYS = 7;

const inviteSchema = z
  .object({
    email: z.string().trim().email("Enter a valid email"),
    role: z.enum(["staff", "support"]).default("staff"),
    masterId: z.string().optional(),
    newName: z.string().trim().max(80).optional(),
    newSpecialty: z.string().trim().max(120).optional(),
  })
  .refine((data) => data.role === "support" || data.masterId || (data.newName && data.newName.length >= 2), {
    message: "Choose a master or enter the name of a new one",
  });

const idSchema = z.object({ id: z.string().min(1) });

async function baseUrl() {
  const fromEnv = process.env.BETTER_AUTH_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  const h = await headers();

  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
}

// interface

const fail = (error: string): ManageTeamResult => ({ ok: false, error });

export async function inviteStaffAction(input: z.input<typeof inviteSchema>): Promise<ManageTeamResult> {
  const admin = await requireAdmin();
  const parsed = inviteSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Invalid data");
  const email = normalizeEmail(parsed.data.email);

  const [existing] = await db.select({ role: user.role }).from(user).where(eq(user.email, email));
  if (existing) return fail("An account with this email already exists. An invitation is only for a new email");

  const { token, tokenHash } = createInviteToken();

  if (parsed.data.role === "support") {
    await db.delete(staffInvites).where(and(eq(staffInvites.email, email), isNull(staffInvites.acceptedAt)));

    await db.insert(staffInvites).values({
      id: randomUUID(),
      email,
      role: "support",
      tokenHash,
      expiresAt: new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000),
    });

    await audit(admin, "team.invite", { type: "invite" }, { email, role: "support" });
    revalidatePath("/dashboard/admin/team");

    return { ok: true, link: `${await baseUrl()}/sign-up?invite=${token}` };
  }

  const result = await db.transaction(async (tx) => {
    let masterId = parsed.data.masterId;

    if (masterId) {
      const [master] = await tx.select().from(masters).where(eq(masters.id, masterId));
      if (!master) return "Master not found";
      if (master.userId) return "This master already has an account";
    } else {
      masterId = randomUUID();

      await tx.insert(masters).values({
        id: masterId,
        name: parsed.data.newName!,
        specialty: parsed.data.newSpecialty || "Massage therapist",
      });
    }

    await tx.delete(staffInvites).where(and(eq(staffInvites.masterId, masterId), isNull(staffInvites.acceptedAt)));

    await tx.insert(staffInvites).values({
      id: randomUUID(),
      email,
      masterId,
      tokenHash,
      expiresAt: new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000),
    });

    return null;
  });

  if (result) return fail(result);
  await audit(admin, "team.invite", { type: "invite" }, { email });

  revalidatePath("/dashboard/admin/team");

  return { ok: true, link: `${await baseUrl()}/sign-up?invite=${token}` };
}

export async function revokeInviteAction(input: z.infer<typeof idSchema>): Promise<ActionResult> {
  const admin = await requireAdmin();
  const parsed = idSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid data" };
  await db.delete(staffInvites).where(and(eq(staffInvites.id, parsed.data.id), isNull(staffInvites.acceptedAt)));
  await audit(admin, "team.revoke", { type: "invite", id: parsed.data.id });
  revalidatePath("/dashboard/admin/team");

  return { ok: true };
}

export async function removeStaffAction(input: z.infer<typeof idSchema>): Promise<ActionResult> {
  const admin = await requireAdmin();
  const parsed = idSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid data" };

  await db.transaction(async (tx) => {
    const [master] = await tx.select().from(masters).where(eq(masters.id, parsed.data.id));
    if (!master?.userId) return;
    await tx.update(user).set({ role: "client" }).where(and(eq(user.id, master.userId), eq(user.role, "staff")));
    await tx.update(masters).set({ userId: null }).where(eq(masters.id, master.id));
  });

  await audit(admin, "team.remove", { type: "master", id: parsed.data.id });
  revalidatePath("/dashboard/admin/team");

  return { ok: true };
}
