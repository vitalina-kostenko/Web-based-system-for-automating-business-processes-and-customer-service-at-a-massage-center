import type { FC } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Award, BadgeCheck, CalendarPlus, GraduationCap, HeartHandshake, MapPin, MessageCircle, Quote, Sparkles, Star, Users } from "lucide-react";
import { listAvailableDays } from "@/features/book-appointment";
import { getMasterProfile } from "@/entities/master";
import { getMasterRatings, listMasterReviews } from "@/entities/review";
import { PAIN_FOCUS_LABELS, type PainFocus } from "@/shared/constants/wellness.constants";
import { formatPrice, formatYears } from "@/shared/utils/format.util";
import { FIRST_VISIT_STEPS, dayChip } from "@/modules/master-details/master-details.constants";
import { LOCALE_TAGS } from "@/shared/i18n";
import { getLocale, getLocalePath, getT } from "@/shared/i18n/get-t.server";
import { MasterPhotoComponent } from "@/shared/components/master-photo";
import { breadcrumbSchema } from "@/shared/services/seo/structured-data.util";
import { siteUrl } from "@/shared/services/seo/site-url.util";
import { Card, JsonLd } from "@/shared/ui";

// interface
interface IProps { id: string }

// module
const MasterDetailsModule: FC<Readonly<IProps>> = async (props) => {
  const { id } = props;
  const t = await getT();
  const locale = await getLocale();
  const to = await getLocalePath();
  const [master, ratings, reviewList] = await Promise.all([getMasterProfile(id), getMasterRatings(), listMasterReviews(id)]);
  if (!master || !master.active) notFound();
  const rating = ratings.get(id);
  const mainService = master.services[0];
  const days = mainService ? (await listAvailableDays({ masterId: id, serviceId: mainService.id })).filter((d) => d.free > 0).slice(0, 7) : [];
  const firstName = master.name.split(" ")[0];

  const stats = [
    { icon: BadgeCheck, value: master.experienceYears > 0 ? formatYears(master.experienceYears, t) : "-", label: t("of experience") },
    { icon: Star, value: rating ? rating.average.toFixed(1) : t("new"), label: rating ? t("{total} reviews", { total: rating.total }) : t("no reviews yet") },
    { icon: Users, value: String(master.services.length), label: t("treatments") },
    { icon: Award, value: String(master.certificates.length), label: t("certificates") },
  ];

  const timeline = [
    ...(master.diploma ? [{ year: master.diploma.year, title: master.diploma.title, note: master.diploma.institution, kind: "Diploma" }] : []),
    ...master.certificates.map((c) => ({ year: c.year, title: c.title, note: c.issuer, kind: "Certificate" })),
  ].sort((a, b) => b.year - a.year);

  // return
  return (
    <>
      <JsonLd
        data={breadcrumbSchema([
          { name: "Calma", url: `${siteUrl()}${to("/")}` },
          { name: t("Massage masters"), url: `${siteUrl()}${to("/masters")}` },
          { name: t(master.name), url: `${siteUrl()}${to(`/masters/${id}`)}` },
        ])}
      />
      <main id="content" className="mx-auto max-w-6xl space-y-8 px-4 py-10">
        <Link href={to("/masters")} className="text-sm text-brand">
          {t("← All masters")}</Link>
        <section className="grid gap-8 lg:grid-cols-[360px_1fr]">
          <div className="space-y-4">
            <MasterPhotoComponent master={master} alt={t(master.name)} width={720} height={900} sizes="(min-width: 1024px) 360px, 100vw" isMain className="aspect-[4/5] w-full rounded-3xl shadow-sm" />
            <Link href={`/dashboard/book?master=${id}`} className="btn-primary h-12 w-full justify-center">
              <CalendarPlus className="size-4" /> {t("Book this master")}</Link>
            {master.city && (
              <p className="flex items-start gap-2 rounded-2xl bg-soft p-3 text-sm">
                <MapPin className="mt-0.5 size-4 shrink-0 text-brand" /> {t(master.city)}, {t(master.address)}
              </p>
            )}
          </div>
          <div className="space-y-6">
            <div>
              <p className="text-sm font-medium text-brand">{t(master.specialty)}</p>
              <h1 className="font-display text-4xl font-semibold tracking-tight">{t(master.name)}</h1>
            </div>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {stats.map(({ icon: Icon, value, label }) => (
                <div key={label} className="rounded-2xl border border-border bg-surface p-4">
                  <Icon className="size-4 text-brand" />
                  <dt className="mt-2 text-xl font-semibold">{t(value)}</dt>
                  <dd className="text-xs text-muted">{t(label)}</dd>
                </div>
              ))}
            </dl>
            {master.bio && (
              <blockquote className="relative rounded-3xl bg-soft p-6">
                <Quote className="absolute right-5 top-5 size-8 text-brand/20" aria-hidden />
                <p className="text-sm font-medium text-brand">{t("A few words from the master")}</p>
                <p className="mt-2 leading-relaxed">{t(master.bio)}</p>
              </blockquote>
            )}
            {master.painFocus.length > 0 && (
              <div>
                <h2 className="mb-2 flex items-center gap-2 font-semibold">
                  <HeartHandshake className="size-5 text-brand" /> {t("What")}{" "}{t(firstName)} {t("helps with most often")}</h2>
                <div className="flex flex-wrap gap-2">
                  {master.painFocus.map((f) => (
                    <span key={f} className="rounded-full border border-brand/30 bg-brand/10 px-3.5 py-1.5 text-sm text-brand">
                      {t(PAIN_FOCUS_LABELS[f as PainFocus] ?? f)}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <section className="rounded-3xl border border-border bg-surface p-5">
              <h2 className="font-semibold">{t("Nearest available days")}{mainService ? ` · ${t(mainService.name)}` : ""}</h2>
              {days.length === 0 ? (
                <p className="mt-2 text-sm text-muted">{t("There are no free slots soon: look at other masters or check back later.")}</p>
              ) : (
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                  {days.map(({ date, free }) => {
                    const chip = dayChip(date, LOCALE_TAGS[locale]);

                    return (
                      <Link
                        key={date}
                        href={`/dashboard/book?master=${id}&service=${mainService!.id}&date=${date}`}
                        className="flex flex-col items-center rounded-2xl border border-border px-2 py-2.5 text-center transition hover:border-brand hover:bg-soft"
                      >
                        <span className="text-xs uppercase text-muted">{t(chip.weekday)}</span>
                        <span className="text-lg font-semibold leading-tight">{chip.day}</span>
                        <span className="text-xs text-muted">{t(chip.month)}</span>
                        <span className="mt-1 text-[11px] font-medium text-brand">{free} {t("free")}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <Card className="space-y-4">
            <h2 className="flex items-center gap-2 font-semibold">
              <Sparkles className="size-5 text-brand" /> {t("What your first visit will be like")}</h2>
            <ol className="space-y-4">
              {FIRST_VISIT_STEPS.map((step, index) => (
                <li key={step.title} className="flex gap-4">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white dark:text-bg">{index + 1}</span>
                  <span>
                    <span className="block font-medium">{t(step.title)}</span>
                    <span className="block text-sm text-muted">{t(step.text)}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Card>
          <Card className="space-y-3">
            <h2 className="flex items-center gap-2 font-semibold">
              <GraduationCap className="size-5 text-brand" /> {t("Education and qualifications")}</h2>
            {master.education && <p className="text-sm">{t(master.education)}</p>}
            {timeline.length === 0 && !master.education && <p className="text-sm text-muted">{t("The master has not added their education yet.")}</p>}
            <ul className="relative space-y-4 border-l border-border pl-5">
              {timeline.map((item, i) => (
                <li key={i} className="relative">
                  <span className="absolute -left-[26px] top-1.5 size-2.5 rounded-full bg-brand" />
                  <p className="text-xs text-muted">
                    {item.year} · {t(item.kind)}
                  </p>
                  <p className="text-sm font-medium">{t(item.title)}</p>
                  <p className="text-xs text-muted">{t(item.note)}</p>
                </li>
              ))}
            </ul>
          </Card>
        </section>

        <Card as="section" className="space-y-3">
          <h2 className="font-semibold">{t("The master's treatments")}</h2>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {master.services.map((s) => (
              <li key={s.id}>
                <Link href={`/dashboard/book?master=${id}&service=${s.id}`} className="flex items-center justify-between gap-3 rounded-2xl bg-soft px-4 py-3 text-sm transition hover:ring-2 hover:ring-brand/30">
                  <span className="font-medium">{t(s.name)}</span>
                  <span className="shrink-0 text-muted">
                    {s.durationMin} {t("min ·")}{" "}{formatPrice(s.price)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <section className="space-y-4">
          <h2 className="flex items-center gap-2 text-xl font-semibold">
            <MessageCircle className="size-5 text-brand" /> {t("Reviews about")}{" "}{t(firstName)}
          </h2>
          {reviewList.filter((r) => r.comment).length === 0 ? (
            <p className="text-sm text-muted">{t("There are no reviews with comments yet. You can leave one after a completed visit.")}</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {reviewList
                .filter((r) => r.comment)
                .map((r) => (
                  <Card as="figure" className="space-y-3" key={r.id}>
                    <div className="flex gap-0.5" aria-label={t("Rating {rating} out of 5", { rating: r.rating })}>
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star key={i} className={i < r.rating ? "size-4 fill-warn text-warn" : "size-4 text-border"} />
                      ))}
                    </div>
                    <blockquote className="text-sm leading-relaxed">{r.comment}</blockquote>
                    <figcaption className="text-xs text-muted">{r.createdAt.toLocaleDateString(LOCALE_TAGS[locale], { month: "long", year: "numeric" })}</figcaption>
                  </Card>
                ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
};

export default MasterDetailsModule;
