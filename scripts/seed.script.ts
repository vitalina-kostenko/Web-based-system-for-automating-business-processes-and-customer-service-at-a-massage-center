import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { auth } from "../src/shared/services/auth/auth.config";
import { randomUUID as uuid } from "node:crypto";
import { generateMasters, locationData, profiles } from "./demo-masters.script";
import {
  clientPackageCredits,
  clientPackages,
  clientRatings,
  conversations,
  locations,
  packageItems,
  packages,
  partners,
  products,
  orders,
  payments,
  subscriptions,
  walletTransactions,
} from "../src/shared/models";
import { appointments, clientPreferences, db, masterSchedules, masterServices, masters, promoCodes, reviews, services, user } from "../src/shared/models";
import { demoPartner, demoProducts } from "./demo-shop.script";

const serviceData = [
  { name: "Класичний масаж спини", category: "Класичний", durationMin: 60, price: 800, description: "Глибоке розслаблення м'язів спини та шиї.", tags: ["pain", "stress", "medium"] },
  { name: "Антицелюлітний масаж", category: "Корекція", durationMin: 60, price: 900, description: "Покращення тонусу шкіри та мікроциркуляції.", tags: ["skin", "strong"] },
  { name: "Спортивний масаж", category: "Спорт", durationMin: 90, price: 1200, description: "Відновлення після навантажень.", tags: ["recovery", "pain", "strong"] },
  { name: "Релакс з ароматерапією", category: "Релаксація", durationMin: 90, price: 1300, description: "Повне розслаблення з ефірними оліями.", tags: ["stress", "sleep", "soft"] },
  { name: "Масаж обличчя", category: "Догляд", durationMin: 30, price: 500, description: "Лімфодренаж та підтяжка контуру.", tags: ["skin", "stress", "soft"] },
  { name: "Консультація фізичного терапевта", category: "Лікар", durationMin: 40, price: 600, description: "Огляд спини, шиї, суглобів і постави. Перша консультація безкоштовна.", tags: ["consultation", "free_first"] },
  { name: "Детальне обстеження опорно-рухового апарату", category: "Лікар", durationMin: 60, price: 1200, description: "Тести рухливості, оцінка постави, письмові рекомендації щодо масажу та вправ.", tags: ["consultation"] },
  { name: "Консультація з майстром", category: "Консультація", durationMin: 30, price: 400, description: "Розбираємо цілі й самопочуття, після неї майстер складає індивідуальний план.", tags: ["consultation"] },
  { name: "Лімфодренажний масаж", category: "Корекція", durationMin: 60, price: 950, description: "М’який масаж по ходу лімфатичних шляхів: зменшує набряки й відчуття важкості.", tags: ["skin", "recovery", "soft"] },
  { name: "Масаж шийно-комірцевої зони", category: "Класичний", durationMin: 30, price: 500, description: "Розслаблює шию, плечі й верх спини після годин за комп’ютером.", tags: ["pain", "stress", "medium"] },
  { name: "Масаж гарячим камінням", category: "Релаксація", durationMin: 80, price: 1500, description: "Тепло базальтових каменів глибоко розслаблює м’язи й заспокоює.", tags: ["stress", "sleep", "soft"] },
  { name: "Медовий масаж", category: "Догляд", durationMin: 45, price: 700, description: "Натуральний мед очищає шкіру та активізує кровообіг у ділянці спини.", tags: ["skin", "pain", "strong"] },
  { name: "Баночний масаж", category: "Корекція", durationMin: 45, price: 750, description: "Вакуумні банки розігрівають м’язи спини й знімають застій.", tags: ["pain", "recovery", "strong"] },
  { name: "Масаж стоп", category: "Релаксація", durationMin: 40, price: 600, description: "Робота з біологічно активними зонами стоп: легкість у ногах і краще самопочуття.", tags: ["stress", "recovery", "soft"] },
  { name: "Тайський масаж", category: "Релаксація", durationMin: 90, price: 1400, description: "Розтяжка й акупресура на мату: гнучкість і бадьорість. Без олії, в одязі.", tags: ["recovery", "stress", "medium"] },
  { name: "Масаж голови", category: "Догляд", durationMin: 30, price: 450, description: "Розслаблює шкіру голови й обличчя, знімає головний біль напруги.", tags: ["stress", "sleep", "soft"] },
];
const newServiceNames = ["Лімфодренажний масаж", "Масаж шийно-комірцевої зони", "Масаж гарячим камінням", "Медовий масаж", "Баночний масаж", "Масаж стоп", "Тайський масаж", "Масаж голови"];
const masterData = [
  { name: "Олена Коваль", profile: "classic", years: 9 },
  { name: "Андрій Мельник", profile: "sport", years: 7 },
  { name: "Ірина Шевченко", profile: "relax", years: 5 },
];

