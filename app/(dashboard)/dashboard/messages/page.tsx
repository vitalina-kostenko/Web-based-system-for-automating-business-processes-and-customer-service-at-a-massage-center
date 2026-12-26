import { MessagesModule } from "@/modules/messages";
import { titled } from "@/shared/i18n/page-title.server";

export const generateMetadata = titled("Messages");

// page
const Page = () => {
  return <MessagesModule />;
};

export default Page;
