import { requireUser } from "@/shared/services/auth/session.service";
import { getT } from "@/shared/i18n/get-t.server";
import { AdminOverviewComponent } from "@/modules/dashboard/elements/admin-overview";
import { ClientOverviewComponent } from "@/modules/dashboard/elements/client-overview";
import { StaffOverviewComponent } from "@/modules/dashboard/elements/staff-overview";
import { SupportOverviewComponent } from "@/modules/dashboard/elements/support-overview";
import { RemindersComponent } from "@/modules/dashboard/elements/reminders";
import { hasTwoFactor } from "@/entities/user";

// module
const DashboardModule = async () => {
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
              title: t("Enable two-factor authentication"),
              body: t("You can see client data, so signing in with just a password is risky. Setting it up takes 2 minutes."),
              href: "/dashboard/profile",
              action: t("Enable"),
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
};

export default DashboardModule;
