import { AuthPageComponent } from "@/modules/auth";

// interface
interface IProps {
  searchParams: Promise<{ token?: string; error?: string }>;
}

// page
export default async function Page({ searchParams }: IProps) {
  const { token, error } = await searchParams;
  return <AuthPageComponent variant="reset-password" token={token} error={error} />;
}
