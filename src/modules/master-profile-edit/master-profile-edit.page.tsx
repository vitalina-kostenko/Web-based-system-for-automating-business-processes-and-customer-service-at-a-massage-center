import Link from "next/link";
import { notFound } from "next/navigation";
import { getMasterByUserId, getMasterProfile } from "@/entities/master";
import { listLocations } from "@/entities/location";
import { MasterProfileForm } from "@/features/edit-master-profile";
import { requireAdmin, requireStaff } from "@/shared/services/auth/session.service";
import { getT } from "@/shared/i18n/get-t.server";

// component
export async function OwnMasterProfilePage() {
  const t = await getT();
  const user = await requireStaff();
  const master = await getMasterByUserId(user.id);
  if (!master) {
    // return
    return <p className="card text-sm text-muted">{t("Акаунт ще не прив'язаний до майстра. Зверніться до власника центру.")}</p>;
  }
  const profile = await getMasterProfile(master.id);
  if (!profile) notFound();
  // return
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">{t("Мій профіль майстра")}</h1>
          <p className="text-sm text-muted">{t("Цю сторінку бачать клієнти: освіта, сертифікати й те, з якими болями ви працюєте.")}</p>
        </div>
        <Link href={`/masters/${master.id}`} className="btn-outline">
          {t("Подивитися як клієнт")}</Link>
      </div>
      <MasterProfileForm master={profile} />
    </div>
  );
}

export async function AdminMasterProfilePage({ id }: { id: string }) {
  const t = await getT();
  await requireAdmin();
  const [profile, locations] = await Promise.all([getMasterProfile(id), listLocations()]);
  if (!profile) notFound();
  // return
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="page-title">{t("Профіль майстра")}</h1>
        <Link href={`/masters/${id}`} className="btn-outline">
          {t("Публічна сторінка")}</Link>
      </div>
      <MasterProfileForm master={profile} locations={locations.map((l) => ({ id: l.id, city: l.city }))} />
    </div>
  );
}
