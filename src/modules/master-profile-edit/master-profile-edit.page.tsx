import Link from "next/link";
import { notFound } from "next/navigation";
import { getMasterByUserId, getMasterProfile } from "@/entities/master";
import { listLocations } from "@/entities/location";
import { MasterProfileForm } from "@/features/edit-master-profile";
import { requireAdmin, requireStaff } from "@/shared/services/auth/session.service";

// component
export async function OwnMasterProfilePage() {
  const user = await requireStaff();
  const master = await getMasterByUserId(user.id);
  if (!master) {
    // return
    return <p className="card text-sm text-muted">Акаунт ще не прив&apos;язаний до майстра. Зверніться до власника центру.</p>;
  }
  const profile = await getMasterProfile(master.id);
  if (!profile) notFound();
  // return
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="page-title">Мій профіль майстра</h1>
          <p className="text-sm text-muted">Цю сторінку бачать клієнти: освіта, сертифікати й те, з якими болями ви працюєте.</p>
        </div>
        <Link href={`/masters/${master.id}`} className="btn-outline">
          Подивитися як клієнт
        </Link>
      </div>
      <MasterProfileForm master={profile} />
    </div>
  );
}

export async function AdminMasterProfilePage({ id }: { id: string }) {
  await requireAdmin();
  const [profile, locations] = await Promise.all([getMasterProfile(id), listLocations()]);
  if (!profile) notFound();
  // return
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="page-title">Профіль майстра</h1>
        <Link href={`/masters/${id}`} className="btn-outline">
          Публічна сторінка
        </Link>
      </div>
      <MasterProfileForm master={profile} locations={locations.map((l) => ({ id: l.id, city: l.city }))} />
    </div>
  );
}
