import { relations, sql } from "drizzle-orm";
import { bigint, boolean, customType, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

const createdAt = () =>
  timestamp("created_at", { mode: "date" }).notNull().$defaultFn(() => new Date());
const updatedAt = () =>
  timestamp("updated_at", { mode: "date" }).notNull().$defaultFn(() => new Date());

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  phone: text("phone"),
  role: text("role", { enum: ["client", "staff", "admin", "support"] }).notNull().default("client"),
  twoFactorEnabled: boolean("two_factor_enabled").default(false),
  preferredLocationId: text("preferred_location_id"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at", { mode: "date" }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { mode: "date" }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { mode: "date" }),
  scope: text("scope"),
  password: text("password"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { mode: "date" }).notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

// Двофакторна автентифікація (TOTP). Секрет і резервні коди Better Auth зберігає зашифрованими.
export const twoFactor = pgTable("two_factor", {
  id: text("id").primaryKey(),
  secret: text("secret").notNull(),
  backupCodes: text("backup_codes").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  verified: boolean("verified").default(true),
  failedVerificationCount: integer("failed_verification_count").default(0),
  lockedUntil: timestamp("locked_until", { mode: "date" }),
});

// Ліміти частоти запитів до входу й реєстрації (Better Auth, спільні для всіх серверних інстансів).
export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

// Ліміти частоти дій застосунку (запис, оплата, повідомлення): фіксоване вікно на ключ.
export const actionLimits = pgTable("action_limits", {
  key: text("key").primaryKey(),
  windowStart: bigint("window_start", { mode: "number" }).notNull(),
  count: integer("count").notNull(),
});

// Журнал дій: хто, що і коли змінив (персонал, гроші, безпека акаунта).
export const auditLog = pgTable("audit_log", {
  id: text("id").primaryKey(),
  actorId: text("actor_id"),
  actorName: text("actor_name").notNull().default(""),
  actorRole: text("actor_role").notNull().default(""),
  action: text("action").notNull(),
  targetType: text("target_type").notNull().default(""),
  targetId: text("target_id"),
  details: jsonb("details").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: createdAt(),
});

export const services = pgTable("services", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  category: text("category").notNull().default("Класичний"),
  durationMin: integer("duration_min").notNull(),
  price: integer("price").notNull(),
  active: boolean("active").notNull().default(true),
  tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
});

// Філії центру в різних містах.
export const locations = pgTable("locations", {
  id: text("id").primaryKey(),
  city: text("city").notNull(),
  address: text("address").notNull(),
  phone: text("phone").notNull().default(""),
  hours: text("hours").notNull().default("09:00–21:00"),
  sort: integer("sort").notNull().default(0),
});

export type Certificate = { title: string; issuer: string; year: number };
export type Diploma = { title: string; institution: string; year: number } | null;

export const masters = pgTable("masters", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  specialty: text("specialty").notNull(),
  active: boolean("active").notNull().default(true),
  locationId: text("location_id").references(() => locations.id, { onDelete: "set null" }),
  bio: text("bio").notNull().default(""),
  experienceYears: integer("experience_years").notNull().default(0),
  painFocus: text("pain_focus").array().notNull().default(sql`'{}'::text[]`),
  education: text("education").notNull().default(""),
  diploma: jsonb("diploma").$type<Diploma>(),
  certificates: jsonb("certificates").$type<Certificate[]>().notNull().default([]),
  hasPhoto: boolean("has_photo").notNull().default(false),
  userId: text("user_id")
    .unique()
    .references(() => user.id, { onDelete: "set null" }),
});

// Фото майстра (до 300 КБ, JPEG/PNG/WebP), щоб не залежати від стороннього сховища.
export const masterPhotos = pgTable("master_photos", {
  masterId: text("master_id")
    .primaryKey()
    .references(() => masters.id, { onDelete: "cascade" }),
  mime: text("mime").notNull(),
  data: bytea("data").notNull(),
  updatedAt: updatedAt(),
});

export const masterServices = pgTable(
  "master_services",
  {
    masterId: text("master_id").notNull().references(() => masters.id, { onDelete: "cascade" }),
    serviceId: text("service_id").notNull().references(() => services.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.masterId, t.serviceId] })],
);

export const masterSchedules = pgTable(
  "master_schedules",
  {
    masterId: text("master_id").notNull().references(() => masters.id, { onDelete: "cascade" }),
    weekday: integer("weekday").notNull(),
    startMin: integer("start_min").notNull(),
    endMin: integer("end_min").notNull(),
  },
  (t) => [primaryKey({ columns: [t.masterId, t.weekday] })],
);

