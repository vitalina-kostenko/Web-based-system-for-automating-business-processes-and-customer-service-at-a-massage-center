import { inferAdditionalFields, twoFactorClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import type { auth } from "./auth.config";

export const authClient = createAuthClient({
  plugins: [
    inferAdditionalFields<typeof auth>(),
    // Якщо у користувача ввімкнено 2FA, після пароля він переходить на сторінку коду.
    twoFactorClient({
      onTwoFactorRedirect() {
        // Повне перезавантаження: сесія ще не створена, кеш роутера не потрібен.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = "/two-factor";
      },
    }),
  ],
});
