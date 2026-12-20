// Перешифровує персональні поля на активний ключ і формат v2.
// За замовчуванням лише рахує (dry run). Записує тільки з прапорцем --apply.
// Кожен рядок оновлюється лише якщо значення не змінилось з моменту читання, тож паралельна робота сайту безпечна.
import { and, eq, isNotNull } from "drizzle-orm";
import { appointments, db, messages, user } from "../src/shared/models";
import { needsReencryption, reencryptField, type FieldPurpose } from "../src/shared/services/crypto/field-crypto.util";

const apply = process.argv.includes("--apply");

// interface
type Target = {
  name: string;
  purpose: FieldPurpose;
  read: () => Promise<{ id: string; value: string | null }[]>;
  write: (id: string, before: string, after: string) => Promise<unknown>;
};

const targets: Target[] = [
  {
    name: "user.phone",
    purpose: "user.phone",
    read: () => db.select({ id: user.id, value: user.phone }).from(user).where(isNotNull(user.phone)),
    write: (id, before, after) => db.update(user).set({ phone: after }).where(and(eq(user.id, id), eq(user.phone, before))),
  },
  {
    name: "appointments.notes",
    purpose: "appointment.notes",
    read: () => db.select({ id: appointments.id, value: appointments.notes }).from(appointments).where(isNotNull(appointments.notes)),
    write: (id, before, after) =>
      db.update(appointments).set({ notes: after }).where(and(eq(appointments.id, id), eq(appointments.notes, before))),
  },
  {
    name: "messages.body",
    purpose: "message.body",
    read: () => db.select({ id: messages.id, value: messages.body }).from(messages),
    write: (id, before, after) => db.update(messages).set({ body: after }).where(and(eq(messages.id, id), eq(messages.body, before))),
  },
];

async function main() {
  console.log(apply ? "Режим: перешифрування (--apply)" : "Режим: перевірка без змін (додайте --apply, щоб записати)");
  for (const target of targets) {
    const rows = (await target.read()).filter((row) => row.value && needsReencryption(row.value));
    let done = 0;
    if (apply) {
      for (const row of rows) {
        const next = reencryptField(row.value, target.purpose);
        if (next && next !== row.value) {
          await target.write(row.id, row.value!, next);
          done++;
        }
      }
    }
    console.log(`${target.name}: потребують перешифрування ${rows.length}${apply ? `, оновлено ${done}` : ""}`);
  }
  process.exit(0);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