async function main() {
  await db.delete(orders);
  await db.delete(products);
  await db.delete(partners);
  await db.delete(clientPackageCredits);
  await db.delete(clientPackages);
  await db.delete(packageItems);
  await db.delete(packages);
  await db.delete(walletTransactions);
  await db.delete(payments);
  await db.delete(subscriptions);
  await db.delete(reviews);
  await db.delete(conversations);
  await db.delete(clientRatings);
  await db.delete(clientPreferences);
  await db.delete(appointments);
  await db.delete(masterSchedules);
  await db.delete(masterServices);
  await db.delete(masters);
  await db.delete(services);
  await db.update(user).set({ preferredLocationId: null });
  await db.delete(locations);

  const locationRows = locationData.map((l, sort) => ({ id: randomUUID(), sort, ...l }));
  await db.insert(locations).values(locationRows);
  const serviceRows = serviceData.map((s) => ({ id: randomUUID(), ...s }));
  await db.insert(services).values(serviceRows);
  const serviceId = (name: string) => serviceRows.find((s) => s.name === name)!.id;
  const profileOf = (key: string) => profiles.find((p) => p.key === key)!;

  const generated = generateMasters(locationRows.length);
  const allMasters = [
    ...masterData.map((m) => ({ cityIndex: 0, name: m.name, profile: profileOf(m.profile), years: m.years, school: "Бакалавр фізичної терапії, ерготерапії", certYears: [2019, 2021, 2023], issuer: "Навчальний центр Calma" })),
    ...generated,
  ];
  const masterRows = allMasters.map((m) => ({
    id: randomUUID(),
    name: m.name,
    specialty: m.profile.specialty,
    locationId: locationRows[m.cityIndex].id,
    experienceYears: m.years,
    bio: m.profile.bio(m.years),
    painFocus: m.profile.painFocus,
    education: m.school,
    diploma: { title: m.profile.key === "physio" ? "Фізичний терапевт" : "Масажист", institution: m.school.split(",")[0], year: 2026 - m.years },
    certificates: m.profile.certificates.map((title, i) => ({ title, issuer: m.issuer, year: Math.max(2026 - m.years, m.certYears[i] ?? 2024) })),
  }));
  await db.insert(masters).values(masterRows);
  await db.insert(masterServices).values(
    masterRows.flatMap((m, i) => [
      ...allMasters[i].profile.services,
      // each newer service is offered by about a quarter of the masters
      ...newServiceNames.filter((_, j) => (i + j) % 4 === 0),
    ].map((name) => ({ masterId: m.id, serviceId: serviceId(name) }))),
  );

  const shifts = [
    { days: [1, 2, 3, 4, 5], startMin: 540, endMin: 1080 },
    { days: [2, 3, 4, 5, 6], startMin: 600, endMin: 1200 },
    { days: [1, 2, 3, 4, 5, 6], startMin: 540, endMin: 1020 },
  ];
  await db.insert(masterSchedules).values(
    masterRows.flatMap((m, i) =>
      shifts[i % shifts.length].days.map((weekday) => ({
        masterId: m.id,
        weekday,
        startMin: shifts[i % shifts.length].startMin,
        endMin: shifts[i % shifts.length].endMin,
      })),
    ),
  );

  const accounts = [
    { name: "Адміністратор", email: "admin@calma.test", password: "Admin12345", role: "admin" as const },
    { name: "Марія Клієнт", email: "client@calma.test", password: "Client12345", role: "client" as const },
    { name: "Олена Коваль", email: "staff@calma.test", password: "Staff12345", role: "staff" as const },
    { name: "Софія Підтримка", email: "support@calma.test", password: "Support12345", role: "support" as const },
  ];
  for (const account of accounts) {
    const existing = await db.select().from(user).where(eq(user.email, account.email));
    if (!existing.length) {
      await auth.api.signUpEmail({ body: { name: account.name, email: account.email, password: account.password, acceptTerms: true } as never });
    }
    await db.update(user).set({ role: account.role, name: account.name }).where(eq(user.email, account.email));
  }

  const [staffUser] = await db.select().from(user).where(eq(user.email, "staff@calma.test"));
  await db.update(masters).set({ userId: staffUser.id }).where(eq(masters.id, masterRows[0].id));

  const [client] = await db.select().from(user).where(eq(user.email, "client@calma.test"));
  const statuses = ["completed", "completed", "confirmed", "pending"] as const;
  await db.insert(appointments).values(
    statuses.map((status, index) => {
      const masterIndex = index % 3;
      const own = allMasters[masterIndex].profile.services;
      const service = serviceRows.find((row) => row.name === own[index % (own.length - 1)])!;
      const start = new Date();
      start.setDate(start.getDate() + (status === "completed" ? -(index + 1) : index));
      start.setHours(10 + index, 0, 0, 0);
      return {
        id: randomUUID(),
        userId: client.id,
        clientName: client.name,
        clientEmail: client.email,
        serviceId: service.id,
        masterId: masterRows[masterIndex].id,
        startsAt: start,
        endsAt: new Date(start.getTime() + service.durationMin * 60_000),
        status,
        price: service.price,
      };
    }),
  );
  await db.update(user).set({ preferredLocationId: locationRows[0].id }).where(eq(user.id, client.id));
  await db.insert(clientPreferences).values({
    userId: client.id,
    goals: ["pain", "stress"],
    intensity: "medium",
    frequencyDays: 14,
    timeOfDay: "evening",
    reminders: true,
  });
  const byName = (name: string) => serviceRows.find((s) => s.name === name)!.id;
  const packageData = [
    { name: "Знайомство", tagline: "Консультація і два масажі, щоб відчути результат", price: 1590, validDays: 30, supportDays: 14, includesPlan: false, highlight: false,
      items: [["Консультація з майстром", 1], ["Класичний масаж спини", 2]] },
    { name: "Спина без болю", tagline: "Лікар, обстеження й курс масажу з планом вправ", price: 4790, validDays: 60, supportDays: 60, includesPlan: true, highlight: true,
      items: [["Консультація фізичного терапевта", 1], ["Детальне обстеження опорно-рухового апарату", 1], ["Класичний масаж спини", 6]] },
    { name: "Антистрес", tagline: "Глибоке розслаблення, кращий сон і догляд", price: 4690, validDays: 60, supportDays: 60, includesPlan: false, highlight: false,
      items: [["Релакс з ароматерапією", 4], ["Масаж обличчя", 2]] },
    { name: "Спорт і відновлення", tagline: "Для тих, хто тренується 3+ рази на тиждень", price: 4990, validDays: 60, supportDays: 60, includesPlan: true, highlight: false,
      items: [["Консультація фізичного терапевта", 1], ["Спортивний масаж", 5]] },
    { name: "Тонус", tagline: "Курс для пружної шкіри й кращої мікроциркуляції", price: 5890, validDays: 90, supportDays: 90, includesPlan: true, highlight: false,
      items: [["Антицелюлітний масаж", 8], ["Масаж обличчя", 2]] },
  ] as const;
  const packageRows = packageData.map(({ name, tagline, price, validDays, supportDays, includesPlan, highlight }, sort) => ({
    id: uuid(),
    sort,
    name,
    tagline,
    price,
    validDays,
    supportDays,
    includesPlan,
    highlight,
  }));
  await db.insert(packages).values(packageRows);
  await db.insert(packageItems).values(
    packageData.flatMap((pkg, index) =>
      pkg.items.map(([service, quantity]) => ({ packageId: packageRows[index].id, serviceId: byName(service), quantity })),
    ),
  );
  const consult = serviceRows.find((s) => s.name === "Консультація з майстром")!;
  const consultAt = new Date(Date.now() - 5 * 86_400_000);
  consultAt.setHours(15, 0, 0, 0);
  await db.insert(appointments).values({
    id: uuid(), userId: client.id, clientName: client.name, clientEmail: client.email, serviceId: consult.id, masterId: masterRows[0].id,
    startsAt: consultAt, endsAt: new Date(consultAt.getTime() + consult.durationMin * 60_000), status: "completed", price: consult.price,
    paymentStatus: "paid", paymentMethod: "card",
  });
  await db.insert(walletTransactions).values({ id: uuid(), userId: client.id, amount: 2000, kind: "topup", description: "Поповнення гаманця карткою" });

  await db
    .insert(promoCodes)
    .values({ id: randomUUID(), code: "WELCOME10", kind: "percent", value: 10, maxUses: 100 })
    .onConflictDoNothing();
  await db.insert(partners).values(demoPartner);
  await db.insert(products).values(demoProducts.map((p) => ({ ...p, partnerId: demoPartner.id, partnerUrl: "" })));
  console.log("Seed completed");
}

main().then(() => process.exit(0));
