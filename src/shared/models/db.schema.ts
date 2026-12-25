import { relations, sql } from "drizzle-orm";
import { bigint, boolean, check, customType, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import type { ICertificate, Diploma } from "@/shared/interfaces";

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

export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

export const actionLimits = pgTable("action_limits", {
  key: text("key").primaryKey(),
  windowStart: bigint("window_start", { mode: "number" }).notNull(),
  count: integer("count").notNull(),
});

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
  category: text("category").notNull().default("Classic"),
  durationMin: integer("duration_min").notNull(),
  price: integer("price").notNull(),
  active: boolean("active").notNull().default(true),
  tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
});

export const locations = pgTable("locations", {
  id: text("id").primaryKey(),
  city: text("city").notNull(),
  address: text("address").notNull(),
  phone: text("phone").notNull().default(""),
  hours: text("hours").notNull().default("09:00–21:00"),
  sort: integer("sort").notNull().default(0),
});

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
  certificates: jsonb("certificates").$type<ICertificate[]>().notNull().default([]),
  hasPhoto: boolean("has_photo").notNull().default(false),
  userId: text("user_id")
    .unique()
    .references(() => user.id, { onDelete: "set null" }),
});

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

export const masterTimeOff = pgTable("master_time_off", {
  id: text("id").primaryKey(),
  masterId: text("master_id").notNull().references(() => masters.id, { onDelete: "cascade" }),
  fromDate: text("from_date").notNull(),
  toDate: text("to_date").notNull(),
  reason: text("reason", { enum: ["vacation", "sick", "other"] }).notNull().default("vacation"),
  createdAt: createdAt(),
}, (t) => [
  index("master_time_off_master").on(t.masterId, t.toDate),
  check("master_time_off_order", sql`${t.fromDate} <= ${t.toDate}`),
]);

export const masterRates = pgTable("master_rates", {
  masterId: text("master_id").notNull().references(() => masters.id, { onDelete: "cascade" }),
  fromMonth: text("from_month").notNull(),
  percent: integer("percent").notNull(),
}, (t) => [
  primaryKey({ columns: [t.masterId, t.fromMonth] }),
  check("master_rates_percent_range", sql`${t.percent} between 0 and 100`),
]);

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
  promoDiscount: integer("promo_discount").notNull().default(0),
  notes: text("notes"),
  paymentStatus: text("payment_status", { enum: ["unpaid", "paid", "refunded"] }).notNull().default("unpaid"),
  paymentMethod: text("payment_method", { enum: ["onsite", "wallet", "card", "package"] }).notNull().default("onsite"),
  clientPackageId: text("client_package_id"),
  cancelledAt: timestamp("cancelled_at", { mode: "date" }),
  lateCancel: boolean("late_cancel").notNull().default(false),
  arrivedLate: boolean("arrived_late").notNull().default(false),
  createdAt: createdAt(),
});

export const visitNotes = pgTable("visit_notes", {
  appointmentId: text("appointment_id").primaryKey().references(() => appointments.id, { onDelete: "cascade" }),
  clientId: text("client_id").notNull(),
  masterId: text("master_id").notNull().references(() => masters.id, { onDelete: "cascade" }),
  work: text("work"),
  attention: text("attention"),
  advice: text("advice"),
  updatedAt: updatedAt(),
}, (t) => [index("visit_notes_client").on(t.clientId, t.masterId)]);

export const walletTransactions = pgTable("wallet_transactions", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  amount: integer("amount").notNull(),
  kind: text("kind", { enum: ["topup", "payment", "refund", "penalty", "purchase", "bonus", "payout", "writeoff"] }).notNull(),
  description: text("description").notNull(),
  appointmentId: text("appointment_id"),
  createdAt: createdAt(),
});

export const payments = pgTable("payments", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  purpose: text("purpose", { enum: ["topup", "appointment", "package", "support", "order", "certificate"] }).notNull(),
  refId: text("ref_id"),
  amount: integer("amount").notNull(),
  status: text("status", { enum: ["pending", "paid", "failed", "cancelled"] }).notNull().default("pending"),
  provider: text("provider").notNull().default("test"),
  providerRef: text("provider_ref"),
  pageUrl: text("page_url"),
  cardMask: text("card_mask"),
  failureReason: text("failure_reason"),
  attempts: integer("attempts").notNull().default(0),
  seal: text("seal"),
  createdAt: createdAt(),
  paidAt: timestamp("paid_at", { mode: "date" }),
}, (t) => [
  uniqueIndex("payments_provider_ref_once").on(t.provider, t.providerRef),
  check("payments_amount_positive", sql`${t.amount} > 0`),
]);

