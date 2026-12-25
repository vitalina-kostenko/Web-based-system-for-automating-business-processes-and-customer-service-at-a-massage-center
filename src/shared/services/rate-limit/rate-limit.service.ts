import { sql } from "drizzle-orm";
import { db } from "@/shared/models";
import { getSessionUser } from "@/shared/services/auth/session.service";

// interface
export interface ILimitResult { allowed: boolean; retryAfterSec: number }

export function decideWindow(state: { windowStart: number; count: number } | null, limit: number, windowMs: number, now: number) {
  if (!state || now - state.windowStart >= windowMs) return { allowed: true, next: { windowStart: now, count: 1 } };

  if (state.count >= limit) {
    return { allowed: false, next: state, retryAfterSec: Math.ceil((state.windowStart + windowMs - now) / 1000) };
  }

  return { allowed: true, next: { windowStart: state.windowStart, count: state.count + 1 } };
}

export async function rateLimit(key: string, limit: number, windowSec: number, now = Date.now()): Promise<ILimitResult> {
  const windowMs = windowSec * 1000;

  const result = await db.execute(sql`
    insert into action_limits (key, window_start, count) values (${key}, ${now}, 1)
    on conflict (key) do update set
      window_start = case when ${now} - action_limits.window_start >= ${windowMs} then ${now} else action_limits.window_start end,
      count = case when ${now} - action_limits.window_start >= ${windowMs} then 1 else action_limits.count + 1 end
    returning window_start, count
  `);

  const row = result.rows[0] as { window_start: string | number; count: number };
  const count = Number(row.count);
  const start = Number(row.window_start);
  if (count <= limit) return { allowed: true, retryAfterSec: 0 };

  return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((start + windowMs - now) / 1000)) };
}

export async function isLimited(key: string, limit: number, windowSec: number, now = Date.now()) {
  const result = await db.execute(sql`select 1 from action_limits where key = ${key} and count >= ${limit} and ${now} - window_start < ${windowSec * 1000}`);

  return result.rows.length > 0;
}

export function limitMessage(result: ILimitResult) {
  return `Too many attempts. Try again in ${result.retryAfterSec} s.`;
}

export async function actionLimit(scope: string, limit = 30, windowSec = 60): Promise<string | null> {
  const user = await getSessionUser();
  const who = user?.id ?? "anon";
  const result = await rateLimit(`act:${scope}:${who}`, limit, windowSec);

  return result.allowed ? null : limitMessage(result);
}
