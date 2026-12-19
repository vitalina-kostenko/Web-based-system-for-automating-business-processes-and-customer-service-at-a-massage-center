import { ResetPasswordPage } from "@/views/account-recovery.page";

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token, error } = await searchParams;
  return <ResetPasswordPage token={token} error={error} />;
}
