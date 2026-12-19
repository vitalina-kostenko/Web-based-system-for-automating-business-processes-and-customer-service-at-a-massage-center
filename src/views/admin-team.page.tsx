import { Mail, UserCheck, UserX } from "lucide-react";
import { listTeam } from "@/entities/master";
import { InviteStaffForm, TeamMemberActions } from "@/features/manage-team";
import { requireAdmin } from "@/shared/lib/auth/session.service";
import { formatDateTime, initials } from "@/shared/lib/format.util";

// page
export async function AdminTeamPage() {
  await requireAdmin();
  const team = await listTeam();
  const free = team.filter((member) => !member.account).map(({ id, name }) => ({ id, name }));
  // return
  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Команда</h1>
        <p className="text-sm text-muted">
          Запросіть майстрів: кожен отримає власний вхід і бачитиме лише свої сеанси та своїх клієнтів.
        </p>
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
              <p className="truncate text-xs text-muted">{member.specialty}</p>
              {member.account ? (
                <p className="flex items-center gap-1.5 truncate text-xs text-brand">
                  <UserCheck className="size-3.5" /> {member.account.email}
                </p>
              ) : member.invite ? (
                <p className="flex items-center gap-1.5 truncate text-xs text-warn">
                  <Mail className="size-3.5" /> Запрошено {member.invite.email} · до {formatDateTime(member.invite.expiresAt)}
                </p>
              ) : (
                <p className="flex items-center gap-1.5 text-xs text-muted">
                  <UserX className="size-3.5" /> Без акаунта
                </p>
              )}
            </div>
            <TeamMemberActions masterId={member.id} inviteId={member.invite?.id} hasAccount={Boolean(member.account)} />
          </li>
        ))}
      </ul>
    </div>
  );
}
