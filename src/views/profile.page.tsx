import { eq } from "drizzle-orm";
import { PasswordForm, ProfileForm } from "@/features/edit-profile";
import { ChangeEmailForm, DeleteAccountForm, TwoFactorSettings } from "@/features/manage-account";
import { Download } from "lucide-react";
import { requireUser } from "@/shared/lib/auth/session.service";
import { decryptField } from "@/shared/lib/crypto/field-crypto";
import { db, user as userTable } from "@/shared/lib/db";

// page
export async function ProfilePage() {
  const user = await requireUser();
  const [row] = await db.select().from(userTable).where(eq(userTable.id, user.id));
  // return
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="page-title">Профіль</h1>
      {row ? (
        <>
          <ProfileForm name={row.name} email={row.email} phone={decryptField(row.phone) ?? ""} />
          <h2 className="pt-2 text-lg font-semibold">Безпека акаунта</h2>
          <ChangeEmailForm email={row.email} />
          <PasswordForm />
          <TwoFactorSettings enabled={Boolean(row.twoFactorEnabled)} required={user.role !== "client"} />
          <section className="card flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold">Мої дані</h2>
              <p className="text-sm text-muted">Завантажте все, що ми зберігаємо про вас, одним файлом JSON.</p>
            </div>
            <a href="/api/me/export" className="btn-outline">
              <Download className="size-4" /> Завантажити
            </a>
          </section>
          <DeleteAccountForm
            disabledReason={
              user.role === "admin"
                ? "Акаунт власника центру видаляється лише разом із центром. Зверніться до розробника."
                : undefined
            }
          />
        </>
      ) : (
        <p className="card text-sm text-muted">Профіль керується через Clerk.</p>
      )}
    </div>
  );
}
