"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { addMessage, canAccessConversation, findOrCreateConversation, getConversation, normalizeMessage } from "@/entities/chat";
import { getMasterById } from "@/entities/master";
import { notify } from "@/entities/notification";
import { requireUser } from "@/shared/services/auth/session.service";
import { limitMessage, rateLimit } from "@/shared/services/rate-limit/rate-limit.service";
import { clientCanWrite, viewerFor } from "@/features/chat/api/chat.service";
import type { ActionResult } from "@/shared/interfaces";

// interface
type ChatResult = ActionResult<{ id?: string }>;

export async function openSupportChatAction(): Promise<ChatResult> {
  const user = await requireUser();
  if (user.role !== "client") return { ok: false, error: "Чат підтримки доступний клієнтам" };
  const conversation = await findOrCreateConversation(user.id, "support", null);
  return { ok: true, id: conversation.id };
}

export async function openMasterChatAction(input: { masterId: string }): Promise<ChatResult> {
  const user = await requireUser();
  if (user.role !== "client") return { ok: false, error: "Лише для клієнтів" };
  const check = await clientCanWrite(user.id, "master", input.masterId);
  if (!check.ok) return check;
  const conversation = await findOrCreateConversation(user.id, "master", input.masterId);
  return { ok: true, id: conversation.id };
}

const sendSchema = z.object({ conversationId: z.string().min(1), body: z.string().min(1).max(4000) });

export async function sendMessageAction(input: z.infer<typeof sendSchema>): Promise<ChatResult> {
  const user = await requireUser();
  const parsed = sendSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Порожнє повідомлення" };
  const body = normalizeMessage(parsed.data.body);
  if (!body) return { ok: false, error: "Повідомлення до 2000 символів" };
  const conversation = await getConversation(parsed.data.conversationId);
  if (!conversation || !canAccessConversation(conversation, await viewerFor(user))) {
    return { ok: false, error: "Розмову не знайдено" };
  }
  if (user.role === "client") {
    const check = await clientCanWrite(user.id, conversation.kind, conversation.masterId);
    if (!check.ok) return check;
  }
  const limit = await rateLimit(`chat:${user.id}`, 30, 60);
  if (!limit.allowed) return { ok: false, error: limitMessage(limit) };

  await addMessage({ conversationId: conversation.id, senderId: user.id, senderRole: user.role, senderName: user.name, body });

  if (user.role === "client" && conversation.kind === "master" && conversation.masterId) {
    const master = await getMasterById(conversation.masterId);
    if (master?.userId) await notify(master.userId, "Нове повідомлення", `${user.name} написав(-ла) у чат.`);
  } else if (user.role !== "client") {
    await notify(conversation.clientId, "Нова відповідь у чаті", conversation.kind === "support" ? "Відповіла підтримка Calma." : `Відповів(-ла) ${user.name}.`);
  }
  revalidatePath("/dashboard/messages");
  return { ok: true };
}
