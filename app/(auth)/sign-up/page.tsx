import { AuthPage } from "@/views/auth.page";

export default async function Page({ searchParams }: { searchParams: Promise<{ invite?: string }> }) {
  const { invite } = await searchParams;
  return <AuthPage mode="sign-up" inviteToken={invite} />;
}
