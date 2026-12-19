import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { and, eq, gt, isNull, ne } from "drizzle-orm";
import {
  appointments,
  clientPreferences,
  db,
  masters,
  notifications,
  reviews,
  staffInvites,
  user as userTable,
  waitlist,
} from "../db";
import { encryptField } from "../crypto/field-crypto";
import * as schema from "../db/db.schema";
import { hashInviteToken, normalizeEmail } from "./invite-token.util";
import { decideSignUpRole } from "./sign-up-role.util";

function readBody(context: unknown) {
  const body = (context as { body?: Record<string, unknown> } | null)?.body ?? {};
  return {
    accountType: body.accountType === "business" ? ("business" as const) : ("personal" as const),
    inviteToken: typeof body.inviteToken === "string" && body.inviteToken ? body.inviteToken : null,
    acceptTerms: body.acceptTerms === true,
  };
}

/**
 * Право на видалення (закон «Про захист персональних даних»): персональні дані стираються,
 * майбутні записи скасовуються, а минулі лишаються знеособленими для обліку центру.
 */
async function erasePersonalData(userId: string) {
  await db.transaction(async (tx) => {
    await tx
      .update(appointments)
      .set({ status: "cancelled" })
      .where(and(eq(appointments.userId, userId), gt(appointments.startsAt, new Date()), ne(appointments.status, "completed")));
    await tx
      .update(appointments)
      .set({ clientName: "Видалений клієнт", clientEmail: `deleted-${userId}@calma.invalid`, notes: null })
      .where(eq(appointments.userId, userId));
    await tx.delete(clientPreferences).where(eq(clientPreferences.userId, userId));
    await tx.delete(notifications).where(eq(notifications.userId, userId));
    await tx.delete(waitlist).where(eq(waitlist.userId, userId));
    await tx.delete(reviews).where(eq(reviews.userId, userId));
  });
}

async function findInvite(token: string | null) {
  if (!token) return null;
  const [invite] = await db.select().from(staffInvites).where(eq(staffInvites.tokenHash, hashInviteToken(token)));
  return invite ?? null;
}

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  user: {
    additionalFields: {
      role: { type: "string", defaultValue: "client", input: false },
      phone: { type: "string", required: false },
    },
    // Без поштового сервісу адресу змінюємо одразу; пароль перевіряє серверна дія manage-account.
    changeEmail: { enabled: true, updateEmailWithoutVerification: true },
    deleteUser: {
      enabled: true,
      beforeDelete: async (deleted) => {
        if ((deleted as { role?: string }).role === "admin") {
          throw new APIError("BAD_REQUEST", { message: "Акаунт власника центру не можна видалити з кабінету" });
        }
        await erasePersonalData(deleted.id);
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (newUser, context) => {
          // Скрипти (seed) створюють акаунти без HTTP-запиту — їм роль виставляється окремо.
          if (!context) return { data: { ...newUser, phone: encryptField((newUser as { phone?: string }).phone) } };
          const { accountType, inviteToken, acceptTerms } = readBody(context);
          if (!acceptTerms) {
            throw new APIError("BAD_REQUEST", { message: "Потрібна згода на обробку персональних даних" });
          }
          const invite = await findInvite(inviteToken);
          if (inviteToken && !invite) throw new APIError("BAD_REQUEST", { message: "Запрошення не знайдено" });
          const owners = accountType === "business" && !invite
            ? await db.select({ id: userTable.id }).from(userTable).where(eq(userTable.role, "admin")).limit(1)
            : [];
          const decision = decideSignUpRole({
            accountType,
            hasOwner: owners.length > 0,
            invite,
            email: normalizeEmail(newUser.email),
            now: new Date(),
          });
          if (!decision.ok) throw new APIError("BAD_REQUEST", { message: decision.error });
          return {
            data: { ...newUser, role: decision.role, phone: encryptField((newUser as { phone?: string }).phone) },
          };
        },
        after: async (createdUser, context) => {
          const { inviteToken } = readBody(context);
          if (!inviteToken || (createdUser as { role?: string }).role !== "staff") return;
          const tokenHash = hashInviteToken(inviteToken);
          await db.transaction(async (tx) => {
            const [invite] = await tx
              .update(staffInvites)
              .set({ acceptedAt: new Date() })
              .where(and(eq(staffInvites.tokenHash, tokenHash), isNull(staffInvites.acceptedAt)))
              .returning();
            if (invite) await tx.update(masters).set({ userId: createdUser.id }).where(eq(masters.id, invite.masterId));
          });
        },
      },
      update: {
        // Телефон зберігається зашифрованим.
        before: async (data) => {
          if (typeof (data as { phone?: unknown }).phone !== "string") return;
          return { data: { ...data, phone: encryptField((data as { phone: string }).phone) } };
        },
      },
    },
  },
  session: { expiresIn: 60 * 60 * 24 * 7 },
  plugins: [nextCookies()],
});
