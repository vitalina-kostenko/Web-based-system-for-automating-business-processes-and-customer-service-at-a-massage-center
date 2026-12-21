import { withErrorHandling } from "@/shared/utils/route-handler.util";
import { canAccessConversation, getConversation, listMessages, markRead } from "@/entities/chat";
import { viewerFor } from "@/features/chat";
import { getSessionUser } from "@/shared/services/auth/session.service";

export const dynamic = "force-dynamic";

export const GET = withErrorHandling(async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const conversation = await getConversation(id);

  if (!conversation || !canAccessConversation(conversation, await viewerFor(user))) {
    return Response.json({ error: "not found" }, { status: 404 });
  }

  const afterParam = new URL(request.url).searchParams.get("after");
  const after = afterParam ? new Date(afterParam) : undefined;
  const items = await listMessages(id, after && !Number.isNaN(after.getTime()) ? after : undefined);
  await markRead(id, user.id);

  return Response.json(
    { messages: items.map(({ id: messageId, senderId, senderName, senderRole, body, createdAt }) => ({ id: messageId, senderId, senderName, senderRole, body, createdAt })) },
    { headers: { "Cache-Control": "no-store" } },
  );
});
