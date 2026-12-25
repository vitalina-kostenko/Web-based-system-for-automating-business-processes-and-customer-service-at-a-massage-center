import type { FC } from "react";
import Link from "next/link";
import { ArrowRight, MapPin, Star } from "lucide-react";
import { getLocalePath, getT } from "@/shared/i18n/get-t.server";
import { MasterPhotoComponent } from "@/shared/components/master-photo";
import { Card } from "@/shared/ui";

// interface
interface IProps {
  masters: {
    id: string;
    name: string;
    hasPhoto: boolean;
    specialty: string;
    rating?: number;
    reviews?: number;
    city?: string | null;
    experienceYears?: number;
  }[];
  total: number;
  cities: string[];
}

// component
const MastersSectionComponent: FC<Readonly<IProps>> = async (props) => {
  const { masters, total, cities, } = props;
  const t = await getT();
  const to = await getLocalePath();
  if (masters.length === 0) return null;

  // return
  return (
    <section id="masters" className="mx-auto max-w-6xl px-4 py-12">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="page-title mb-2">{t("Your master")}</h2>
          <p className="text-sm text-muted">
            {total} {t("masters in")}{" "}{cities.length} {t("cities:")}{" "}{cities.map((c) => t(c)).join(", ")}{t(". Each master's education, certificates and the pains they work with are open to see.")}</p>
        </div>
        <Link href={to("/masters")} className="btn-outline shrink-0">
          {t("All masters")}{" "}<ArrowRight className="size-4" />
        </Link>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {masters.map((master) => (
          <Card as={Link} className="flex items-center gap-4 transition hover:-translate-y-0.5 hover:shadow-md" key={master.id} href={to(`/masters/${master.id}`)}>
            <MasterPhotoComponent master={master} alt="" width={64} height={64} className="size-16 shrink-0 rounded-2xl" />
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold">{t(master.name)}</h3>
              <p className="text-sm text-muted">{t(master.specialty)}</p>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-muted">
                {master.city && (
                  <span className="flex items-center gap-1">
                    <MapPin className="size-3" /> {t(master.city)}
                  </span>
                )}
                {master.rating ? (
                  <span className="flex items-center gap-1 text-fg">
                    <Star className="size-3 fill-warn text-warn" />{" "}
                    {master.rating.toFixed(1)} · {master.reviews}
                  </span>
                ) : master.experienceYears ? (
                  <span>{master.experienceYears} {t("y. of experience")}</span>
                ) : null}
              </p>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
};

export default MastersSectionComponent;
