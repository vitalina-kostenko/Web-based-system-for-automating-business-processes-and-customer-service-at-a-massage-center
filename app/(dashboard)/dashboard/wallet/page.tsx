import { WalletModule } from "@/modules/wallet";
import { titled } from "@/shared/i18n/page-title.server";

export const generateMetadata = titled("Wallet");

// page
const Page = () => {
  return <WalletModule />;
};

export default Page;
