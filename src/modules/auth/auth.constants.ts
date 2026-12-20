// interface
export type AuthVariant = "sign-in" | "sign-up" | "forgot-password" | "reset-password" | "two-factor";

// constant
export const AUTH_COPY: Record<AuthVariant | "invite", { title: string; subtitle: string }> = {
  "sign-in": { title: "Вітаємо знову", subtitle: "Увійдіть до особистого кабінету" },
  "sign-up": { title: "Створення акаунта", subtitle: "Оберіть тип акаунта та зареєструйтесь" },
  invite: { title: "Приєднання до команди", subtitle: "Зареєструйтесь на пошту, на яку прийшло запрошення" },
  "forgot-password": { title: "Відновлення пароля", subtitle: "Вкажіть пошту, і ми надішлемо посилання для нового пароля" },
  "reset-password": { title: "Новий пароль", subtitle: "Щонайменше 10 символів" },
  "two-factor": { title: "Підтвердження входу", subtitle: "Введіть 6-значний код із Google Authenticator або іншого застосунку" },
};
