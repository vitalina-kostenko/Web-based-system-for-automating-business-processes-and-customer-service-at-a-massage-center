"use client";

import { useEffect, useRef, useState, useTransition, type FC } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatPrice } from "@/shared/utils/format.util";
import { cn } from "@/shared/utils/cn.util";
import { paymentOptions, type PaymentMethod, type ReliabilityTier } from "@/entities/appointment/client";
import { applyDiscount } from "@/entities/loyalty/client";
import { createAppointmentAction, getAvailableDaysAction, getSlotsAction, previewPromoAction } from "@/features/book-appointment/api/book-appointment.actions";
import { WaitlistButtonComponent } from "@/modules/book/elements/waitlist-button";
import { setCityAction } from "@/features/select-city";
import PromoInputComponent, { } from "@/modules/book/elements/promo-input/promo-input.component";
import BookingSummaryComponent, { } from "@/modules/book/elements/booking-summary/booking-summary.component";
import { BookingBarComponent } from "@/modules/book/elements/booking-bar";
import { ChosenOptionComponent } from "@/modules/book/elements/chosen-option";
import OptionListComponent, { } from "@/modules/book/elements/option-list/option-list.component";
import SlotGridComponent, { } from "@/modules/book/elements/slot-grid/slot-grid.component";
import { todayIso } from "@/shared/utils/calendar-grid.util";
import { useT, useLocale, LOCALE_TAGS } from "@/shared/i18n";
import { METHOD_TITLES, STEP_ACTIONS } from "@/modules/book/elements/booking-form/booking-form.constants";
import { Select, Card } from "@/shared/ui";

// interface
interface IProps {
  discountPercent?: number;
  initialServiceId?: string;
  initialDate?: string;
  walletBalance?: number;
  packageCredits?: Record<string, number>;
  tier?: ReliabilityTier;
  freeFirstServiceIds?: string[];
  services: { id: string; name: string; durationMin: number; price: number; rating?: number }[];
  masters: Record<string, { id: string; name: string; specialty: string; rating?: string; locationId?: string | null; painFocus?: string[] }[]>;
  cities?: { id: string; city: string }[];
  initialCity?: string | null;
  initialMasterId?: string;
}

