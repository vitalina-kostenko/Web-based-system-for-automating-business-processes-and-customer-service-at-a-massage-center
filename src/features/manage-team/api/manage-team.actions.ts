"use server";

import { randomUUID } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { audit } from "@/entities/audit";
import { z } from "zod";
import { db, masters, staffInvites, user } from "@/shared/lib/db";

import { requireAdmin } from "@/shared/lib/auth/session.service";
import { createInviteToken, normalizeEmail } from "@/shared/lib/auth/invite-token.util";

const INVITE_DAYS = 7;

const inviteSchema = z
  .object({
    email: z.string().trim().email("Вкажіть коректний email"),
    role: z.enum(["staff", "support"]).default("staff"),
    masterId: z.string().optional(),
    newName: z.string().trim().max(80).optional(),
    newSpecialty: z.string().trim().max(120).optional(),
  })
  .refine((data) => data.role === "support" || data.masterId || (data.newName && data.newName.length >= 2), {
    message: "Оберіть майстра або вкажіть ім'я нового",
  });

const idSchema = z.object({ id: z.string().min(1) });

async function baseUrl() {
  const fromEnv = process.env.BETTER_AUTH_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
}

// interface
type InviteResult = { ok: true; link: string } | { ok: false; error: string };

const fail = (error: string): InviteResult => ({ ok: false, error });

export async function inviteStaffAction(input: z.input<typeof inviteSchema>): Promise<InviteResult> {
  const admin = await requireAdmin();
  const parsed = inviteSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Некоректні дані");
  const email = normalizeEmail(parsed.data.email);

  const [existing] = await db.select({ role: user.role }).from(user).where(eq(user.email, email));
  if (existing) return fail("Акаунт з цією поштою вже існує. Запрошення потрібне для нової пошти");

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
      if (!master) return "Майстра не знайдено";
      if (master.userId) return "У цього майстра вже є акаунт";
    } else {
      masterId = randomUUID();
      await tx.insert(masters).values({
        id: masterId,
        name: parsed.data.newName!,
        specialty: parsed.data.newSpecialty || "Масажист",
      });
    }
    // Одне активне запрошення на майстра: старі відкликаються.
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

export async function revokeInviteAction(input: z.infer<typeof idSchema>) {
  const admin = await requireAdmin();
  const parsed = idSchema.safeParse(input);
  if (!parsed.success) return;
  await db.delete(staffInvites).where(and(eq(staffInvites.id, parsed.data.id), isNull(staffInvites.acceptedAt)));
  await audit(admin, "team.revoke", { type: "invite", id: parsed.data.id });
  revalidatePath("/dashboard/admin/team");
}

// Відключає акаунт від майстра: людина стає звичайним клієнтом, записи й графік майстра лишаються.
export async function removeStaffAction(input: z.infer<typeof idSchema>) {
  const admin = await requireAdmin();
  const parsed = idSchema.safeParse(input);
  if (!parsed.success) return;
  await db.transaction(async (tx) => {
    const [master] = await tx.select().from(masters).where(eq(masters.id, parsed.data.id));
    if (!master?.userId) return;
    await tx.update(user).set({ role: "client" }).where(and(eq(user.id, master.userId), eq(user.role, "staff")));
    await tx.update(masters).set({ userId: null }).where(eq(masters.id, master.id));
  });
  await audit(admin, "team.remove", { type: "master", id: parsed.data.id });
  revalidatePath("/dashboard/admin/team");
}
