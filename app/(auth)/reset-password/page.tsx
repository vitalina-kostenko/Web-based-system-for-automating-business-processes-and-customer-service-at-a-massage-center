import { AuthPage } from "@/modules/auth";

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token, error } = await searchParams;
  return <AuthPage variant="reset-password" token={token} error={error} />;
}
