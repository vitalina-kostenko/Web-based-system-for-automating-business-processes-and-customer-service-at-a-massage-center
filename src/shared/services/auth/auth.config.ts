import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { actionMail, isMailConfigured, sendMail } from "../mail/mail.service";
import { and, eq, gt, isNull, ne } from "drizzle-orm";
import {
  appointments,
  clientPreferences,
  clientRatings,
  conversations,
  db,
  masters,
  notifications,
  reviews,
  staffInvites,
  telegramLinks,
  telegramLinkTokens,
  user as userTable,
  waitlist,
} from "@/shared/models";
import { encryptField } from "../crypto/field-crypto.util";
import { audit } from "../audit/audit.service";
import * as schema from "@/shared/models/db.schema";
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
    await tx.delete(clientRatings).where(eq(clientRatings.clientId, userId));
    await tx.delete(conversations).where(eq(conversations.clientId, userId));
    await tx.delete(telegramLinks).where(eq(telegramLinks.userId, userId));
    await tx.delete(telegramLinkTokens).where(eq(telegramLinkTokens.userId, userId));
  });
}

async function findInvite(token: string | null) {
  if (!token) return null;
  const [invite] = await db.select().from(staffInvites).where(eq(staffInvites.tokenHash, hashInviteToken(token)));
  return invite ?? null;
}

// constant
const SERVER_ONLY_PATHS = new Set(["/change-email", "/delete-user"]);

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema }),
  appName: "Calma",
  advanced: { useSecureCookies: process.env.NODE_ENV === "production", defaultCookieAttributes: { httpOnly: true, sameSite: "lax" } },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    maxPasswordLength: 128,
    requireEmailVerification: isMailConfigured(),
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 60 * 30,
    onPasswordReset: async ({ user }) => {
      await audit({ id: user.id, name: user.name }, "account.password_reset", { type: "user", id: user.id });
      await sendMail({ to: user.email, subject: "Пароль Calma змінено", text: "Пароль вашого акаунта щойно змінили. Якщо це були не ви, негайно відновіть пароль." });
    },
    sendResetPassword: async ({ user, url }) => {
      await sendMail(actionMail(user.email, "Відновлення пароля Calma", "Ви попросили відновити пароль. Посилання діє 30 хвилин.", url, "Задати новий пароль"));
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60 * 24,
    sendVerificationEmail: async ({ user, url }) => {
      await sendMail(actionMail(user.email, "Підтвердіть пошту в Calma", `Вітаємо, ${user.name}! Підтвердіть, що це ваша пошта.`, url, "Підтвердити пошту"));
    },
  },
  rateLimit: {
    enabled: process.env.NODE_ENV === "production",
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 10 },
      "/sign-up/email": { window: 60, max: 5 },
      "/request-password-reset": { window: 300, max: 3 },
      "/send-verification-email": { window: 300, max: 3 },
      "/two-factor/verify-totp": { window: 60, max: 5 },
      "/two-factor/verify-backup-code": { window: 60, max: 5 },
      "/change-email": { window: 300, max: 5 },
      "/delete-user": { window: 300, max: 5 },
    },
  },
  user: {
    additionalFields: {
      role: { type: "string", defaultValue: "client", input: false },
      phone: { type: "string", required: false },
    },
    changeEmail: { enabled: true, updateEmailWithoutVerification: true },
    deleteUser: {
      enabled: true,
      beforeDelete: async (deleted) => {
        if ((deleted as { role?: string }).role === "admin") {
          throw new APIError("BAD_REQUEST", { message: "Акаунт власника центру не можна видалити з кабінету" });
        }
        await erasePersonalData(deleted.id);
        await audit({ id: deleted.id, name: "", role: (deleted as { role?: string }).role }, "account.delete", { type: "user", id: deleted.id });
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (newUser, context) => {
          if (!context) return { data: { ...newUser, phone: encryptField((newUser as { phone?: string }).phone, "user.phone") } };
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
            data: { ...newUser, role: decision.role, phone: encryptField((newUser as { phone?: string }).phone, "user.phone") },
          };
        },
        after: async (createdUser, context) => {
          const { inviteToken } = readBody(context);
          const role = (createdUser as { role?: string }).role;
          if (!inviteToken || (role !== "staff" && role !== "support")) return;
          const tokenHash = hashInviteToken(inviteToken);
          await db.transaction(async (tx) => {
            const [invite] = await tx
              .update(staffInvites)
              .set({ acceptedAt: new Date() })
              .where(and(eq(staffInvites.tokenHash, tokenHash), isNull(staffInvites.acceptedAt)))
              .returning();
            if (invite?.masterId && role === "staff") {
              await tx.update(masters).set({ userId: createdUser.id }).where(eq(masters.id, invite.masterId));
            }
          });
        },
      },
      update: {
        before: async (data, context) => {
          const enabled = (data as { twoFactorEnabled?: unknown }).twoFactorEnabled;
          const actor = (context as { context?: { session?: { user?: { id: string; name: string; email: string; role?: string } } } } | null)?.context?.session?.user;
          if (typeof enabled === "boolean" && actor) {
            await audit({ id: actor.id, name: actor.name, role: actor.role }, enabled ? "account.2fa_enable" : "account.2fa_disable", { type: "user", id: actor.id });
            if (!enabled) {
              await sendMail({ to: actor.email, subject: "2FA вимкнено", text: "Двофакторну автентифікацію вашого акаунта Calma вимкнено. Якщо це були не ви, змініть пароль." });
            }
          }
          if (typeof (data as { phone?: unknown }).phone !== "string") return;
          return { data: { ...data, phone: encryptField((data as { phone: string }).phone, "user.phone") } };
        },
      },
    },
  },
  session: { expiresIn: 60 * 60 * 24 * 7 },
  hooks: {
    // Email change and account deletion go only through our server actions, which check the password and
    // send the warning letter. Direct HTTP calls would let a stolen session skip both, so they are refused.
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.request && SERVER_ONLY_PATHS.has(ctx.path)) {
        throw new APIError("FORBIDDEN", { message: "Ця дія доступна лише з профілю" });
      }
    }),
  },
  plugins: [
    twoFactor({ issuer: "Calma", backupCodeOptions: { amount: 8, length: 10 } }),
    nextCookies(),
  ],
});
