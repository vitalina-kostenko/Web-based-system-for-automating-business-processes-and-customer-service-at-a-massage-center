import Link from "next/link";
import { listLocations } from "@/entities/location";
import { listMastersWithSchedule } from "@/entities/master";
import { ScheduleForm } from "@/features/manage-schedule";
import { requireAdmin } from "@/shared/services/auth/session.service";
import { getT } from "@/shared/i18n/get-t.server";

// component
export async function AdminMastersPage({ city }: { city?: string } = {}) {
  const t = await getT();
  await requireAdmin();
  const [all, locations] = await Promise.all([listMastersWithSchedule(), listLocations()]);
  const location = locations.find((l) => l.id === city) ?? locations[0];
  const masters = location ? all.filter((m) => m.locationId === location.id || (!m.locationId && location === locations[0])) : all;
  // return
  return (
    <div className="space-y-6">
      <h1 className="page-title">{t("Майстри та графік роботи")}</h1>
      {locations.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {locations.map((l) => (
            <Link key={l.id} href={`/dashboard/admin/masters?city=${l.id}`} className={l.id === location?.id ? "chip-link chip-active" : "chip-link"}>
              {t(l.city)} · {all.filter((m) => m.locationId === l.id).length}
            </Link>
          ))}
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {masters.map((master) => (
          <section key={master.id} className="card space-y-4">
            <div>
              <h2 className="font-semibold">{t(master.name)}</h2>
              <p className="text-sm text-muted">{t(master.specialty)}</p>
              <Link href={`/dashboard/admin/masters/${master.id}`} className="text-sm text-brand">
                {t("Профіль, фото, сертифікати →")}</Link>
            </div>
            <ScheduleForm masterId={master.id} schedule={master.schedule} />
          </section>
        ))}
      </div>
    </div>
  );
}
