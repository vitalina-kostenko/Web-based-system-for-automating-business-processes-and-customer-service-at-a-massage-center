import { requireUser } from "@/shared/services/auth/session.service";
import { getT } from "@/shared/i18n/get-t.server";
import { AdminOverview, ClientOverview, StaffOverview, SupportOverview, Reminders } from "./elements";
import { hasTwoFactor } from "@/entities/user";

// component
export async function DashboardPage() {
  const t = await getT();
  const user = await requireUser();
  const needs2fa = user.role !== "client" && !(await hasTwoFactor(user.id));
  // return
  return (
    <div className="space-y-6">
      {needs2fa && (
        <Reminders
          items={[
            {
              id: "2fa",
              tone: "warn",
              title: t("Увімкніть двофакторну автентифікацію"),
              body: t("Ви бачите дані клієнтів, тож вхід лише за паролем ризикований. Налаштування займе 2 хвилини."),
              href: "/dashboard/profile",
              action: t("Увімкнути"),
            },
          ]}
        />
      )}
      {user.role === "admin" ? (
        <AdminOverview user={user} />
      ) : user.role === "staff" ? (
        <StaffOverview user={user} />
      ) : user.role === "support" ? (
        <SupportOverview user={user} />
      ) : (
        <ClientOverview user={user} />
      )}
    </div>
  );
}
