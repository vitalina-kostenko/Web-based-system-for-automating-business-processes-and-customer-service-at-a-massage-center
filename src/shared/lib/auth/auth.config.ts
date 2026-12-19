import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { and, eq, isNull } from "drizzle-orm";
import { db, masters, staffInvites, user as userTable } from "../db";
import * as schema from "../db/db.schema";
import { hashInviteToken, normalizeEmail } from "./invite-token.util";
import { decideSignUpRole } from "./sign-up-role.util";

function readBody(context: unknown) {
  const body = (context as { body?: Record<string, unknown> } | null)?.body ?? {};
  return {
    accountType: body.accountType === "business" ? ("business" as const) : ("personal" as const),
    inviteToken: typeof body.inviteToken === "string" && body.inviteToken ? body.inviteToken : null,
  };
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
  },
  databaseHooks: {
    user: {
      create: {
        before: async (newUser, context) => {
          // Скрипти (seed) створюють акаунти без HTTP-запиту — їм роль виставляється окремо.
          if (!context) return;
          const { accountType, inviteToken } = readBody(context);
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
          return { data: { ...newUser, role: decision.role } };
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
    },
  },
  session: { expiresIn: 60 * 60 * 24 * 7 },
  plugins: [nextCookies()],
});
