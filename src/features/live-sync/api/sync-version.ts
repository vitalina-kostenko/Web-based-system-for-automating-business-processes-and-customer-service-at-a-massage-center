import { createHash } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "@/shared/lib/db";
import type { SessionUser } from "@/shared/lib/auth/session.service";

/**
 * Відбиток даних, які бачить користувач. Якщо він змінився на іншому пристрої
 * (новий запис, зміна статусу, сповіщення, налаштування), клієнт перезавантажує дані сторінки.
 */
export async function getSyncVersion(user: SessionUser) {
  const scope =
    user.role === "admin"
      ? sql`true`
      : user.role === "staff"
        ? sql`a.master_id in (select id from masters where user_id = ${user.id})`
        : sql`a.user_id = ${user.id}`;
  const result = await db.execute(sql`
    select
      (select coalesce(md5(string_agg(a.id || ':' || a.status || ':' || extract(epoch from a.starts_at)::text, ',' order by a.id)), '')
         from appointments a where ${scope}) as appointments,
      (select count(*) || ':' || count(*) filter (where not read) from notifications where user_id = ${user.id}) as notifications,
      (select coalesce(extract(epoch from max(updated_at))::text, '') from client_preferences where user_id = ${user.id}) as preferences,
      (select coalesce(extract(epoch from max(updated_at))::text, '') from "user" where id = ${user.id}) as profile
  `);
  const row = result.rows[0] ?? {};
  return createHash("sha256").update(JSON.stringify(row)).digest("hex").slice(0, 16);
}
