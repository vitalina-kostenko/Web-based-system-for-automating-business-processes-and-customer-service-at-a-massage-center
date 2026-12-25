import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "@/shared/models";
import type { ISessionUser } from "@/shared/services/auth/session.service";

export async function getSyncVersion(user: ISessionUser) {
  const scope =
    user.role === "admin"
      ? sql`true`
      : user.role === "staff"
        ? sql`a.master_id in (select id from masters where user_id = ${user.id})`
        : sql`a.user_id = ${user.id}`;

  const chats =
    user.role === "admin"
      ? sql`true`
      : user.role === "support"
        ? sql`c.kind = 'support'`
        : user.role === "staff"
          ? sql`c.master_id in (select id from masters where user_id = ${user.id})`
          : sql`c.client_id = ${user.id}`;

  const result = await db.execute(sql`
    select
      (select coalesce(md5(string_agg(a.id || ':' || a.master_id || ':' || a.status || ':' || extract(epoch from a.starts_at)::text, ',' order by a.id)), '')
         from appointments a where ${scope}) as appointments,
      (select coalesce(md5(string_agg(o.id, ',' order by o.id)), '') from master_time_off o) as time_off,
      (select count(*) || ':' || count(*) filter (where not read) from notifications where user_id = ${user.id}) as notifications,
      (select count(*) || ':' || count(*) filter (where m.read_at is null)
         from messages m join conversations c on c.id = m.conversation_id where ${chats}) as messages,
      (select coalesce(extract(epoch from max(updated_at))::text, '') from client_preferences where user_id = ${user.id}) as preferences,
      (select coalesce(extract(epoch from max(updated_at))::text, '') from "user" where id = ${user.id}) as profile
  `);

  const row = result.rows[0] ?? {};

  return createHash("sha256").update(JSON.stringify(row)).digest("hex").slice(0, 16);
}
