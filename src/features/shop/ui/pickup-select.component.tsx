"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MapPin } from "lucide-react";
import { setCityAction } from "@/features/select-city";
import { useT } from "@/shared/i18n";

import { Select, Card } from "@/shared/ui";

// interface
interface IProps {
  value: string;
  locations: { id: string; city: string; address: string }[];
}

// component
function PickupSelectComponent({ value, locations }: IProps) {
  const t = useT();
  const router = useRouter();
  const [current, setCurrent] = useState(value);
  const [pending, startTransition] = useTransition();
  const place = locations.find((l) => l.id === current);
  // return
  return (
    <Card as="section" className="flex flex-wrap items-center gap-3">
      <MapPin className="size-5 text-brand" />
      <div className="min-w-0 flex-1">
        <p className="text-base font-medium">{t("Де забрати замовлення")}</p>
        <p className="text-sm text-muted">{place ? `${t(place.city)}, ${t(place.address)}` : t("Оберіть центр")}</p>
      </div>
      <Select
        className="w-48"
        value={current}
        disabled={pending}
        aria-label={t("Центр для отримання замовлення")}
        onValueChange={(next) => {
          setCurrent(next);
          startTransition(async () => {
            await setCityAction({ locationId: next });
            router.refresh();
          });
        }}
      >
        {locations.map((l) => (
          <option key={l.id} value={l.id}>
            {t(l.city)}
          </option>
        ))}
      </Select>
    </Card>
  );
}

export default PickupSelectComponent;
