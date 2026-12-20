import { MessagesPageComponent } from "@/modules/messages";

// interface
interface IProps {
  params: Promise<{ id: string }>;
}

// page
export default async function Page({ params }: IProps) {
  const { id } = await params;
  return <MessagesPageComponent conversationId={id} />;
}
