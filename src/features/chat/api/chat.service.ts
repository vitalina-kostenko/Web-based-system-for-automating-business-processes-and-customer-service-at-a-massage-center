import { getMasterChatOptions, getSupportAccess, type Viewer } from "@/entities/chat";
import { getMasterByUserId } from "@/entities/master";
import type { SessionUser } from "@/shared/services/auth/session.service";


export async function viewerFor(user: SessionUser): Promise<Viewer> {
  const master = user.role === "staff" ? await getMasterByUserId(user.id) : null;
  return { id: user.id, role: user.role, masterId: master?.id ?? null };
}

export async function clientCanWrite(clientId: string, kind: "master" | "support", masterId: string | null) {
  if (kind === "support") {
    const access = await getSupportAccess(clientId);
    return access.allowed ? { ok: true as const } : { ok: false as const, error: "Безкоштовні 3 дні підтримки минули. Продовжте доступ або оберіть пакет." };
  }
  const option = (await getMasterChatOptions(clientId)).find((o) => o.masterId === masterId);
  return option?.access.allowed
    ? { ok: true as const }
    : { ok: false as const, error: "Чат із майстром відкривається після оплаченої консультації або з активним пакетом." };
}

