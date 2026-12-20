import { Headset, Mail, UserCheck, UserX } from "lucide-react";
import { listSupportTeam, listTeam } from "@/entities/master";
import { InviteStaffForm, TeamMemberActions } from "@/features/manage-team";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { formatDateTime, initials } from "@/shared/utils/format.util";
import { getT, getLocale } from "@/shared/i18n/get-t.server";
import { localeTags } from "@/shared/i18n";

// component
export async function AdminTeamPage() {
  const locale = await getLocale();
  const t = await getT();
  await requireAdmin();
  const [team, support] = await Promise.all([listTeam(), listSupportTeam()]);
  const free = team.filter((member) => !member.account).map(({ id, name }) => ({ id, name }));
  // return
  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">{t("Команда")}</h1>
        <p className="text-sm text-muted">
          {t("Запросіть майстрів і підтримку. Майстер бачить лише свої сеанси й клієнтів, підтримка допомагає клієнтам обрати процедуру й майстра в чаті.")}</p>
      </div>
      <InviteStaffForm masters={free} />
      <ul className="grid gap-3 md:grid-cols-2">
        {team.map((member) => (
          <li key={member.id} className="card flex items-center gap-4">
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
                  <Mail className="size-3.5" /> {t("Запрошено")}{" "}{member.invite.email} {t("· до")}{" "}{formatDateTime(member.invite.expiresAt, localeTags[locale])}
                </p>
              ) : (
                <p className="flex items-center gap-1.5 text-xs text-muted">
                  <UserX className="size-3.5" /> {t("Без акаунта")}</p>
              )}
            </div>
            <TeamMemberActions masterId={member.id} inviteId={member.invite?.id} hasAccount={Boolean(member.account)} />
          </li>
        ))}
      </ul>
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 font-semibold">
          <Headset className="size-4 text-brand" /> {t("Підтримка")}</h2>
        {support.members.length === 0 && support.invites.length === 0 && (
          <p className="card text-sm text-muted">{t("Ще нікого. Оберіть роль «Підтримка» у формі запрошення вище.")}</p>
        )}
        <ul className="grid gap-3 md:grid-cols-2">
          {support.members.map((member) => (
            <li key={member.id} className="card flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-full bg-soft font-semibold text-brand">{initials(member.name)}</span>
              <span className="min-w-0">
                <span className="block truncate font-medium">{member.name}</span>
                <span className="block truncate text-xs text-muted">{member.email}</span>
              </span>
            </li>
          ))}
          {support.invites.map((invite) => (
            <li key={invite.id} className="card flex items-center gap-2 text-sm text-muted">
              <Mail className="size-4" /> {t("Запрошено")}{" "}{invite.email} {t("· до")}{" "}{formatDateTime(invite.expiresAt, localeTags[locale])}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
