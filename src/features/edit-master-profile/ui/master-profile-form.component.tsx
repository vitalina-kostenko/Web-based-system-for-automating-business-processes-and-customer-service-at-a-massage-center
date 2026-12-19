"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Camera, Plus, Trash2 } from "lucide-react";
import { painFocusLabels, painFocusOptions, type PainFocus } from "@/shared/config/wellness.config";
import { cn } from "@/shared/lib/cn.util";
import { removeMasterPhotoAction, saveMasterProfileAction, uploadMasterPhotoAction } from "../api/master-profile.actions";

// interface
type Certificate = { title: string; issuer: string; year: number };
type MasterProfileFormProps = {
  master: {
    id: string;
    name: string;
    specialty: string;
    bio: string;
    education: string;
    experienceYears: number;
    painFocus: string[];
    diploma: { title: string; institution: string; year: number } | null;
    certificates: Certificate[];
    hasPhoto: boolean;
    locationId: string | null;
  };
  locations?: { id: string; city: string }[];
};

const thisYear = new Date().getFullYear();

/** Зменшує фото в браузері до 512 px JPEG, щоб влізти в ліміт 300 КБ. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 512 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob!), "image/jpeg", 0.85));
}

// component
export function MasterProfileForm({ master, locations }: MasterProfileFormProps) {
  const router = useRouter();
  const [specialty, setSpecialty] = useState(master.specialty);
  const [bio, setBio] = useState(master.bio);
  const [education, setEducation] = useState(master.education);
  const [experience, setExperience] = useState(master.experienceYears);
  const [focus, setFocus] = useState<PainFocus[]>(master.painFocus as PainFocus[]);
  const [diploma, setDiploma] = useState(master.diploma ?? { title: "", institution: "", year: thisYear });
  const [hasDiploma, setHasDiploma] = useState(Boolean(master.diploma));
  const [certificates, setCertificates] = useState<Certificate[]>(master.certificates);
  const [locationId, setLocationId] = useState(master.locationId ?? "");
  const [photoKey, setPhotoKey] = useState(0);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const [pending, startTransition] = useTransition();

  function save() {
    setMessage(undefined);
    startTransition(async () => {
      const result = await saveMasterProfileAction({
        masterId: master.id,
        specialty,
        bio,
        education,
        experienceYears: experience,
        painFocus: focus,
        diploma: hasDiploma ? diploma : null,
        certificates: certificates.filter((c) => c.title.trim()),
        ...(locations ? { locationId: locationId || null } : {}),
      });
      setMessage(result.ok ? { ok: true, text: "Профіль збережено" } : { ok: false, text: result.error });
      if (result.ok) router.refresh();
    });
  }

  function uploadPhoto(file: File | undefined) {
    if (!file) return;
    startTransition(async () => {
      const blob = await shrink(file);
      const form = new FormData();
      form.set("masterId", master.id);
      form.set("photo", new File([blob], "photo.jpg", { type: "image/jpeg" }));
      const result = await uploadMasterPhotoAction(form);
      setMessage(result.ok ? { ok: true, text: "Фото оновлено" } : { ok: false, text: result.error });
      setPhotoKey((k) => k + 1);
      router.refresh();
    });
  }

  // return
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[280px_1fr]">
      <section className="card space-y-3 text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/masters/${master.id}/photo?v=${photoKey}`} alt={master.name} className="mx-auto size-40 rounded-2xl object-cover" />
        <p className="font-semibold">{master.name}</p>
        <label className="btn-outline w-full cursor-pointer">
          <Camera className="size-4" /> Завантажити фото
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => uploadPhoto(e.target.files?.[0])} />
        </label>
        {master.hasPhoto && (
          <button
            type="button"
            className="btn-ghost w-full text-sm"
            onClick={() =>
              startTransition(async () => {
                await removeMasterPhotoAction({ masterId: master.id });
                setPhotoKey((k) => k + 1);
                router.refresh();
              })
            }
          >
            Прибрати фото
          </button>
        )}
        <p className="text-xs text-muted">Справжнє фото майстра підвищує довіру. JPEG, PNG або WebP, зменшимо автоматично.</p>
      </section>

      <section className="card space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm">
            <span className="font-medium">Спеціалізація</span>
            <input className="input" value={specialty} onChange={(e) => setSpecialty(e.target.value)} maxLength={120} />
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="font-medium">Досвід, років</span>
            <input type="number" min={0} max={60} className="input" value={experience} onChange={(e) => setExperience(Number(e.target.value))} />
          </label>
          {locations && (
            <label className="space-y-1.5 text-sm sm:col-span-2">
              <span className="font-medium">Місто (філія)</span>
              <select className="input" value={locationId} onChange={(e) => setLocationId(e.target.value)}>
                <option value="">Не вказано</option>
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.city}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Про себе</span>
          <textarea className="input h-28 py-2" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={1200} placeholder="Як працюєте, з ким найчастіше, що важливо клієнтам знати" />
        </label>

        <div className="space-y-2">
          <p className="text-sm font-medium">З якими болями й станами працюєте (до 6)</p>
          <div className="flex flex-wrap gap-2">
            {painFocusOptions.map((option) => {
              const active = focus.includes(option);
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setFocus((f) => (active ? f.filter((x) => x !== option) : f.length < 6 ? [...f, option] : f))}
                  className={cn("rounded-full border px-3 py-1 text-sm", active ? "border-brand bg-brand/10 text-brand" : "border-border hover:bg-soft")}
                >
                  {painFocusLabels[option]}
                </button>
              );
            })}
          </div>
        </div>

        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">Освіта</span>
          <input className="input" value={education} onChange={(e) => setEducation(e.target.value)} maxLength={300} placeholder="Заклад, спеціальність" />
        </label>

        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={hasDiploma} onChange={(e) => setHasDiploma(e.target.checked)} /> Диплом
          </label>
          {hasDiploma && (
            <div className="grid gap-2 sm:grid-cols-[1fr_1fr_100px]">
              <input className="input" placeholder="Кваліфікація" value={diploma.title} onChange={(e) => setDiploma({ ...diploma, title: e.target.value })} />
              <input className="input" placeholder="Заклад" value={diploma.institution} onChange={(e) => setDiploma({ ...diploma, institution: e.target.value })} />
              <input type="number" className="input" value={diploma.year} onChange={(e) => setDiploma({ ...diploma, year: Number(e.target.value) })} />
            </div>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">Сертифікати (до 12)</p>
          {certificates.map((certificate, index) => (
            <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_100px_auto]">
              <input className="input" placeholder="Курс / сертифікат" value={certificate.title} onChange={(e) => setCertificates((list) => list.map((c, i) => (i === index ? { ...c, title: e.target.value } : c)))} />
              <input className="input" placeholder="Хто видав" value={certificate.issuer} onChange={(e) => setCertificates((list) => list.map((c, i) => (i === index ? { ...c, issuer: e.target.value } : c)))} />
              <input type="number" className="input" value={certificate.year} onChange={(e) => setCertificates((list) => list.map((c, i) => (i === index ? { ...c, year: Number(e.target.value) } : c)))} />
              <button type="button" className="btn-ghost px-2" aria-label="Прибрати" onClick={() => setCertificates((list) => list.filter((_, i) => i !== index))}>
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
          {certificates.length < 12 && (
            <button type="button" className="btn-outline" onClick={() => setCertificates((list) => [...list, { title: "", issuer: "", year: thisYear }])}>
              <Plus className="size-4" /> Додати сертифікат
            </button>
          )}
        </div>

        {message && <p className={message.ok ? "text-sm text-brand" : "text-sm text-danger"}>{message.text}</p>}
        <button className="btn-primary" disabled={pending} onClick={save}>
          {pending ? "Зберігаємо…" : "Зберегти профіль"}
        </button>
      </section>
    </div>
  );
}
