"use client";

import { useState, type FormEvent } from "react";
import { authClient } from "@/shared/lib/auth/auth.client";
import { Field } from "@/shared/ui";

// component
export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    const email = String(new FormData(event.currentTarget).get("email"));
    const result = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
    setPending(false);
    // Відповідь однакова для існуючих і неіснуючих адрес: так не можна дізнатися, хто зареєстрований.
    if (result.error?.status === 429) return setError("Забагато спроб. Спробуйте за кілька хвилин.");
    setSent(true);
  }

  if (sent) {
    // return
    return (
      <p className="rounded-xl bg-brand/10 p-3 text-sm text-brand">
        Якщо акаунт із такою поштою існує, ми надіслали посилання для нового пароля. Воно діє 30 хвилин.
      </p>
    );
  }
  // return
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field label="Email" name="email" type="email" required autoComplete="email" />
      {error && <p className="text-sm text-danger">{error}</p>}
      <button className="btn-primary w-full" disabled={pending}>
        Надіслати посилання
      </button>
    </form>
  );
}