export const appointments = pgTable("appointments", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  clientName: text("client_name").notNull(),
  clientEmail: text("client_email").notNull(),
  serviceId: text("service_id").notNull().references(() => services.id),
  masterId: text("master_id").notNull().references(() => masters.id),
  startsAt: timestamp("starts_at", { mode: "date" }).notNull(),
  endsAt: timestamp("ends_at", { mode: "date" }).notNull(),
  status: text("status", { enum: ["pending", "confirmed", "completed", "cancelled", "no_show"] })
    .notNull()
    .default("pending"),
  price: integer("price").notNull(),
  discountPercent: integer("discount_percent").notNull().default(0),
  promoCode: text("promo_code"),
  notes: text("notes"),
  paymentStatus: text("payment_status", { enum: ["unpaid", "paid", "refunded"] }).notNull().default("unpaid"),
  paymentMethod: text("payment_method", { enum: ["onsite", "wallet", "card", "package"] }).notNull().default("onsite"),
  clientPackageId: text("client_package_id"),
  cancelledAt: timestamp("cancelled_at", { mode: "date" }),
  lateCancel: boolean("late_cancel").notNull().default(false),
  arrivedLate: boolean("arrived_late").notNull().default(false),
  createdAt: createdAt(),
});

// Гаманець: баланс = сума всіх операцій користувача (поповнення +, оплати й штрафи −).
export const walletTransactions = pgTable("wallet_transactions", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  amount: integer("amount").notNull(),
  kind: text("kind", { enum: ["topup", "payment", "refund", "penalty", "purchase", "bonus"] }).notNull(),
  description: text("description").notNull(),
  appointmentId: text("appointment_id"),
  createdAt: createdAt(),
});

// Онлайн-платежі карткою через провайдера (зараз симуляція, пізніше monobank).
export const payments = pgTable("payments", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  purpose: text("purpose", { enum: ["topup", "appointment", "package", "support", "order"] }).notNull(),
  refId: text("ref_id"),
  amount: integer("amount").notNull(),
  status: text("status", { enum: ["pending", "paid", "failed", "cancelled"] }).notNull().default("pending"),
  provider: text("provider").notNull().default("mock"),
  createdAt: createdAt(),
  paidAt: timestamp("paid_at", { mode: "date" }),
});

// Пакети (курси) процедур зі знижкою.
export const packages = pgTable("packages", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  tagline: text("tagline").notNull().default(""),
  price: integer("price").notNull(),
  validDays: integer("valid_days").notNull(),
  supportDays: integer("support_days").notNull().default(0),
  includesPlan: boolean("includes_plan").notNull().default(false),
  highlight: boolean("highlight").notNull().default(false),
  sort: integer("sort").notNull().default(0),
  active: boolean("active").notNull().default(true),
});

export const packageItems = pgTable(
  "package_items",
  {
    packageId: text("package_id").notNull().references(() => packages.id, { onDelete: "cascade" }),
    serviceId: text("service_id").notNull().references(() => services.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull(),
  },
  (t) => [primaryKey({ columns: [t.packageId, t.serviceId] })],
);

export const clientPackages = pgTable("client_packages", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  packageId: text("package_id").notNull().references(() => packages.id),
  purchasedAt: createdAt(),
  expiresAt: timestamp("expires_at", { mode: "date" }).notNull(),
});

export const clientPackageCredits = pgTable(
  "client_package_credits",
  {
    clientPackageId: text("client_package_id").notNull().references(() => clientPackages.id, { onDelete: "cascade" }),
    serviceId: text("service_id").notNull().references(() => services.id),
    total: integer("total").notNull(),
    used: integer("used").notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.clientPackageId, t.serviceId] })],
);

// Платні доступи на період: підтримка, відстеження самопочуття.
export const subscriptions = pgTable("subscriptions", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  kind: text("kind", { enum: ["support", "tracking"] }).notNull(),
  validUntil: timestamp("valid_until", { mode: "date" }).notNull(),
  createdAt: createdAt(),
});

export const notifications = pgTable("notifications", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull().default(""),
  read: boolean("read").notNull().default(false),
  createdAt: createdAt(),
});

