import { test } from "node:test";
import assert from "node:assert/strict";
import { statusQuestion } from "@/features/manage-appointment/ui/status-actions/status-question.util";
import { isActivePath, MESSAGES_PATH, mobileNavFor, navFor } from "@/widgets/sidebar/model/nav.config";

const NOW = Date.UTC(2026, 11, 25, 12);
const inHours = (hours: number) => new Date(NOW + hours * 3_600_000);

test("every cancellation asks first, and a late one warns about the rating", () => {
  const early = statusQuestion("cancelled", false, inHours(48), NOW);
  const late = statusQuestion("cancelled", false, inHours(5), NOW);
  assert.ok(early && late);
  assert.match(late.text, /24 hours/);
  assert.doesNotMatch(early.text, /24 hours/);
  assert.match(statusQuestion("cancelled", true, inHours(5), NOW)?.text ?? "", /client/);
});

test("a no-show asks first, ordinary steps do not", () => {
  assert.ok(statusQuestion("no_show", true, inHours(-2), NOW));
  assert.equal(statusQuestion("confirmed", true, inHours(5), NOW), null);
  assert.equal(statusQuestion("completed", true, inHours(-2), NOW), null);
});

test("the mobile menu keeps every section exactly once", () => {
  for (const role of ["client", "staff", "support", "admin"] as const) {
    const { main, more } = mobileNavFor(role);
    assert.ok(main.length >= 2 && main.length <= 4, role);
    assert.deepEqual([...main, ...more].map((item) => item.href).sort(), navFor(role).map((item) => item.href).sort());
    assert.ok([...main, ...more].some((item) => item.href === MESSAGES_PATH), role);
  }
});

test("the overview is active only on its own page", () => {
  assert.equal(isActivePath("/dashboard/book", "/dashboard"), false);
  assert.equal(isActivePath("/dashboard/messages/1", MESSAGES_PATH), true);
});
