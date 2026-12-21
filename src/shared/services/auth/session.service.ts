import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { SITE_CONFIG } from "@/shared/constants/site.constants";
import { toRole, type Role } from "@/shared/constants/roles.constants";
import { auth } from "@/shared/services/auth/auth.config";

// interface
export interface ISessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export async function getSessionUser(): Promise<ISessionUser | null> {
  const session = await auth.api.getSession({ headers: await headers() });

  if (session) {
    const role = toRole((session.user as { role?: string }).role);

    return { id: session.user.id, name: session.user.name, email: session.user.email, role };
  }

  if (!SITE_CONFIG.isClerkEnabled) return null;
  const { auth: clerkAuth, currentUser } = await import("@clerk/nextjs/server");
  const { userId } = await clerkAuth();
  if (!userId) return null;
  const clerkUser = await currentUser();

  return {
    id: `clerk_${userId}`,
    name: clerkUser?.fullName ?? clerkUser?.username ?? "Client",
    email: clerkUser?.primaryEmailAddress?.emailAddress ?? "",
    role: "client",
  };
}

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) redirect("/sign-in");

  return user;
}

export async function requireStaff() {
  const user = await requireUser();
  if (user.role !== "staff") redirect("/dashboard");

  return user;
}

export async function requireSupport() {
  const user = await requireUser();
  if (user.role !== "support" && user.role !== "admin") redirect("/dashboard");

  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/dashboard");

  return user;
}
