"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatPrice } from "@/shared/utils/format.util";
import { cn } from "@/shared/utils/cn.util";
import { paymentOptions, type PaymentMethod, type ReliabilityTier } from "@/entities/appointment/client";
import { applyDiscount } from "@/entities/loyalty/client";
import { createAppointmentAction, getAvailableDaysAction, getSlotsAction, previewPromoAction } from "@/features/book-appointment/api/book-appointment.actions";
import { WaitlistButtonComponent } from "@/features/join-waitlist";
import { setCityAction } from "@/features/select-city";
import PromoInputComponent, { } from "@/features/book-appointment/ui/promo-input.component";
import BookingSummaryComponent, { } from "@/features/book-appointment/ui/booking-summary.component";
import OptionListComponent, { } from "@/features/book-appointment/ui/option-list.component";
import SlotGridComponent, { } from "@/features/book-appointment/ui/slot-grid.component";
import { useT, useLocale, LOCALE_TAGS } from "@/shared/i18n";

const METHOD_TITLES: Record<PaymentMethod, string> = {
  package: "Сеанс із пакета",
  wallet: "З гаманця",
  card: "Карткою онлайн",
  onsite: "На місці після візиту",
};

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
function BookingFormComponent({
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
}: IProps) {
  const t = useT();
  const locale = useLocale();
  const [city, setCity] = useState(initialCity ?? "");
  const router = useRouter();
  const today = new Date().toISOString().slice(0, 10);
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

  function applyPromo() {
    setPromoError("");
    startTransition(async () => {
      const result = await previewPromoAction({ code: promo, serviceId });
      if (result.ok) setPromoPrice(result.finalPrice);
      else {
        setPromoPrice(undefined);
        setPromoError(result.error ?? t("Помилка"));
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
      if (!result.ok) return setError(result.error ?? t("Помилка"));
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
              <span className="text-muted">{t("Місто:")}</span>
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
          <h2 className="font-semibold">{t("1. Послуга")}</h2>
          {fixedMaster && (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-soft px-3 py-2 text-sm">
              <span>{t("Масажі, які виконує {name}", { name: t(fixedMaster.name) })}</span>
              <Link href="/dashboard/book" className="font-medium text-brand">
                {t("Показати всіх майстрів")}
              </Link>
            </p>
          )}
          <OptionListComponent
            value={serviceId}
            onChange={(id) => {
              setServiceId(id);
              setPromoPrice(undefined);
              setMasterId(initialMasterId && (masters[id] ?? []).some((m) => m.id === initialMasterId) ? initialMasterId : "");
              setSlots([]);
              setSlot("");
            }}
            options={visibleServices.map((s) => ({
              id: s.id,
              title: t(s.name),
              hint: t("{durationMin} хв · {v2} · {v3}", { durationMin: s.durationMin, v2: formatPrice(s.price), v3: s.rating ? `★ ${s.rating.toFixed(1)}` : t("☆ ще без оцінок") }),
            }))}
          />
        </Card>
        {serviceId && (
          <Card as="section" className="space-y-3">
            <h2 className="font-semibold">{t("2. Майстер")}</h2>
            <OptionListComponent
              value={masterId}
              onChange={(id) => {
                setMasterId(id);
                setSlot("");
                setSlots([]);
              }}
              options={cityMasters.map((m) => ({ id: m.id, title: m.name, hint: t("{specialty} · {v2}", { specialty: t(m.specialty), v2: m.rating ? `★ ${m.rating}` : t("☆ ще без оцінок") }) }))}
            />
          </Card>
        )}
        {masterId && (
          <Card as="section" className="space-y-3">
            <h2 className="font-semibold">{t("3. Дата і час")}</h2>
            {daysKey === `${serviceId}|${masterId}` ? (
              days.some((d) => d.free > 0) ? (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {days.map((d) => {
                    const day = new Date(`${d.date}T12:00:00`);
                    return (
                      <button
                        key={d.date}
                        type="button"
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
                        <span className="block text-xs">{d.free ? t("{free} віл.", { free: d.free }) : t("зайнято")}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted">{t("На найближчі 3 тижні вільних днів немає. Оберіть іншого майстра або залиште заявку в листі очікування.")}</p>
              )
            ) : (
              <p className="text-sm text-muted">{t("Шукаємо вільні дні…")}</p>
            )}
            <SlotGridComponent slots={slots} value={slot} onChange={setSlot} />
            {loadedKey === `${serviceId}|${masterId}|${date}` && slots.length === 0 && (
              <WaitlistButtonComponent serviceId={serviceId} masterId={masterId} date={date} />
            )}
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={300}
              placeholder={t("Побажання (необов'язково)")}
              className="input h-24 py-2"
            />
          </Card>
        )}
      </div>
      <BookingSummaryComponent service={service} masterName={master?.name} slot={slot} discountPercent={discountPercent} finalPrice={service ? (effectiveMethod === "package" ? 0 : price) : undefined}>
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
            <legend className="mb-1 text-sm font-medium">{t("Оплата")}</legend>
            {freeFirst && <p className="rounded-xl bg-brand/10 p-2 text-sm text-brand">{t("Перша консультація безкоштовна")}</p>}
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
              {t("Скасувати можна будь-коли, оплата повернеться на гаманець. Скасування менш ніж за 24 год знижує рейтинг. Якщо не прийти й не попередити, вартість візиту списується повністю.")}</p>
          </fieldset>
        )}
        {error && <p className="text-sm text-danger">{t(error)}</p>}
        <button className="btn-primary w-full" disabled={!slot || pending} onClick={submit}>
          {effectiveMethod === "card" && price > 0 ? t("Записатись і оплатити") : t("Записатись")}
        </button>
      </BookingSummaryComponent>
    </div>
  );
}

export default BookingFormComponent;
