import { eq } from "drizzle-orm";
import { PasswordForm, ProfileForm } from "@/features/edit-profile";
import { ChangeEmailForm, DeleteAccountForm } from "@/features/manage-account";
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
