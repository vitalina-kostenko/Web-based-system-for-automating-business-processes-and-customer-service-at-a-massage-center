import { requireUser } from "@/shared/services/auth/session.service";
import { getT } from "@/shared/i18n/get-t.server";
import { AdminOverviewComponent, ClientOverviewComponent, StaffOverviewComponent, SupportOverviewComponent, RemindersComponent } from "@/modules/dashboard/elements";
import { hasTwoFactor } from "@/entities/user";

// component
async function DashboardPageComponent() {
  const t = await getT();
  const user = await requireUser();
  const needs2fa = user.role !== "client" && !(await hasTwoFactor(user.id));
  // return
  return (
    <div className="space-y-6">
      {needs2fa && (
        <RemindersComponent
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
        <AdminOverviewComponent user={user} />
      ) : user.role === "staff" ? (
        <StaffOverviewComponent user={user} />
      ) : user.role === "support" ? (
        <SupportOverviewComponent user={user} />
      ) : (
        <ClientOverviewComponent user={user} />
      )}
    </div>
  );
}

export default DashboardPageComponent;
