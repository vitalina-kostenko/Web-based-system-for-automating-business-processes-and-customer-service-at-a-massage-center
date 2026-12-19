import { buildPersonalExport } from "@/features/manage-account";
import { audit } from "@/entities/audit";
import { getSessionUser } from "@/shared/lib/auth/session.service";
import { rateLimit } from "@/shared/lib/rate-limit/rate-limit.service";

export const dynamic = "force-dynamic";

// Завантаження всіх своїх персональних даних у JSON.
export async function GET() {
  const user = await getSessionUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const limit = await rateLimit(`export:${user.id}`, 5, 3600);
  if (!limit.allowed) return new Response("Too many requests", { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } });
  const data = await buildPersonalExport(user.id);
  await audit(user, "account.export", { type: "user", id: user.id });
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="calma-my-data-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
}
