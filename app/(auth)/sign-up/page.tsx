import { AuthPageComponent } from "@/modules/auth";

// interface
interface IProps {
  searchParams: Promise<{ invite?: string }>;
}

// page
export default async function Page({ searchParams }: IProps) {
  const { invite } = await searchParams;
  return <AuthPageComponent variant="sign-up" inviteToken={invite} />;
}
