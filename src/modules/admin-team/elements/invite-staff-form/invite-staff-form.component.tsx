"use client";

import { useState, useTransition, type FormEvent, type FC } from "react";
import { Check, Copy, UserPlus } from "lucide-react";
import { inviteStaffAction } from "@/features/manage-team/api/manage-team.actions";
import { useT } from "@/shared/i18n";
import { NEW } from "@/modules/admin-team/elements/invite-staff-form/invite-staff-form.constants";
import { Select, Card, toast } from "@/shared/ui";

// interface
interface IProps {
  masters: { id: string; name: string }[];
}

// component
const InviteStaffFormComponent: FC<Readonly<IProps>> = (props) => {
  const { masters } = props;
  const t = useT();
  const [pending, startTransition] = useTransition();
  const [masterId, setMasterId] = useState(masters[0]?.id ?? NEW);
  const [role, setRole] = useState<"staff" | "support">("staff");
  const [error, setError] = useState("");
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    setLink("");
    setCopied(false);

    startTransition(async () => {
      const result = await inviteStaffAction({
        email: String(form.get("email") ?? ""),
        role,
        masterId: role === "support" || masterId === NEW ? undefined : masterId,
        newName: masterId === NEW ? String(form.get("newName") ?? "") : undefined,
        newSpecialty: masterId === NEW ? String(form.get("newSpecialty") ?? "") : undefined,
      });

      if (!result.ok) return setError(result.error);
      setLink(result.link);
      toast.success("The invitation is ready. Send the link to the employee.");
    });
  }

  async function copy() {
    await navigator.clipboard.writeText(link);
    setCopied(true);
  }

  // return
  return (
    <Card as="form" className="space-y-4" onSubmit={onSubmit}>
      <div className="flex items-center gap-2 font-semibold">
        <UserPlus className="size-5 text-brand" /> {t("Invite an employee")}</div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm">
          <span className="font-medium">{t("Employee's email")}</span>
          <input name="email" type="email" required className="input" placeholder="name@example.com" />
        </label>
        <label className="space-y-1.5 text-sm">
          <span className="font-medium">{t("Role")}</span>
          <Select value={role} onValueChange={(v) => setRole(v as "staff" | "support")}>
            <option value="staff">{t("Master: own sessions and clients")}</option>
            <option value="support">{t("Support: helps choose a treatment and a master")}</option>
          </Select>
        </label>
        {role === "staff" && (
        <label className="space-y-1.5 text-sm">
          <span className="font-medium">{t("Master")}</span>
          <Select value={masterId} onValueChange={setMasterId}>
            {masters.map((master) => (
              <option key={master.id} value={master.id}>
                {t(master.name)}
              </option>
            ))}
            <option value={NEW}>{t("+ New master")}</option>
          </Select>
        </label>
        )}
        {role === "staff" && masterId === NEW && (
          <>
            <label className="space-y-1.5 text-sm">
              <span className="font-medium">{t("First and last name")}</span>
              <input name="newName" required minLength={2} className="input" placeholder={t("Master's first and last name")} />
            </label>
            <label className="space-y-1.5 text-sm">
              <span className="font-medium">{t("Specialisation")}</span>
              <input name="newSpecialty" className="input" placeholder={t("Massage therapist")} />
            </label>
          </>
        )}
      </div>
      {error && <p className="text-sm text-danger">{t(error)}</p>}
      {link && (
        <div className="space-y-2 rounded-xl bg-soft p-3 text-sm">
          <p>{t("Send this link to the employee. It is valid for 7 days and works only for the specified email.")}</p>
          <div className="flex gap-2">
            <input readOnly value={link} className="input font-mono text-xs" onFocus={(e) => e.currentTarget.select()} />
            <button type="button" className="btn-outline shrink-0" onClick={copy}>
              {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
              {copied ? t("Copied") : t("Copy")}
            </button>
          </div>
        </div>
      )}
      <button className="btn-primary" disabled={pending}>
        {pending ? t("Creating…") : t("Create invitation")}
      </button>
    </Card>
  );
};

export default InviteStaffFormComponent;
