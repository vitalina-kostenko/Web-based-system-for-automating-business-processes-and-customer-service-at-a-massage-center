import type { FC } from "react";
import Link from "next/link";
import { MapPin, Star } from "lucide-react";
import { listMasterDirectory } from "@/entities/master";
import { listLocations } from "@/entities/location";
import { getMasterRatings } from "@/entities/review";
import { PAIN_FOCUS_LABELS, PAIN_FOCUS_OPTIONS, type PainFocus } from "@/shared/constants/wellness.constants";
import { cn } from "@/shared/utils/cn.util";
import { getLocalePath, getT } from "@/shared/i18n/get-t.server";
import { formatYears } from "@/shared/utils/format.util";
import { EmptyStateComponent } from "@/shared/components/empty-state";
import { MasterPhotoComponent } from "@/shared/components/master-photo";
import { Card, PageTitle } from "@/shared/ui";
import { PAGE } from "@/modules/masters-directory/masters-directory.constants";

// interface
interface IProps { city?: string; focus?: string; page?: string; embedded?: boolean }

// module
const MastersDirectoryModule: FC<Readonly<IProps>> = async (props) => {
  const { city, focus, page, embedded } = props;
  const t = await getT();
  const to = await getLocalePath();
  const base = embedded ? "/dashboard/masters" : to("/masters");
  const locations = await listLocations();
  const location = locations.find((l) => l.id === city);
  const focusKey = PAIN_FOCUS_OPTIONS.includes(focus as PainFocus) ? (focus as PainFocus) : undefined;
  const [all, ratings] = await Promise.all([listMasterDirectory({ locationId: location?.id, focus: focusKey }), getMasterRatings()]);
  const sorted = [...all].sort((a, b) => (ratings.get(b.id)?.average ?? 0) - (ratings.get(a.id)?.average ?? 0) || b.experienceYears - a.experienceYears);
  const pageNo = Math.max(1, Number(page) || 1);
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE));
  const visible = sorted.slice((pageNo - 1) * PAGE, pageNo * PAGE);

  const link = (next: Partial<{ city: string; focus: string; page: number }>) => {
    const params = new URLSearchParams();
    const c = "city" in next ? next.city : location?.id;
    const f = "focus" in next ? next.focus : focusKey;
    if (c) params.set("city", c);
    if (f) params.set("focus", f);
    if (next.page && next.page > 1) params.set("page", String(next.page));
    const q = params.toString();

    return q ? `${base}?${q}` : base;
  };

  const Root = embedded ? "div" : "main";

  // return
  return (
    <>
      <Root id={embedded ? undefined : "content"} className={embedded ? "w-full space-y-6" : "mx-auto max-w-6xl space-y-6 px-4 py-10"}>
        <div className="space-y-2">
          <PageTitle>{embedded ? t("All masters") : t("Our masters")}</PageTitle>
          <p className="text-muted">
            {all.length} {t("masters in")}{" "}{location ? location.city : t("{length} cities", { length: locations.length })}{t(". Choose your pain and we will show those who work with it.")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={link({ city: undefined, page: 1 })} className={cn("chip-link", !location && "chip-active")}>
            {t("All cities")}</Link>
          {locations.map((l) => (
            <Link key={l.id} href={link({ city: l.id, page: 1 })} className={cn("chip-link", location?.id === l.id && "chip-active")}>
              {t(l.city)}
            </Link>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={link({ focus: undefined, page: 1 })} className={cn("chip-link text-xs", !focusKey && "chip-active")}>
            {t("Any request")}</Link>
          {PAIN_FOCUS_OPTIONS.map((f) => (
            <Link key={f} href={link({ focus: f, page: 1 })} className={cn("chip-link text-xs", focusKey === f && "chip-active")}>
              {t(PAIN_FOCUS_LABELS[f])}
            </Link>
          ))}
        </div>
        {visible.length === 0 ? (
          <EmptyStateComponent align="center">{t("No masters match these filters. Try another city.")}</EmptyStateComponent>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visible.map((m) => {
              const rating = ratings.get(m.id);

              return (
                <li key={m.id}>
                  <Card as={Link} className="flex h-full gap-4 transition hover:-translate-y-0.5 hover:shadow-md" href={to(`/masters/${m.id}`)}>
                    <MasterPhotoComponent master={m} alt="" width={80} height={80} className="size-20 shrink-0 rounded-2xl" />
                    <span className="min-w-0 space-y-1">
                      <span className="block font-semibold">{t(m.name)}</span>
                      <span className="block text-sm text-muted">{t(m.specialty)}</span>
                      <span className="flex flex-wrap items-center gap-x-3 text-xs text-muted">
                        {m.city && (
                          <span className="flex items-center gap-1">
                            <MapPin className="size-3" /> {t(m.city)}
                          </span>
                        )}
                        {m.experienceYears > 0 && <span>{formatYears(m.experienceYears, t)} {t("of experience")}</span>}
                        {rating && (
                          <span className="flex items-center gap-1 text-fg">
                            <Star className="size-3 fill-warn text-warn" /> {rating.average.toFixed(1)}
                          </span>
                        )}
                      </span>
                      <span className="flex flex-wrap gap-1 pt-1">
                        {m.painFocus.slice(0, 3).map((f) => (
                          <span key={f} className="rounded-full bg-soft px-2 py-0.5 text-[11px]">
                            {t(PAIN_FOCUS_LABELS[f as PainFocus] ?? f)}
                          </span>
                        ))}
                      </span>
                    </span>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
        {pages > 1 && (
          <nav className="flex justify-center gap-1" aria-label={t("Pages")}>
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <Link key={n} href={link({ page: n })} aria-current={n === pageNo ? "page" : undefined} className={cn("chip-link min-w-9 justify-center", n === pageNo && "chip-active")}>
                {n}
              </Link>
            ))}
          </nav>
        )}
      </Root>
    </>
  );
};

export default MastersDirectoryModule;
