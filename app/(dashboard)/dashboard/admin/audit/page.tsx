import { AdminAuditPage } from "@/modules/admin-audit";

export default async function Page({ searchParams }: { searchParams: Promise<{ action?: string }> }) {
  const { action } = await searchParams;
  return <AdminAuditPage action={action} />;
}
