import { Headset, Mail, UserCheck, UserX } from "lucide-react";
import { listSupportTeam, listTeam } from "@/entities/master";
import { InviteStaffFormComponent, TeamMemberActionsComponent } from "@/features/manage-team";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { formatDateTime, initials } from "@/shared/utils/format.util";
import { getT, getLocale } from "@/shared/i18n/get-t.server";
import { LOCALE_TAGS } from "@/shared/i18n";
import { Card, PageTitle } from "@/shared/ui";
import { EmptyStateComponent } from "@/shared/components";

// component
async function AdminTeamPageComponent() {
  const locale = await getLocale();
  const t = await getT();
  await requireAdmin();
  const [team, support] = await Promise.all([listTeam(), listSupportTeam()]);
  const free = team.filter((member) => !member.account).map(({ id, name }) => ({ id, name }));
  // return
  return (
    <div className="space-y-6">
      <div>
        <PageTitle>{t("Команда")}</PageTitle>
        <p className="text-sm text-muted">
          {t("Запросіть майстрів і підтримку. Майстер бачить лише свої сеанси й клієнтів, підтримка допомагає клієнтам обрати процедуру й майстра в чаті.")}</p>
      </div>
      <InviteStaffFormComponent masters={free} />
      <ul className="grid gap-3 md:grid-cols-2">
        {team.map((member) => (
          <Card as="li" className="flex items-center gap-4" key={member.id}>
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-soft font-semibold text-brand">
              {initials(member.name)}
            </span>
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="truncate font-medium">{member.name}</p>
              <p className="truncate text-xs text-muted">{t(member.specialty)}</p>
              {member.account ? (
                <p className="flex items-center gap-1.5 truncate text-xs text-brand">
                  <UserCheck className="size-3.5" /> {member.account.email}
                </p>
              ) : member.invite ? (
                <p className="flex items-center gap-1.5 truncate text-xs text-warn">
                  <Mail className="size-3.5" /> {t("Запрошено")}{" "}{member.invite.email} {t("· до")}{" "}{formatDateTime(member.invite.expiresAt, LOCALE_TAGS[locale])}
                </p>
              ) : (
                <p className="flex items-center gap-1.5 text-xs text-muted">
                  <UserX className="size-3.5" /> {t("Без акаунта")}</p>
              )}
            </div>
            <TeamMemberActionsComponent masterId={member.id} inviteId={member.invite?.id} hasAccount={Boolean(member.account)} />
          </Card>
        ))}
      </ul>
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 font-semibold">
          <Headset className="size-4 text-brand" /> {t("Підтримка")}</h2>
        {support.members.length === 0 && support.invites.length === 0 && (
          <EmptyStateComponent>{t("Ще нікого. Оберіть роль «Підтримка» у формі запрошення вище.")}</EmptyStateComponent>
        )}
        <ul className="grid gap-3 md:grid-cols-2">
          {support.members.map((member) => (
            <Card as="li" className="flex items-center gap-3" key={member.id}>
              <span className="flex size-10 items-center justify-center rounded-full bg-soft font-semibold text-brand">{initials(member.name)}</span>
              <span className="min-w-0">
                <span className="block truncate font-medium">{member.name}</span>
                <span className="block truncate text-xs text-muted">{member.email}</span>
              </span>
            </Card>
          ))}
          {support.invites.map((invite) => (
            <Card as="li" className="flex items-center gap-2 text-sm text-muted" key={invite.id}>
              <Mail className="size-4" /> {t("Запрошено")}{" "}{invite.email} {t("· до")}{" "}{formatDateTime(invite.expiresAt, LOCALE_TAGS[locale])}
            </Card>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default AdminTeamPageComponent;
