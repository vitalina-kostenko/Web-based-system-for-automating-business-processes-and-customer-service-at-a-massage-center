import { Download, KeyRound, ShieldCheck, ShieldOff, UserRound, Database } from "lucide-react";
import { PasswordFormComponent, ProfileFormComponent } from "@/features/edit-profile";
import { ChangeEmailFormComponent, DeleteAccountFormComponent, TwoFactorSettingsComponent } from "@/features/manage-account";
import { ProfileTabsComponent } from "@/modules/profile/elements";
import { ROLE_LABELS } from "@/shared/constants/roles.constants";
import { requireUser } from "@/shared/services/auth/session.service";
import { initials } from "@/shared/utils/format.util";
import { getT } from "@/shared/i18n/get-t.server";
import { getUserProfile } from "@/entities/user";
import { Card } from "@/shared/ui";
import { EmptyStateComponent } from "@/shared/components";

// component
async function ProfilePageComponent() {
  const t = await getT();
  const user = await requireUser();
  const row = await getUserProfile(user.id);
  if (!row) return <EmptyStateComponent>{t("Профіль керується через Clerk.")}</EmptyStateComponent>;

  const phone = row.phone;
  const twoFactor = Boolean(row.twoFactorEnabled);

  // return
  return (
    <div className="w-full space-y-6">
      <section className="relative overflow-hidden rounded-3xl border border-border bg-surface p-6 shadow-sm sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-brand/10 blur-2xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <span className="flex size-20 shrink-0 items-center justify-center rounded-full bg-brand text-2xl font-semibold text-white shadow-md ring-4 ring-surface dark:text-bg">
            {initials(row.name)}
          </span>
          <div className="min-w-0 flex-1 space-y-1">
            <h1 className="truncate text-2xl font-semibold tracking-tight">{t(row.name)}</h1>
            <p className="truncate text-sm text-muted">{row.email}</p>
            <div className="flex flex-wrap gap-2 pt-2">
              <span className="rounded-full bg-surface px-3 py-1 text-xs font-medium ring-1 ring-border">{t(ROLE_LABELS[user.role])}</span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1 ${
                  twoFactor ? "bg-surface text-brand ring-brand/30" : "bg-surface text-warn ring-warn/30"
                }`}
              >
                {twoFactor ? <ShieldCheck className="size-3.5" /> : <ShieldOff className="size-3.5" />}
                {twoFactor ? t("Акаунт захищено 2FA") : t("2FA вимкнено")}
              </span>
              {!phone && <span className="rounded-full bg-surface px-3 py-1 text-xs font-medium text-muted ring-1 ring-border">{t("Додайте телефон")}</span>}
            </div>
          </div>
        </div>
      </section>

      <ProfileTabsComponent
        tabs={[
          {
            id: "personal",
            label: t("Особисті дані"),
            hint: t("Ім'я, телефон, email"),
            icon: <UserRound className="size-[18px]" />,
            content: (
              <Card className="divide-y divide-border [&>*]:py-6 [&>*:first-child]:pt-0 [&>*:last-child]:pb-0">
                <ProfileFormComponent name={row.name} email={row.email} phone={phone} />
                <ChangeEmailFormComponent email={row.email} />
              </Card>
            ),
          },
          {
            id: "security",
            label: t("Безпека"),
            hint: t("Пароль і двофакторний вхід"),
            icon: <KeyRound className="size-[18px]" />,
            content: (
              <Card className="divide-y divide-border [&>*]:py-6 [&>*:first-child]:pt-0 [&>*:last-child]:pb-0">
                <PasswordFormComponent />
                <TwoFactorSettingsComponent enabled={twoFactor} required={user.role !== "client"} />
              </Card>
            ),
          },
          {
            id: "data",
            label: t("Дані й акаунт"),
            hint: t("Експорт і видалення"),
            icon: <Database className="size-[18px]" />,
            content: (
              <div className="space-y-5">
                <Card as="section" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="font-semibold">{t("Мої дані")}</h2>
                    <p className="text-sm text-muted">{t("Завантажте все, що ми зберігаємо про вас, одним файлом JSON.")}</p>
                  </div>
                  <a href="/api/me/export" className="btn-outline shrink-0">
                    <Download className="size-4" /> {t("Завантажити")}</a>
                </Card>
                <DeleteAccountFormComponent
                  disabledReason={
                    user.role === "admin" ? t("Акаунт власника центру видаляється лише разом із центром. Зверніться до розробника.") : undefined
                  }
                />
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}

export default ProfilePageComponent;
