"use client";

import { useState, useTransition, type FC } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { PAIN_FOCUS_LABELS, PAIN_FOCUS_OPTIONS, type PainFocus } from "@/shared/constants/wellness.constants";
import { cn } from "@/shared/utils/cn.util";
import { Select, toast, Card } from "@/shared/ui";
import PhotoUploaderComponent, { } from "@/modules/master-profile-edit/elements/photo-uploader/photo-uploader.component";
import { removeMasterPhotoAction, saveMasterProfileAction, uploadMasterPhotoAction } from "@/features/edit-master-profile/api/master-profile.actions";
import { useT } from "@/shared/i18n";
import type { ICertificate } from "@/shared/interfaces";

// interface
interface IProps {
  master: {
    id: string;
    name: string;
    specialty: string;
    bio: string;
    education: string;
    experienceYears: number;
    painFocus: string[];
    diploma: { title: string; institution: string; year: number } | null;
    certificates: ICertificate[];
    hasPhoto: boolean;
    locationId: string | null;
  };
  locations?: { id: string; city: string }[];
}

const thisYear = new Date().getFullYear();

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
const MasterProfileFormComponent: FC<Readonly<IProps>> = (props) => {
  const { master, locations } = props;
  const t = useT();
  const router = useRouter();
  const [specialty, setSpecialty] = useState(master.specialty);
  const [bio, setBio] = useState(master.bio);
  const [education, setEducation] = useState(master.education);
  const [experience, setExperience] = useState(master.experienceYears);
  const [focus, setFocus] = useState<PainFocus[]>(master.painFocus as PainFocus[]);
  const [diploma, setDiploma] = useState(master.diploma ?? { title: "", institution: "", year: thisYear });
  const [hasDiploma, setHasDiploma] = useState(Boolean(master.diploma));
  const [certificates, setCertificates] = useState<ICertificate[]>(master.certificates);
  const [locationId, setLocationId] = useState(master.locationId ?? "");
  const [photoKey, setPhotoKey] = useState(0);
  const [pending, startTransition] = useTransition();

  function save() {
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

      if (result.ok) toast.success(t("Profile saved"));
      else toast.error(result.error);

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

      if (result.ok) toast.success(t("Photo updated"));
      else toast.error(result.error);

      setPhotoKey((k) => k + 1);
      router.refresh();
    });
  }

  // return
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[280px_1fr]">
      <Card as="section" className="space-y-3 text-center">
        <PhotoUploaderComponent
          src={`/api/masters/${master.id}/photo?v=${photoKey}`}
          name={master.name}
          hasPhoto={master.hasPhoto}
          pending={pending}
          onFile={uploadPhoto}
          onRemove={() =>
            startTransition(async () => {
              await removeMasterPhotoAction({ masterId: master.id });
              setPhotoKey((k) => k + 1);
              router.refresh();
            })
          }
        />
        <p className="text-lg font-semibold">{t(master.name)}</p>
        <p className="text-sm text-muted">{t("A real photo builds clients' trust.")}</p>
      </Card>

      <Card as="section" className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5 text-sm">
            <span className="font-medium">{t("Specialisation")}</span>
            <input className="input" placeholder={t("For example, classic and therapeutic massage")} value={specialty} onChange={(e) => setSpecialty(e.target.value)} maxLength={120} />
          </label>
          <label className="space-y-1.5 text-sm">
            <span className="font-medium">{t("Experience, years")}</span>
            <input type="number" min={0} max={60} className="input" value={experience} onChange={(e) => setExperience(Number(e.target.value))} />
          </label>
          {locations && (
            <label className="space-y-1.5 text-sm sm:col-span-2">
              <span className="font-medium">{t("City (branch)")}</span>
              <Select value={locationId} onValueChange={setLocationId}>
                <option value="">{t("Not specified")}</option>
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {t(l.city)}
                  </option>
                ))}
              </Select>
            </label>
          )}
        </div>

        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">{t("About you")}</span>
          <textarea className="input h-28 py-2" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={1200} placeholder={t("How you work, who you work with most often, what clients should know")} />
        </label>

        <div className="space-y-2">
          <p className="text-sm font-medium">{t("Which pains and conditions you work with (up to 6)")}</p>
          <div className="flex flex-wrap gap-2">
            {PAIN_FOCUS_OPTIONS.map((option) => {
              const active = focus.includes(option);

              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setFocus((f) => (active ? f.filter((x) => x !== option) : f.length < 6 ? [...f, option] : f))}
                  className={cn("rounded-full border px-3 py-1 text-sm", active ? "border-brand bg-brand/10 text-brand" : "border-border hover:bg-soft")}
                >
                  {t(PAIN_FOCUS_LABELS[option])}
                </button>
              );
            })}
          </div>
        </div>

        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">{t("Education")}</span>
          <input className="input" value={education} onChange={(e) => setEducation(e.target.value)} maxLength={300} placeholder={t("Institution, specialty")} />
        </label>

        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={hasDiploma} onChange={(e) => setHasDiploma(e.target.checked)} /> {t("Diploma")}</label>
          {hasDiploma && (
            <div className="grid gap-2 sm:grid-cols-[1fr_1fr_100px]">
              <input className="input" placeholder={t("Qualification")} value={diploma.title} onChange={(e) => setDiploma({ ...diploma, title: e.target.value })} />
              <input className="input" placeholder={t("Institution")} value={diploma.institution} onChange={(e) => setDiploma({ ...diploma, institution: e.target.value })} />
              <input type="number" className="input" value={diploma.year} onChange={(e) => setDiploma({ ...diploma, year: Number(e.target.value) })} />
            </div>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-sm font-medium">{t("Certificates (up to 12)")}</p>
          {certificates.map((certificate, index) => (
            <div key={index} className="grid gap-2 sm:grid-cols-[1fr_1fr_100px_auto]">
              <input className="input" placeholder={t("Course / certificate")} value={certificate.title} onChange={(e) => setCertificates((list) => list.map((c, i) => (i === index ? { ...c, title: e.target.value } : c)))} />
              <input className="input" placeholder={t("Issued by")} value={certificate.issuer} onChange={(e) => setCertificates((list) => list.map((c, i) => (i === index ? { ...c, issuer: e.target.value } : c)))} />
              <input type="number" className="input" value={certificate.year} onChange={(e) => setCertificates((list) => list.map((c, i) => (i === index ? { ...c, year: Number(e.target.value) } : c)))} />
              <button type="button" className="btn-ghost px-2" aria-label={t("Remove")} onClick={() => setCertificates((list) => list.filter((_, i) => i !== index))}>
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
          {certificates.length < 12 && (
            <button type="button" className="btn-outline" onClick={() => setCertificates((list) => [...list, { title: "", issuer: "", year: thisYear }])}>
              <Plus className="size-4" /> {t("Add a certificate")}</button>
          )}
        </div>

        <button className="btn-primary" disabled={pending} onClick={save}>
          {pending ? t("Saving…") : t("Save profile")}
        </button>
      </Card>
    </div>
  );
};

export default MasterProfileFormComponent;
