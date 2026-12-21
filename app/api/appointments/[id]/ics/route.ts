import { withErrorHandling } from "@/shared/utils/route-handler.util";
import { buildIcs, getAppointmentWithAccess } from "@/entities/appointment";
import { getSessionUser } from "@/shared/services/auth/session.service";
import { SITE_CONFIG } from "@/shared/constants/site.constants";

export const GET = withErrorHandling(async (_request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await getSessionUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { id } = await params;
  const item = await getAppointmentWithAccess(id);
  const allowed = item && (item.ownerId === user.id || item.masterUserId === user.id || user.role === "admin");
  if (!item || !allowed) return new Response("Not found", { status: 404 });

  const body = buildIcs({
    id: item.id,
    title: `${item.serviceName} · ${SITE_CONFIG.name}`,
    description: `Master: ${item.masterName}`,
    location: SITE_CONFIG.name,
    startsAt: item.startsAt,
    endsAt: item.endsAt,
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="calma-${item.startsAt.toISOString().slice(0, 10)}.ics"`,
      "Cache-Control": "private, no-store",
    },
  });
});
