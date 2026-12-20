import Link from "next/link";
import { notFound } from "next/navigation";
import { listLocations } from "@/entities/location";
import { getMasterByUserId, getMasterProfile } from "@/entities/master";
import { MasterProfileFormComponent } from "@/features/edit-master-profile";
import { requireAdmin, requireStaff } from "@/shared/services/auth/session.service";
import { getT } from "@/shared/i18n/get-t.server";
import { EmptyStateComponent } from "@/shared/components";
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

// component
async function MasterProfileEditPageComponent(props: MasterProfileEditPageProps) {
  const t = await getT();
  const isAdmin = props.variant === "admin";
  const masterId = await resolveMasterId(props);
  if (!masterId) {
    // return
    return <EmptyStateComponent>{t("Акаунт ще не прив'язаний до майстра. Зверніться до власника центру.")}</EmptyStateComponent>;
  }
  const [profile, locations] = await Promise.all([getMasterProfile(masterId), isAdmin ? listLocations() : null]);
  if (!profile) notFound();
  // return
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <PageTitle>{isAdmin ? t("Профіль майстра") : t("Мій профіль майстра")}</PageTitle>
          {!isAdmin && (
            <p className="text-sm text-muted">{t("Цю сторінку бачать клієнти: освіта, сертифікати й те, з якими болями ви працюєте.")}</p>
          )}
        </div>
        <Link href={`/masters/${masterId}`} className="btn-outline">
          {isAdmin ? t("Публічна сторінка") : t("Подивитися як клієнт")}
        </Link>
      </div>
      <MasterProfileFormComponent master={profile} locations={locations?.map((l) => ({ id: l.id, city: l.city }))} />
    </div>
  );
}

export default MasterProfileEditPageComponent;