// Відповіді клієнта в онбордингу: з них будуються рекомендації та нагадування.
export const clientPreferences = pgTable("client_preferences", {
  // Без зовнішнього ключа: клієнти, що входять через Clerk, не мають рядка в таблиці user.
  userId: text("user_id").primaryKey(),
  goals: text("goals").array().notNull().default(sql`'{}'::text[]`),
  intensity: text("intensity", { enum: ["soft", "medium", "strong"] }).notNull(),
  frequencyDays: integer("frequency_days").notNull(),
  timeOfDay: text("time_of_day", { enum: ["morning", "day", "evening"] }).notNull(),
  reminders: boolean("reminders").notNull().default(true),
  updatedAt: updatedAt(),
});

export const waitlist = pgTable("waitlist", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  serviceId: text("service_id").notNull().references(() => services.id, { onDelete: "cascade" }),
  masterId: text("master_id").notNull().references(() => masters.id, { onDelete: "cascade" }),
  date: text("date").notNull(),
  notified: boolean("notified").notNull().default(false),
  createdAt: createdAt(),
});

export const promoCodes = pgTable("promo_codes", {
  id: text("id").primaryKey(),
  code: text("code").notNull().unique(),
  kind: text("kind", { enum: ["percent", "fixed"] }).notNull(),
  value: integer("value").notNull(),
  expiresAt: timestamp("expires_at", { mode: "date" }),
  maxUses: integer("max_uses"),
  usedCount: integer("used_count").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

export const reviews = pgTable("reviews", {
  id: text("id").primaryKey(),
  appointmentId: text("appointment_id").notNull().unique().references(() => appointments.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull(),
  masterId: text("master_id").notNull().references(() => masters.id),
  rating: integer("rating").notNull(),
  comment: text("comment"),
  createdAt: createdAt(),
});

export const staffInvites = pgTable("staff_invites", {
  id: text("id").primaryKey(),
  email: text("email").notNull(),
  // Для запрошення в підтримку майстра немає.
  masterId: text("master_id").references(() => masters.id, { onDelete: "cascade" }),
  role: text("role", { enum: ["staff", "support"] }).notNull().default("staff"),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { mode: "date" }).notNull(),
  acceptedAt: timestamp("accepted_at", { mode: "date" }),
  createdAt: createdAt(),
});

// Чат: клієнт ↔ майстер (платний доступ) і клієнт ↔ підтримка (3 дні безкоштовно, далі платно або в пакеті).
export const conversations = pgTable("conversations", {
  id: text("id").primaryKey(),
  clientId: text("client_id").notNull(),
  kind: text("kind", { enum: ["master", "support"] }).notNull(),
  masterId: text("master_id").references(() => masters.id, { onDelete: "cascade" }),
  lastMessageAt: timestamp("last_message_at", { mode: "date" }),
  createdAt: createdAt(),
});

export const messages = pgTable("messages", {
  id: text("id").primaryKey(),
  conversationId: text("conversation_id")
    .notNull()
    .references(() => conversations.id, { onDelete: "cascade" }),
  senderId: text("sender_id").notNull(),
  senderRole: text("sender_role").notNull(),
  senderName: text("sender_name").notNull(),
  // Текст зашифровано AES-256-GCM: у листуванні часто є дані про здоров'я.
  body: text("body").notNull(),
  readAt: timestamp("read_at", { mode: "date" }),
  createdAt: createdAt(),
});

// Оцінка клієнта майстром після візиту: структуровані критерії без вільного тексту.
export const clientRatings = pgTable("client_ratings", {
  id: text("id").primaryKey(),
  appointmentId: text("appointment_id")
    .notNull()
    .unique()
    .references(() => appointments.id, { onDelete: "cascade" }),
  clientId: text("client_id").notNull(),
  masterId: text("master_id").notNull(),
  raterId: text("rater_id").notNull(),
  punctuality: integer("punctuality").notNull(),
  politeness: integer("politeness").notNull(),
  followsAdvice: integer("follows_advice").notNull(),
  tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
  createdAt: createdAt(),
});

// Щоденні звички (йога, розтяжка, правила після масажу) і відмітки виконання.
export const habits = pgTable("habits", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  template: text("template"),
  /** Остання дата звички (для тимчасових правил після масажу); null — без кінця. */
  endDate: text("end_date"),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
});

export const habitCheckins = pgTable(
  "habit_checkins",
  {
    habitId: text("habit_id")
      .notNull()
      .references(() => habits.id, { onDelete: "cascade" }),
    userId: text("user_id").notNull(),
    date: text("date").notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.habitId, t.date] })],
);

// Нагороди за серію днів: кожна віха видається користувачу один раз.
export const habitRewards = pgTable(
  "habit_rewards",
  {
    userId: text("user_id").notNull(),
    milestone: integer("milestone").notNull(),
    amount: integer("amount").notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.milestone] })],
);

