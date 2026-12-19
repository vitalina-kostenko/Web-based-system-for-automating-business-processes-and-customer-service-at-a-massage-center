import { WalletPage } from "@/modules/wallet";

export default async function Page({ searchParams }: { searchParams: Promise<{ paid?: string; payment?: string }> }) {
  const { paid, payment } = await searchParams;
  return <WalletPage paid={paid === "1"} failed={payment} />;
}
