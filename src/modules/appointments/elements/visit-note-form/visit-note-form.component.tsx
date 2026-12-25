"use client";

import { useState, useTransition, type FC, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { NotebookPen } from "lucide-react";
import { saveVisitNoteAction } from "@/features/visit-notes/api/visit-notes.actions";
import { NOTE_FIELDS } from "@/modules/appointments/elements/visit-note-form/visit-note-form.constants";
import { NOTE_MAX } from "@/shared/constants/visit-note.constants";
import { toast } from "@/shared/ui";
import { useT } from "@/shared/i18n";

// interface
interface INoteText { work: string; attention: string; advice: string }

interface IProps { appointmentId: string; note?: INoteText }

// component
const VisitNoteFormComponent: FC<Readonly<IProps>> = (props) => {
  const { appointmentId, note } = props;
  const t = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState<INoteText>({ work: note?.work ?? "", attention: note?.attention ?? "", advice: note?.advice ?? "" });
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    setError("");

    startTransition(async () => {
      const result = await saveVisitNoteAction({ appointmentId, ...text });
      if (!result.ok) return setError(result.error);
      toast.success(t("Note saved"));
      setOpen(false);
      router.refresh();
    });
  }

  // return
  if (!open) {
    return (
      <button type="button" className="btn-outline btn-sm" onClick={() => setOpen(true)}>
        <NotebookPen className="size-4" /> {t(note ? "Open the note" : "Add a note")}
      </button>
    );
  }

  return (
    <form className="w-full space-y-4 rounded-2xl bg-soft p-4" onSubmit={submit}>
      {NOTE_FIELDS.map(({ key, label, placeholder }) => (
        <label key={key} className="block space-y-1.5">
          <span className="text-sm font-medium">{t(label)}</span>
          <textarea className="input h-20 py-2.5" maxLength={NOTE_MAX} placeholder={t(placeholder)} value={text[key]} onChange={(event) => setText((current) => ({ ...current, [key]: event.target.value }))} />
        </label>
      ))}
      <p className="text-xs text-muted">{t("Notes are stored encrypted. The first two are for you, but the client gets all of them in the personal data export. Do not write diagnoses.")}</p>
      {error && <p className="text-sm text-danger" role="alert">{t(error)}</p>}
      <div className="flex gap-2">
        <button type="submit" className="btn-primary btn-sm" disabled={pending}>{t("Save note")}</button>
        <button type="button" className="btn-outline btn-sm" disabled={pending} onClick={() => setOpen(false)}>{t("Cancel")}</button>
      </div>
    </form>
  );
};

export default VisitNoteFormComponent;
