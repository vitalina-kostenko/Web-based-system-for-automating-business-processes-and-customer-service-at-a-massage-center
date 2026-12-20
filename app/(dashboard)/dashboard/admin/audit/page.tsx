import { AdminAuditPageComponent } from "@/modules/admin-audit";

// interface
interface IProps {
  searchParams: Promise<{ action?: string }>;
}

// page
export default async function Page({ searchParams }: IProps) {
  const { action } = await searchParams;
  return <AdminAuditPageComponent action={action} />;
}
