import { ShopPage } from "@/views/shop.page";

export const metadata = { title: "Магазин" };
export default async function Page({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  return <ShopPage {...await searchParams} />;
}