export const giftCertificates = pgTable("gift_certificates", {
  id: text("id").primaryKey(),
  buyerId: text("buyer_id").notNull(),
  amount: integer("amount").notNull(),
  status: text("status", { enum: ["awaiting_payment", "active", "redeemed", "cancelled"] }).notNull().default("awaiting_payment"),
  codeHash: text("code_hash").notNull().unique("gift_certificates_code_hash_key"),
  code: text("code").notNull(),
  recipient: text("recipient"),
  message: text("message"),
  design: text("design", { enum: ["stones", "waves", "leaves"] }).notNull().default("stones"),
  redeemedBy: text("redeemed_by"),
  redeemedAt: timestamp("redeemed_at", { mode: "date" }),
  createdAt: createdAt(),
}, (t) => [
  index("gift_certificates_buyer").on(t.buyerId),
  check("gift_certificates_amount_positive", sql`${t.amount} > 0`),
]);

export const referralCodes = pgTable("referral_codes", {
  userId: text("user_id").primaryKey(),
  code: text("code").notNull().unique("referral_codes_code_key"),
  createdAt: createdAt(),
});

export const referrals = pgTable("referrals", {
  invitedId: text("invited_id").primaryKey(),
  inviterId: text("inviter_id").notNull(),
  rewardedAt: timestamp("rewarded_at", { mode: "date" }),
  createdAt: createdAt(),
}, (t) => [index("referrals_inviter").on(t.inviterId)]);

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

export const clientPreferences = pgTable("client_preferences", {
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
  masterId: text("master_id").references(() => masters.id, { onDelete: "cascade" }),
  role: text("role", { enum: ["staff", "support"] }).notNull().default("staff"),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { mode: "date" }).notNull(),
  acceptedAt: timestamp("accepted_at", { mode: "date" }),
  createdAt: createdAt(),
});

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
  body: text("body").notNull(),
  readAt: timestamp("read_at", { mode: "date" }),
  createdAt: createdAt(),
});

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

export const habits = pgTable("habits", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  title: text("title").notNull(),
  template: text("template"),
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

export const partners = pgTable("partners", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  website: text("website").notNull().default(""),
  isOfficial: boolean("is_official").notNull().default(false),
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

export const telegramLinks = pgTable("telegram_links", {
  userId: text("user_id").primaryKey(),
  chatId: text("chat_id").notNull().unique(),
  username: text("username").notNull().default(""),
  remindVisits: boolean("remind_visits").notNull().default(true),
  remindToBook: boolean("remind_to_book").notNull().default(true),
  locale: text("locale").notNull().default("en"),
  createdAt: createdAt(),
});

export const telegramLinkTokens = pgTable("telegram_link_tokens", {
  tokenHash: text("token_hash").primaryKey(),
  userId: text("user_id").notNull(),
  expiresAt: timestamp("expires_at", { mode: "date" }).notNull(),
});

export const reminderLog = pgTable("reminder_log", {
  key: text("key").primaryKey(),
  createdAt: createdAt(),
});

export const autoBookings = pgTable("auto_bookings", {
  userId: text("user_id").primaryKey(),
  enabled: boolean("enabled").notNull().default(true),
  everyDays: integer("every_days").notNull(),
  timeOfDay: text("time_of_day").notNull(),
  serviceId: text("service_id")
    .notNull()
    .references(() => services.id, { onDelete: "cascade" }),
  masterId: text("master_id").references(() => masters.id, { onDelete: "set null" }),
  nextDate: text("next_date").notNull(),
  lastBookedAt: timestamp("last_booked_at", { mode: "date" }),
  lastResult: text("last_result").notNull().default(""),
  updatedAt: updatedAt(),
});

export const dashboardLayouts = pgTable("dashboard_layouts", {
  userId: text("user_id").primaryKey(),
  layout: jsonb("layout").$type<{ order: string[]; hidden: string[] }>().notNull(),
  updatedAt: updatedAt(),
});

export const appointmentRelations = relations(appointments, ({ one }) => ({
  service: one(services, { fields: [appointments.serviceId], references: [services.id] }),
  master: one(masters, { fields: [appointments.masterId], references: [masters.id] }),
}));

export type { ICertificate, Diploma };
