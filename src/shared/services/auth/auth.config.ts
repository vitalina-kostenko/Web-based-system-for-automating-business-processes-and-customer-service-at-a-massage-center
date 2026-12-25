import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { actionMail, isMailConfigured, sendMail } from "@/shared/services/mail/mail.service";
import { and, eq, isNull } from "drizzle-orm";
import {
  db,
  masters,
  staffInvites,
  user as userTable,
} from "@/shared/models";
import { encryptField } from "@/shared/services/crypto/field-crypto.util";
import { audit } from "@/shared/services/audit/audit.service";
import * as schema from "@/shared/models/db.schema";
import { DeletionRefused, eraseAccountData } from "@/shared/services/auth/account-deletion.service";
import { hashInviteToken, normalizeEmail } from "@/shared/services/auth/invite-token.util";
import { rememberReferral } from "@/shared/services/auth/referral-link.service";
import { decideSignUpRole } from "@/shared/services/auth/sign-up-role.util";

function readBody(context: unknown) {
  const body = (context as { body?: Record<string, unknown> } | null)?.body ?? {};

  return {
    accountType: body.accountType === "business" ? ("business" as const) : ("personal" as const),
    inviteToken: typeof body.inviteToken === "string" && body.inviteToken ? body.inviteToken : null,
    acceptTerms: body.acceptTerms === true,
    referralCode: typeof body.referralCode === "string" ? body.referralCode.toUpperCase() : null,
  };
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
      await sendMail({ to: user.email, subject: "Calma password changed", text: "Your account password was just changed. If it was not you, reset your password immediately." });
    },
    sendResetPassword: async ({ user, url }) => {
      await sendMail(actionMail(user.email, "Calma password reset", "You asked to reset your password. The link is valid for 30 minutes.", url, "Set a new password"));
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60 * 24,
    sendVerificationEmail: async ({ user, url }) => {
      await sendMail(actionMail(user.email, "Confirm your email in Calma", `Welcome, ${user.name}! Please confirm this is your email.`, url, "Confirm email"));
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
          throw new APIError("BAD_REQUEST", { message: "The centre owner's account cannot be deleted from the dashboard" });
        }

        await eraseAccountData(deleted.id).catch((error: unknown) => {
          if (error instanceof DeletionRefused) throw new APIError("BAD_REQUEST", { message: error.message });
          throw error;
        });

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
            throw new APIError("BAD_REQUEST", { message: "Consent to personal data processing is required" });
          }

          const invite = await findInvite(inviteToken);
          if (inviteToken && !invite) throw new APIError("BAD_REQUEST", { message: "Invitation not found" });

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
          const { inviteToken, referralCode } = readBody(context);
          const role = (createdUser as { role?: string }).role;
          if (role === "client") await rememberReferral(createdUser.id, referralCode);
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
              await sendMail({ to: actor.email, subject: "2FA is off", text: "Two-factor authentication on your Calma account was turned off. If it was not you, change your password." });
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
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.request && SERVER_ONLY_PATHS.has(ctx.path)) {
        throw new APIError("FORBIDDEN", { message: "This action is only available from your profile" });
      }
    }),
  },
  plugins: [
    twoFactor({ issuer: "Calma", backupCodeOptions: { amount: 8, length: 10 } }),
    nextCookies(),
  ],
});
