import { buildReport, readPeriod } from "@/features/export-report";
import { audit } from "@/entities/audit";
import { getT } from "@/shared/i18n/get-t.server";
import { getSessionUser } from "@/shared/services/auth/session.service";
import { rateLimit } from "@/shared/services/rate-limit/rate-limit.service";
import { withErrorHandling } from "@/shared/utils/route-handler.util";

export const dynamic = "force-dynamic";

export const GET = withErrorHandling(async (request: Request) => {
  const user = await getSessionUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (user.role !== "admin") return new Response("Forbidden", { status: 403 });
  const limit = await rateLimit(`report:${user.id}`, 10, 60);
  if (!limit.allowed) return new Response("Too many requests", { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } });
  const { searchParams } = new URL(request.url);
  const period = readPeriod(searchParams.get("from"), searchParams.get("to"));
  if (!period) return new Response("Invalid period", { status: 400 });
  const file = await buildReport(period, await getT());
  await audit(user, "report.download", { type: "report" }, { from: period.from, to: period.to });

  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="calma-report-${period.from}-${period.to}.xlsx"`,
      "Cache-Control": "private, no-store",
    },
  });
});
