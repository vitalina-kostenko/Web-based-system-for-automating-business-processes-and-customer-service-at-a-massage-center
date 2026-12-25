import type { FC } from "react";
import { Headset, Mail, UserCheck, UserX } from "lucide-react";
import { listSupportTeam, listTeam } from "@/entities/master";
import { InviteStaffFormComponent } from "@/modules/admin-team/elements/invite-staff-form";
import { TeamMemberActionsComponent } from "@/modules/admin-team/elements/team-member-actions";
import { cityOptions, listLocations } from "@/entities/location";
import { ACCOUNT_STATES } from "@/modules/admin-team/admin-team.constants";
import { FilterBarComponent, type IFilterField } from "@/shared/components/filter-bar";
import { matchesText, type Filters } from "@/shared/utils/filters.util";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { formatDateTime, initials } from "@/shared/utils/format.util";
import { getT, getLocale } from "@/shared/i18n/get-t.server";
import { LOCALE_TAGS } from "@/shared/i18n";
import { Card, PageTitle } from "@/shared/ui";
import { EmptyStateComponent } from "@/shared/components/empty-state";

// interface
interface IProps { filters: Filters }

// module
const AdminTeamModule: FC<Readonly<IProps>> = async (props) => {
  const { filters } = props;
  const locale = await getLocale();
  const t = await getT();
  await requireAdmin();
  const [team, support, locations] = await Promise.all([listTeam(), listSupportTeam(), listLocations()]);
  const free = team.filter((member) => !member.account).map(({ id, name }) => ({ id, name }));

  const account = (member: (typeof team)[number]) => (member.account ? "connected" : member.invite ? "invited" : "none");

  const found = team.filter(
    (member) =>
      matchesText(filters.q, member.name, t(member.name), t(member.specialty), member.account?.email, member.invite?.email) &&
      (!filters.city || member.locationId === filters.city) &&
      (!filters.account || account(member) === filters.account),
  );

  const fields: IFilterField[] = [
    { kind: "search", name: "q", placeholder: "Name, specialisation or email" },
    { kind: "select", name: "city", all: "All cities", options: cityOptions(locations) },
    { kind: "select", name: "account", all: "Any account status", options: ACCOUNT_STATES },
  ];

  // return
  return (
    <div className="space-y-6">
      <div>
        <PageTitle>{t("Team")}</PageTitle>
        <p className="text-sm text-muted">
          {t("Invite masters and support. A master sees only their own sessions and clients; support helps clients choose a treatment and a master in the chat.")}</p>
      </div>
      <InviteStaffFormComponent masters={free} />
      <FilterBarComponent fields={fields} found={found.length} />
      {team.length > 0 && found.length === 0 && <EmptyStateComponent>{t("Nothing found. Change the filters.")}</EmptyStateComponent>}
      <ul className="grid gap-3 md:grid-cols-2">
        {found.map((member) => (
          <Card as="li" className="flex min-w-0 items-center gap-4" key={member.id}>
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
                  <Mail className="size-3.5" /> {t("Invited")}{" "}{member.invite.email} {t("· until")}{" "}{formatDateTime(member.invite.expiresAt, LOCALE_TAGS[locale])}
                </p>
              ) : (
                <p className="flex items-center gap-1.5 text-xs text-muted">
                  <UserX className="size-3.5" /> {t("No account")}</p>
              )}
            </div>
            <TeamMemberActionsComponent masterId={member.id} inviteId={member.invite?.id} hasAccount={Boolean(member.account)} />
          </Card>
        ))}
      </ul>
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 font-semibold">
          <Headset className="size-4 text-brand" /> {t("Support")}</h2>
        {support.members.length === 0 && support.invites.length === 0 && (
          <EmptyStateComponent>{t("Nobody yet. Choose the \"Support\" role in the invitation form above.")}</EmptyStateComponent>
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
              <Mail className="size-4" /> {t("Invited")}{" "}{invite.email} {t("· until")}{" "}{formatDateTime(invite.expiresAt, LOCALE_TAGS[locale])}
            </Card>
          ))}
        </ul>
      </section>
    </div>
  );
};

export default AdminTeamModule;
