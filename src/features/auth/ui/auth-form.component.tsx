"use client";

import { useState, type FormEvent } from "react";
import { Building2, UserRound, UsersRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Field } from "@/shared/ui";
import { authClient } from "@/shared/lib/auth/auth.client";
import { siteConfig } from "@/shared/config/site.config";
import type { AccountType } from "@/shared/config/roles.config";
import { cn } from "@/shared/lib/cn.util";

// interface
type AuthFormProps = { mode: "sign-in" | "sign-up"; inviteToken?: string };

const accountOptions: { value: AccountType; title: string; text: string; icon: typeof UserRound }[] = [
  { value: "personal", title: "Особистий", text: "Записуюсь на масаж як клієнт", icon: UserRound },
  { value: "business", title: "Бізнес / команда", text: "Керую центром і додаю працівників", icon: Building2 },
];

// component
export function AuthForm({ mode, inviteToken }: AuthFormProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const isSignUp = mode === "sign-up";
  const [accountType, setAccountType] = useState<AccountType>("personal");
  const [notice, setNotice] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending(true);
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    const result = isSignUp
      ? await authClient.signUp.email({
          email,
          password,
          name: String(form.get("name")),
          acceptTerms: form.get("acceptTerms") === "on",
          ...(inviteToken ? { inviteToken } : { accountType }),
        } as unknown as Parameters<typeof authClient.signUp.email>[0])
      : await authClient.signIn.email({ email, password });
    setPending(false);
    if (result.error) {
      setError(
        result.error.status === 403
          ? "Підтвердіть пошту: ми надіслали лист із посиланням. Не прийшов? Спробуйте увійти ще раз через кілька хвилин."
          : result.error.status === 429
            ? "Забагато спроб. Зачекайте хвилину."
            : result.error.status === 401
              ? "Неправильна пошта або пароль"
              : (result.error.message ?? "Помилка авторизації"),
      );
      return;
    }
    // Увімкнена 2FA: клієнт уже переходить на сторінку коду.
    if (result.data && "twoFactorRedirect" in result.data && result.data.twoFactorRedirect) return;
    // Пошта ще не підтверджена (коли підключено поштовий сервіс): сесії немає, просимо відкрити лист.
    if (isSignUp && result.data && "token" in result.data && !result.data.token) {
      setNotice("Майже готово! Ми надіслали лист для підтвердження пошти. Відкрийте його, щоб увійти.");
      return;
    }
    // Новий клієнт одразу потрапляє на безкоштовний підбір масажу.
    router.push(isSignUp && !inviteToken && accountType === "personal" ? "/dashboard/onboarding" : "/dashboard");
    router.refresh();
  }

  // return
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {isSignUp && inviteToken && (
        <p className="flex items-center gap-2 rounded-xl bg-soft p-3 text-sm">
          <UsersRound className="size-4 shrink-0 text-brand" /> Вас запросили в команду центру як майстра.
        </p>
      )}
      {isSignUp && !inviteToken && (
        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="mb-1.5 text-sm font-medium">Тип акаунта</legend>
          {accountOptions.map(({ value, title, text, icon: Icon }) => (
            <label
              key={value}
              className={cn(
                "flex cursor-pointer flex-col gap-1 rounded-xl border p-3 text-sm transition-colors",
                accountType === value ? "border-brand bg-soft" : "border-border hover:bg-soft",
              )}
            >
              <input
                type="radio"
                name="accountType"
                value={value}
                checked={accountType === value}
                onChange={() => setAccountType(value)}
                className="sr-only"
              />
              <Icon className={cn("size-5", accountType === value ? "text-brand" : "text-muted")} />
              <span className="font-medium">{title}</span>
              <span className="text-xs text-muted">{text}</span>
            </label>
          ))}
        </fieldset>
      )}
      {isSignUp && <Field label="Ім'я" name="name" required minLength={2} autoComplete="name" />}
      <Field label="Email" name="email" type="email" required autoComplete="email" />
      <Field
        label="Пароль"
        name="password"
        type="password"
        required
        minLength={8}
        autoComplete={isSignUp ? "new-password" : "current-password"}
      />
      {isSignUp && (
        <label className="flex items-start gap-2 text-sm text-muted">
          <input type="checkbox" name="acceptTerms" required className="mt-0.5 size-4 accent-[var(--brand)]" />
          <span>
            Погоджуюсь на обробку персональних даних згідно з{" "}
            <Link href="/privacy" target="_blank" className="font-medium text-brand">
              політикою конфіденційності
            </Link>
          </span>
        </label>
      )}
      {!isSignUp && (
        <p className="-mt-2 text-right text-sm">
          <Link href="/forgot-password" className="text-brand">
            Забули пароль?
          </Link>
        </p>
      )}
      {error && <p className="text-sm text-danger">{error}</p>}
      {notice && <p className="rounded-xl bg-brand/10 p-3 text-sm text-brand">{notice}</p>}
      <button className="btn-primary w-full" disabled={pending}>
        {!isSignUp ? "Увійти" : inviteToken ? "Приєднатись до команди" : accountType === "business" ? "Створити бізнес-акаунт" : "Створити акаунт"}
      </button>
      {siteConfig.isClerkEnabled && !inviteToken && accountType === "personal" && (
        <Link href="/clerk" className="btn-outline w-full">
          Продовжити через Clerk
        </Link>
      )}
      <p className="text-center text-sm text-muted">
        {isSignUp ? "Вже є акаунт? " : "Немає акаунта? "}
        <Link href={isSignUp ? "/sign-in" : "/sign-up"} className="font-medium text-brand">
          {isSignUp ? "Увійти" : "Зареєструватись"}
        </Link>
      </p>
    </form>
  );
}
