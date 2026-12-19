import { AdminAuditPage } from "@/views/admin-audit.page";

export default async function Page({ searchParams }: { searchParams: Promise<{ action?: string }> }) {
  const { action } = await searchParams;
  return <AdminAuditPage action={action} />;
}
