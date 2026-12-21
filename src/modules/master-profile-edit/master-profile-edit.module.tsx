import type { FC } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listLocations } from "@/entities/location";
import { getMasterByUserId, getMasterProfile } from "@/entities/master";
import { MasterProfileFormComponent } from "@/modules/master-profile-edit/elements/master-profile-form";
import { requireAdmin, requireStaff } from "@/shared/services/auth/session.service";
import { getT } from "@/shared/i18n/get-t.server";
import { EmptyStateComponent } from "@/shared/components/empty-state";
import { PageTitle } from "@/shared/ui";

// interface
type MasterProfileEditPageProps = { variant: "own" } | { variant: "admin"; id: string };

// utils
async function resolveMasterId(props: MasterProfileEditPageProps) {
  if (props.variant === "admin") {
    await requireAdmin();

    return props.id;
  }

  const user = await requireStaff();
  const master = await getMasterByUserId(user.id);

  return master?.id ?? null;
}

// module
const MasterProfileEditModule: FC<Readonly<MasterProfileEditPageProps>> = async (props) => {
  const t = await getT();
  const isAdmin = props.variant === "admin";
  const masterId = await resolveMasterId(props);

  if (!masterId) {
    // return
    return <EmptyStateComponent>{t("Your account is not linked to a master yet. Contact the centre's owner.")}</EmptyStateComponent>;
  }

  const [profile, locations] = await Promise.all([getMasterProfile(masterId), isAdmin ? listLocations() : null]);
  if (!profile) notFound();

  // return
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <PageTitle>{isAdmin ? t("Master profile") : t("My master profile")}</PageTitle>
          {!isAdmin && (
            <p className="text-sm text-muted">{t("Clients see this page: your education, certificates and the pains you work with.")}</p>
          )}
        </div>
        <Link href={`/masters/${masterId}`} className="btn-outline">
          {isAdmin ? t("Public page") : t("View as a client")}
        </Link>
      </div>
      <MasterProfileFormComponent master={profile} locations={locations?.map((l) => ({ id: l.id, city: l.city }))} />
    </div>
  );
};

export default MasterProfileEditModule;
