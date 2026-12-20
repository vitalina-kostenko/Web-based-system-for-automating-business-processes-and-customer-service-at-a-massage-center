import { MessagesPage } from "@/modules/messages";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <MessagesPage conversationId={id} />;
}
