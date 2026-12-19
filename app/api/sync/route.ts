import { getSyncVersion } from "@/features/live-sync";
import { getSessionUser } from "@/shared/lib/auth/session.service";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  return Response.json({ version: await getSyncVersion(user) }, { headers: { "Cache-Control": "no-store" } });
}
