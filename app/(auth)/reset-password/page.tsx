import { ResetPasswordPage } from "@/modules/account-recovery";

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token, error } = await searchParams;
  return <ResetPasswordPage token={token} error={error} />;
}