// component
const BookingFormComponent: FC<Readonly<IProps>> = (props) => {
  const {
    services,
    masters,
    discountPercent = 0,
    initialServiceId,
    initialDate,
    walletBalance = 0,
    packageCredits = {},
    tier = "regular",
    freeFirstServiceIds = [],
    cities = [],
    initialCity = null,
    initialMasterId,
  } = props;

  const t = useT();
  const locale = useLocale();
  const [city, setCity] = useState(initialCity ?? "");
  const router = useRouter();
  const today = todayIso();
  const [serviceId, setServiceId] = useState(initialServiceId ?? "");

  const [masterId, setMasterId] = useState(
    initialMasterId && initialServiceId && (masters[initialServiceId] ?? []).some((m) => m.id === initialMasterId) ? initialMasterId : "",
  );

  const [date, setDate] = useState(initialDate ?? today);
  const [slots, setSlots] = useState<string[]>([]);
  const [slot, setSlot] = useState("");
  const [loadedKey, setLoadedKey] = useState("");
  const [days, setDays] = useState<{ date: string; free: number }[]>([]);
  const [daysKey, setDaysKey] = useState("");
  const [notes, setNotes] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("onsite");
  const [promo, setPromo] = useState("");
  const [promoPrice, setPromoPrice] = useState<number>();
  const [promoError, setPromoError] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<"service" | "master" | null>(null);
  const masterStep = useRef<HTMLElement>(null);
  const timeStep = useRef<HTMLElement>(null);
  const summaryStep = useRef<HTMLElement>(null);
  const dayList = useRef<HTMLDivElement>(null);
  const service = services.find((s) => s.id === serviceId);
  const cityMasters = (masters[serviceId] ?? []).filter((m) => !city || !cities.length || m.locationId === city);
  const master = cityMasters.find((m) => m.id === masterId);
  const fixedMaster = initialMasterId ? Object.values(masters).flat().find((m) => m.id === initialMasterId) : undefined;
  const visibleServices = initialMasterId ? services.filter((s) => (masters[s.id] ?? []).some((m) => m.id === initialMasterId)) : services;
  const freeFirst = freeFirstServiceIds.includes(serviceId);
  const price = service ? (freeFirst ? 0 : (promoPrice ?? applyDiscount(service.price, discountPercent))) : 0;
  const options = paymentOptions({ price, walletBalance, packageCredits: packageCredits[serviceId] ?? 0, tier });
  const chosen = options.find((o) => o.method === method);
  const effectiveMethod = chosen?.available ? method : options.find((o) => o.available)?.method ?? "onsite";

  const showServices = !service || editing === "service";
  const showMasters = !master || editing === "master";

  const describeService = (item: IProps["services"][number]) =>
    t("{durationMin} min · {v2} · {v3}", { durationMin: item.durationMin, v2: formatPrice(item.price), v3: item.rating ? `★ ${item.rating.toFixed(1)}` : t("☆ no ratings yet") });

  const describeMaster = (item: (typeof cityMasters)[number]) => t("{specialty} · {v2}", { specialty: t(item.specialty), v2: item.rating ? `★ ${item.rating}` : t("☆ no ratings yet") });
  const nextStep = !master ? "master" : !slot ? "time" : "summary";

  function goTo(name: "master" | "time" | "summary") {
    const step = { master: masterStep, time: timeStep, summary: summaryStep }[name];
    requestAnimationFrame(() => requestAnimationFrame(() => step.current?.scrollIntoView({ block: "start" })));
  }

  useEffect(() => {
    if (!serviceId || !masterId) return;
    let active = true;

    getAvailableDaysAction({ serviceId, masterId }).then((result) => {
      if (!active) return;
      setDays(result);
      setDaysKey(`${serviceId}|${masterId}`);
      const current = result.find((d) => d.date === date);

      if (!current?.free) {
        const first = result.find((d) => d.free > 0);
        if (first) setDate(first.date);
      }
    });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceId, masterId]);

  useEffect(() => {
    if (!serviceId || !masterId) return;
    let active = true;

    getSlotsAction({ serviceId, masterId, date }).then((result) => {
      if (!active) return;
      setSlots(result);
      setLoadedKey(`${serviceId}|${masterId}|${date}`);
    });

    return () => {
      active = false;
    };
  }, [serviceId, masterId, date]);

  useEffect(() => {
    const list = dayList.current;
    const chosenDay = list?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (list && chosenDay) list.scrollLeft = chosenDay.offsetLeft - (list.clientWidth - chosenDay.offsetWidth) / 2;
  }, [daysKey, date]);

  function applyPromo() {
    setPromoError("");

    startTransition(async () => {
      const result = await previewPromoAction({ code: promo, serviceId });

      if (result.ok) setPromoPrice(result.finalPrice);
      else {
        setPromoPrice(undefined);
        setPromoError(result.error ?? t("Error"));
      }
    });
  }

  function submit() {
    setError("");

    startTransition(async () => {
      const result = await createAppointmentAction({ serviceId, masterId, date, startsAt: slot,
        notes,
        promoCode: promoPrice === undefined ? undefined : promo,
        paymentMethod: effectiveMethod,
      });

      if (!result.ok) return setError(result.error ?? t("Error"));
      router.push(result.redirect ?? "/dashboard/appointments");
      router.refresh();
    });
  }

  // return
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
      <div className="min-w-0 space-y-6">
        <Card as="section" className="space-y-3">
          {cities.length > 1 && (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted">{t("City:")}</span>
              <Select
                className="w-48"
                value={city}
                onValueChange={(next) => {
                  setCity(next);
                  setMasterId("");
                  setSlot("");
                  setSlots([]);
                  void setCityAction({ locationId: next });
                }}
              >
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {t(c.city)}
                  </option>
                ))}
              </Select>
            </div>
          )}
          <h2 className="font-semibold">{t("1. Service")}</h2>
          {fixedMaster && (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-soft px-3 py-2 text-sm">
              <span>{t("Treatments performed by {name}", { name: t(fixedMaster.name) })}</span>
              <Link href="/dashboard/book" className="font-medium text-brand">
                {t("Show all masters")}
              </Link>
            </p>
          )}
          {service && !showServices ? (
            <ChosenOptionComponent title={service.name} hint={describeService(service)} onEdit={() => setEditing("service")} />
          ) : (
          <OptionListComponent
            value={serviceId}
            onChange={(id) => {
              setServiceId(id);
              setPromoPrice(undefined);
              setMasterId(initialMasterId && (masters[id] ?? []).some((m) => m.id === initialMasterId) ? initialMasterId : "");
              setSlots([]);
              setSlot("");
              setEditing(null);
              goTo("master");
            }}
            options={visibleServices.map((s) => ({
              id: s.id,
              title: t(s.name),
              hint: describeService(s),
            }))}
          />
          )}
        </Card>
        {serviceId && (
          <Card as="section" ref={masterStep} className="scroll-mt-20 space-y-3">
            <h2 className="font-semibold">{t("2. Master")}</h2>
            {master && !showMasters ? (
              <ChosenOptionComponent title={master.name} hint={describeMaster(master)} onEdit={() => setEditing("master")} />
            ) : (
            <OptionListComponent
              value={masterId}
              onChange={(id) => {
                setMasterId(id);
                setSlot("");
                setSlots([]);
                setEditing(null);
                goTo("time");
              }}
              options={cityMasters.map((m) => ({ id: m.id, title: m.name, hint: describeMaster(m) }))}
            />
            )}
          </Card>
        )}
        {masterId && (
          <Card as="section" ref={timeStep} className="scroll-mt-20 space-y-3">
            <h2 className="font-semibold">{t("3. Date and time")}</h2>
            {daysKey === `${serviceId}|${masterId}` ? (
              days.some((d) => d.free > 0) ? (
                <div ref={dayList} className="relative flex gap-2 overflow-x-auto pb-1">
                  {days.map((d) => {
                    const day = new Date(`${d.date}T12:00:00`);

                    return (
                      <button
                        key={d.date}
                        type="button"
                        aria-pressed={date === d.date}
                        disabled={d.free === 0}
                        onClick={() => {
                          setDate(d.date);
                          setSlot("");
                          setSlots([]);
                        }}
                        className={cn(
                          "min-w-20 shrink-0 rounded-xl border px-2 py-2 text-center text-sm transition",
                          date === d.date ? "border-brand bg-brand text-white dark:text-bg" : "border-border hover:bg-soft",
                          d.free === 0 && "cursor-not-allowed opacity-40 hover:bg-transparent",
                        )}
                      >
                        <span className="block text-xs capitalize">{day.toLocaleDateString(LOCALE_TAGS[locale], { weekday: "short" })}</span>
                        <span className="block font-medium">{day.toLocaleDateString(LOCALE_TAGS[locale], { day: "numeric", month: "short" })}</span>
                        <span className="block text-xs">{d.free ? t("{free} free", { free: d.free }) : t("booked")}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted">{t("There are no free days in the next 3 weeks. Choose another master or join the waiting list.")}</p>
              )
            ) : (
              <p className="text-sm text-muted">{t("Looking for free days…")}</p>
            )}
            <SlotGridComponent slots={slots} value={slot} onChange={setSlot} />
            {loadedKey === `${serviceId}|${masterId}|${date}` && slots.length === 0 && (
              <WaitlistButtonComponent serviceId={serviceId} masterId={masterId} date={date} />
            )}
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={300}
              placeholder={t("Wishes (optional)")}
              className="input h-24 py-2"
            />
          </Card>
        )}
      </div>
      <BookingSummaryComponent rootRef={summaryStep} service={service} masterName={master?.name} slot={slot} discountPercent={discountPercent} finalPrice={service ? (effectiveMethod === "package" ? 0 : price) : undefined}>
        {serviceId && (
          <PromoInputComponent
            code={promo}
            onCode={(value) => {
              setPromo(value);
              setPromoPrice(undefined);
            }}
            onApply={applyPromo}
            applied={promoPrice !== undefined}
            error={promoError}
            disabled={pending}
          />
        )}
        {serviceId && (
          <fieldset className="space-y-2">
            <legend className="mb-1 text-sm font-medium">{t("Payment")}</legend>
            {freeFirst && <p className="rounded-xl bg-brand/10 p-2 text-sm text-brand">{t("The first consultation is free")}</p>}
            {options
              .filter((o) => !(price === 0 && o.method === "card"))
              .map((option) => (
                <label
                  key={option.method}
                  className={cn(
                    "flex cursor-pointer items-start gap-2 rounded-xl border p-2.5 text-sm",
                    effectiveMethod === option.method ? "border-brand bg-brand/10" : "border-border",
                    !option.available && "cursor-not-allowed opacity-50",
                  )}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    className="mt-0.5"
                    disabled={!option.available}
                    checked={effectiveMethod === option.method}
                    onChange={() => setMethod(option.method)}
                  />
                  <span>
                    <span className="block font-medium">{t(METHOD_TITLES[option.method])}</span>
                    {option.reason && <span className="block text-xs text-muted">{t(option.reason)}</span>}
                  </span>
                </label>
              ))}
            <p className="text-xs text-muted">
              {t("You can cancel at any time and the payment goes back to your wallet. Cancelling less than 24 hours ahead lowers your rating. If you do not show up and do not warn us, the full price of the visit is charged.")}</p>
          </fieldset>
        )}
        {error && <p className="text-sm text-danger">{t(error)}</p>}
        <button className="btn-primary w-full" disabled={!slot || pending} onClick={submit}>
          {effectiveMethod === "card" && price > 0 ? t("Book and pay") : t("Book now")}
        </button>
      </BookingSummaryComponent>
      {service && <BookingBarComponent price={effectiveMethod === "package" ? 0 : price} title={service.name} action={STEP_ACTIONS[nextStep]} summary={summaryStep} onAction={() => goTo(nextStep)} />}
    </div>
  );
};

export default BookingFormComponent;
