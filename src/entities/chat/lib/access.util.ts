import { FREE_SUPPORT_DAYS } from "@/shared/config/wellness.config";

const DAY = 86_400_000;

// interface
export type SupportAccess = {
  allowed: boolean;
  until: Date | null;
  source: "trial" | "package" | "subscription" | null;
};
export type Viewer = { id: string; role: "client" | "staff" | "admin" | "support"; masterId?: string | null };
export type ConversationRef = { clientId: string; kind: "master" | "support"; masterId: string | null };

/**
 * Підтримка: перші 3 дні після реєстрації безкоштовно, далі за підпискою або поки діє пакет.
 * Повертає найпізнішу дату доступу з усіх джерел.
 */
export function supportAccess(input: {
  userCreatedAt: Date;
  packageSupportUntil?: Date | null;
  subscriptionUntil?: Date | null;
  now?: Date;
}): SupportAccess {
  const now = input.now ?? new Date();
  const candidates: { source: SupportAccess["source"]; until: Date }[] = [
    { source: "trial", until: new Date(input.userCreatedAt.getTime() + FREE_SUPPORT_DAYS * DAY) },
  ];
  if (input.packageSupportUntil) candidates.push({ source: "package", until: input.packageSupportUntil });
  if (input.subscriptionUntil) candidates.push({ source: "subscription", until: input.subscriptionUntil });
  const best = candidates.sort((a, b) => b.until.getTime() - a.until.getTime())[0];
  return best.until > now ? { allowed: true, until: best.until, source: best.source } : { allowed: false, until: best.until, source: null };
}

/** Чат із майстром — платний: після завершеної консультації в нього або з активним пакетом, де він вас уже приймав. */
export function masterChatAccess(input: { completedConsultation: boolean; activePackage: boolean; visitedMaster: boolean }) {
  if (input.completedConsultation) return { allowed: true as const, reason: "consultation" as const };
  if (input.activePackage && input.visitedMaster) return { allowed: true as const, reason: "package" as const };
  return { allowed: false as const, reason: input.visitedMaster ? ("needs_paid" as const) : ("never_visited" as const) };
}

/** Хто може читати й писати в розмову. */
export function canAccessConversation(conversation: ConversationRef, viewer: Viewer) {
  if (viewer.role === "admin") return true;
  if (viewer.role === "client") return conversation.clientId === viewer.id;
  if (viewer.role === "support") return conversation.kind === "support";
  return conversation.kind === "master" && !!viewer.masterId && conversation.masterId === viewer.masterId;
}

export const MESSAGE_MAX = 2000;

export function normalizeMessage(text: string) {
  const trimmed = text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return trimmed.length > MESSAGE_MAX ? null : trimmed || null;
}
