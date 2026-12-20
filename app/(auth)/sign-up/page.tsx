import { AuthPage } from "@/modules/auth";

export default async function Page({ searchParams }: { searchParams: Promise<{ invite?: string }> }) {
  const { invite } = await searchParams;
  return <AuthPage variant="sign-up" inviteToken={invite} />;
}