// Партнери-постачальники й товари (масла, свічки, одяг, приладдя для самомасажу).
export const partners = pgTable("partners", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  website: text("website").notNull().default(""),
  /** Показувати на головній як офіційного партнера (лише за реальною угодою). */
  isOfficial: boolean("is_official").notNull().default(false),
  /** Демо-дані: на сайті позначаються «демо». */
  demo: boolean("demo").notNull().default(false),
});

export const products = pgTable("products", {
  id: text("id").primaryKey(),
  partnerId: text("partner_id")
    .notNull()
    .references(() => partners.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  category: text("category", { enum: ["oil", "candle", "clothing", "self_massage", "care"] }).notNull(),
  description: text("description").notNull().default(""),
  price: integer("price").notNull(),
  stock: integer("stock").notNull().default(0),
  partnerUrl: text("partner_url").notNull().default(""),
  /** Відкритий список: що саме використовують майстри на сеансах. */
  usedInSessions: boolean("used_in_sessions").notNull().default(false),
  usedFor: text("used_for").notNull().default(""),
  giftable: boolean("giftable").notNull().default(false),
  active: boolean("active").notNull().default(true),
});

export const orders = pgTable("orders", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  status: text("status", { enum: ["awaiting_payment", "paid", "ready", "completed", "cancelled"] }).notNull(),
  total: integer("total").notNull(),
  paidWith: text("paid_with", { enum: ["wallet", "card", "gift"] }).notNull(),
  pickupLocationId: text("pickup_location_id").references(() => locations.id),
  giftMilestone: integer("gift_milestone"),
  createdAt: createdAt(),
}, (t) => [uniqueIndex("orders_gift_once").on(t.userId, t.giftMilestone)]);

export const orderItems = pgTable(
  "order_items",
  {
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: text("product_id")
      .notNull()
      .references(() => products.id),
    quantity: integer("quantity").notNull(),
    price: integer("price").notNull(),
  },
  (t) => [primaryKey({ columns: [t.orderId, t.productId] })],
);

// Telegram: прив'язка акаунта до чату, одноразові токени для deep-link і журнал надісланих нагадувань.
export const telegramLinks = pgTable("telegram_links", {
  userId: text("user_id").primaryKey(),
  chatId: text("chat_id").notNull().unique(),
  username: text("username").notNull().default(""),
  remindVisits: boolean("remind_visits").notNull().default(true),
  remindToBook: boolean("remind_to_book").notNull().default(true),
  createdAt: createdAt(),
});

export const telegramLinkTokens = pgTable("telegram_link_tokens", {
  /** SHA-256 від токена: сам токен у базі не зберігається. */
  tokenHash: text("token_hash").primaryKey(),
  userId: text("user_id").notNull(),
  expiresAt: timestamp("expires_at", { mode: "date" }).notNull(),
});

/** Ключ нагадування (наприклад visit:<id>) вставляється один раз: так нагадування не дублюються. */
export const reminderLog = pgTable("reminder_log", {
  key: text("key").primaryKey(),
  createdAt: createdAt(),
});

export const autoBookings = pgTable("auto_bookings", {
  userId: text("user_id").primaryKey(),
  enabled: boolean("enabled").notNull().default(true),
  everyDays: integer("every_days").notNull(),
  /** Бажаний час «HH:MM». */
  timeOfDay: text("time_of_day").notNull(),
  serviceId: text("service_id")
    .notNull()
    .references(() => services.id, { onDelete: "cascade" }),
  /** Порожньо — будь-який вільний майстер цієї послуги у вашому місті. */
  masterId: text("master_id").references(() => masters.id, { onDelete: "set null" }),
  /** Дата наступного візиту, який треба забронювати (YYYY-MM-DD, за Києвом). */
  nextDate: text("next_date").notNull(),
  lastBookedAt: timestamp("last_booked_at", { mode: "date" }),
  lastResult: text("last_result").notNull().default(""),
  updatedAt: updatedAt(),
});

// Розташування віджетів на огляді (порядок і приховані) для кожного користувача.
export const dashboardLayouts = pgTable("dashboard_layouts", {
  userId: text("user_id").primaryKey(),
  layout: jsonb("layout").$type<{ order: string[]; hidden: string[] }>().notNull(),
  updatedAt: updatedAt(),
});

export const appointmentRelations = relations(appointments, ({ one }) => ({
  service: one(services, { fields: [appointments.serviceId], references: [services.id] }),
  master: one(masters, { fields: [appointments.masterId], references: [masters.id] }),
}));
