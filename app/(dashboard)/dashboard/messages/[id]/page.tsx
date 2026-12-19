import { ConversationPage } from "@/views/messages.page";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ConversationPage id={id} />;
}
