import { test } from "node:test";
import assert from "node:assert/strict";
import { matchMasters } from "../src/entities/master/lib/match.util";
import { avatarSvg, initialsOf, sniffImage } from "../src/shared/lib/avatar.util";
import { generateMasters, locationData, profiles } from "./demo-masters";

const m = (id: string, painFocus: string[], locationId: string, experienceYears = 5) => ({ id, painFocus, locationId, experienceYears });

test("підбір майстрів: лише обране місто, більше збігів вище", () => {
  const list = [m("a", ["stress"], "kyiv"), m("b", ["lower_back", "neck"], "kyiv"), m("c", ["lower_back", "neck", "posture"], "lviv"), m("d", ["lymph"], "kyiv")];
  assert.deepEqual(matchMasters(list, { goals: ["pain"], locationId: "kyiv" }).map((x) => x.id), ["b"]);
  assert.deepEqual(matchMasters(list, { goals: ["pain", "stress"], locationId: "kyiv" }).map((x) => x.id), ["b", "a"]);
});

test("підбір майстрів: при рівному збігу вище рейтинг, потім досвід", () => {
  const list = [m("a", ["stress"], "k", 3), m("b", ["stress"], "k", 10), m("c", ["stress"], "k", 1)];
  const ratings = new Map([["c", { average: 4.9 }]]);
  assert.deepEqual(matchMasters(list, { goals: ["sleep"], locationId: "k", ratings }).map((x) => x.id), ["c", "b", "a"]);
});

test("підбір майстрів: без міста — усі міста; ліміт 3; без збігів порожньо", () => {
  const list = Array.from({ length: 6 }, (_, i) => m(String(i), ["sports"], i % 2 ? "a" : "b"));
  assert.equal(matchMasters(list, { goals: ["recovery"], locationId: null }).length, 3);
  assert.equal(matchMasters(list, { goals: ["skin"], locationId: null }).length, 0);
});

test("фото: розпізнаються JPEG, PNG, WebP; інше відхиляється", () => {
  assert.equal(sniffImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
  assert.equal(sniffImage(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d])), "image/png");
  assert.equal(sniffImage(new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50])), "image/webp");
  assert.equal(sniffImage(new TextEncoder().encode("<svg onload=alert(1)>")), null);
  assert.equal(sniffImage(new Uint8Array([0x47, 0x49, 0x46, 0x38])), null);
});

test("аватар: ініціали, без можливості вставити розмітку", () => {
  assert.equal(initialsOf("олена коваль"), "ОК");
  const svg = avatarSvg('<script>"x" & y');
  assert.ok(!svg.includes("<script>"));
  assert.ok(svg.startsWith("<svg"));
  assert.equal(avatarSvg("Олена Коваль"), avatarSvg("Олена Коваль"));
});

test("демо-дані: 5 міст по 15 майстрів, імена унікальні, профілі з сертифікатами", () => {
  const list = generateMasters(locationData.length);
  assert.equal(list.length, 72); // + 3 наявні майстри Києва = 75
  for (let c = 0; c < 5; c++) assert.equal(list.filter((x) => x.cityIndex === c).length + (c === 0 ? 3 : 0), 15);
  assert.equal(new Set(list.map((x) => x.name)).size, list.length);
  assert.ok(list.every((x) => x.years >= 2 && x.years <= 18 && x.profile.certificates.length >= 3));
  assert.deepEqual(generateMasters(5).map((x) => x.name), list.map((x) => x.name));
  assert.ok(profiles.every((p) => p.services.includes("Консультація з майстром")));
});
