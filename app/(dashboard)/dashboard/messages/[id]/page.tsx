import type { FC } from "react";
import { MessagesModule } from "@/modules/messages";
import { titled } from "@/shared/i18n/page-title.server";

export const generateMetadata = titled("Messages");

// interface
interface IProps {
  params: Promise<{ id: string }>;
}

// page
const Page: FC<Readonly<IProps>> = async (props) => {
  const { params } = props;
  const { id } = await params;

  return <MessagesModule conversationId={id} />;
};

export default Page;
