import { relations, sql } from "drizzle-orm";
import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { nanoid } from "nanoid";

/* ------------------------------------------------------------------ */
/* Enums                                                              */
/* ------------------------------------------------------------------ */

export const roleEnum = pgEnum("Role", ["user", "admin"]);
export const cartStatusEnum = pgEnum("CartStatus", ["no_vendido", "vendido"]);
export const purchaseTypeEnum = pgEnum("PurchaseType", ["producto", "gasto"]);

/* ------------------------------------------------------------------ */
/* Better Auth tables                                                 */
/* ------------------------------------------------------------------ */

export const users = pgTable(
  "user",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    emailVerified: boolean("emailVerified").notNull().default(false),
    image: text("image"),
    phoneNumber: text("phoneNumber"),
    createdAt: timestamp("createdAt", { precision: 3, mode: "date" })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updatedAt", { precision: 3, mode: "date" })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    role: roleEnum("role").notNull().default("user"),
    isSuperAdmin: boolean("isSuperAdmin").notNull().default(false),
    twoFactorEnabled: boolean("twoFactorEnabled").notNull().default(false),
    banned: boolean("banned").notNull().default(false),
    banReason: text("banReason"),
    banExpires: timestamp("banExpires", { precision: 3, mode: "date" }),
  },
  (table) => [uniqueIndex("user_email_key").on(table.email)],
);

export const twoFactorAuth = pgTable(
  "twoFactor",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => nanoid()),
    secret: text("secret").notNull(),
    backupCodes: text("backupCodes").notNull(),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    verified: boolean("verified").default(true),
    failedVerificationCount: integer("failedVerificationCount").default(0),
    lockedUntil: timestamp("lockedUntil", { precision: 3, mode: "date" }),
  },
  (table) => [index("twoFactor_userId_idx").on(table.userId)],
);

export const activityLogs = pgTable(
  "ActivityLog",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => nanoid()),
    userId: text("userId").references(() => users.id, {
      onDelete: "set null",
    }),
    actorName: text("actorName"),
    actorEmail: text("actorEmail"),
    action: text("action").notNull(),
    entityType: text("entityType").notNull(),
    entityId: text("entityId"),
    description: text("description").notNull(),
    metadata: jsonb("metadata").$type<Record<string, unknown> | null>(),
    createdAt: timestamp("createdAt", { precision: 3, mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("ActivityLog_createdAt_idx").on(table.createdAt),
    index("ActivityLog_userId_idx").on(table.userId),
  ],
);

export const sessions = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expiresAt", { precision: 3, mode: "date" }).notNull(),
    token: text("token").notNull(),
    createdAt: timestamp("createdAt", { precision: 3, mode: "date" })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updatedAt", { precision: 3, mode: "date" })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    ipAddress: text("ipAddress"),
    userAgent: text("userAgent"),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    impersonatedBy: text("impersonatedBy"),
  },
  (table) => [
    uniqueIndex("session_token_key").on(table.token),
    index("session_userId_idx").on(table.userId),
  ],
);

export const accounts = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("accountId").notNull(),
    providerId: text("providerId").notNull(),
    userId: text("userId")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    accessToken: text("accessToken"),
    refreshToken: text("refreshToken"),
    idToken: text("idToken"),
    accessTokenExpiresAt: timestamp("accessTokenExpiresAt", {
      precision: 3,
      mode: "date",
    }),
    refreshTokenExpiresAt: timestamp("refreshTokenExpiresAt", {
      precision: 3,
      mode: "date",
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("createdAt", { precision: 3, mode: "date" })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updatedAt", { precision: 3, mode: "date" })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("account_userId_idx").on(table.userId)],
);

export const verifications = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expiresAt", { precision: 3, mode: "date" }).notNull(),
    createdAt: timestamp("createdAt", { precision: 3, mode: "date" })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updatedAt", { precision: 3, mode: "date" })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

/* ------------------------------------------------------------------ */
/* Catalog                                                            */
/* ------------------------------------------------------------------ */

export const brands = pgTable("Brand", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => nanoid()),
  name: text("name").notNull(),
});

export const models = pgTable("Model", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => nanoid()),
  name: text("name").notNull(),
  brandId: text("brandId").references(() => brands.id, {
    onDelete: "set null",
  }),
});

/* ------------------------------------------------------------------ */
/* Products                                                           */
/* ------------------------------------------------------------------ */

export const products = pgTable(
  "Product",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => nanoid()),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    model: text("model"),
    year: integer("year"),
    brand: text("brand"),
    description: text("description"),
    stock: integer("stock").notNull(),
    price: doublePrecision("price").notNull(),
    code: text("code"),
    createdAt: timestamp("createdAt", { precision: 3, mode: "date" }).defaultNow(),
    updatedAt: timestamp("updatedAt", { precision: 3, mode: "date" })
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [uniqueIndex("Product_slug_key").on(table.slug)],
);

export const establishments = pgTable("Establishment", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => nanoid()),
  name: text("name").notNull(),
  address: text("address"),
  createdAt: timestamp("createdAt", { precision: 3, mode: "date" }).defaultNow(),
  updatedAt: timestamp("updatedAt", { precision: 3, mode: "date" })
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const purchaseOrders = pgTable("PurchaseOrder", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => nanoid()),
  type: purchaseTypeEnum("type").notNull().default("producto"),
  price: doublePrecision("price").notNull(),
  salePrice: doublePrecision("salePrice"),
  previousProductPrice: doublePrecision("previousProductPrice"),
  createdProduct: boolean("createdProduct").notNull().default(false),
  amount: integer("amount").notNull(),
  description: text("description"),
  purchaseDate: date("purchaseDate", { mode: "string" })
    .notNull()
    .default(sql`CURRENT_DATE`),
  placeId: text("placeId").references(() => establishments.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("createdAt", { precision: 3, mode: "date" }).defaultNow(),
  updatedAt: timestamp("updatedAt", { precision: 3, mode: "date" })
    .defaultNow()
    .$onUpdate(() => new Date()),
  productId: text("productId").references(() => products.id, {
    onDelete: "set null",
  }),
});

export const images = pgTable(
  "Image",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => nanoid()),
    shortName: text("shortName").notNull(),
    fullName: text("fullName").notNull(),
    extension: text("extension").notNull(),
    url: text("url").notNull(),
    productId: text("productId")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    purchaseOrderId: text("purchaseOrderId").references(
      () => purchaseOrders.id,
      { onDelete: "cascade" },
    ),
  },
  (table) => [
    index("Image_productId_idx").on(table.productId),
    index("Image_purchaseOrderId_idx").on(table.purchaseOrderId),
  ],
);

export const purchaseImageRemovals = pgTable(
  "PurchaseImageRemoval",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => nanoid()),
    purchaseOrderId: text("purchaseOrderId")
      .notNull()
      .references(() => purchaseOrders.id, { onDelete: "cascade" }),
    imageId: text("imageId").notNull(),
    shortName: text("shortName").notNull(),
    fullName: text("fullName").notNull(),
    extension: text("extension").notNull(),
    url: text("url").notNull(),
    productId: text("productId")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    originalPurchaseOrderId: text("originalPurchaseOrderId").references(
      () => purchaseOrders.id,
      { onDelete: "set null" },
    ),
    createdAt: timestamp("createdAt", { precision: 3, mode: "date" }).defaultNow(),
  },
  (table) => [
    index("PurchaseImageRemoval_purchaseOrderId_idx").on(
      table.purchaseOrderId,
    ),
    uniqueIndex("PurchaseImageRemoval_purchaseOrderId_imageId_key").on(
      table.purchaseOrderId,
      table.imageId,
    ),
  ],
);

/* ------------------------------------------------------------------ */
/* Cart / sales                                                       */
/* ------------------------------------------------------------------ */

export const carts = pgTable("Cart", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => nanoid()),
  name: text("name"),
  total: doublePrecision("total").notNull().default(0),
  status: cartStatusEnum("status").notNull().default("no_vendido"),
  createdAt: timestamp("createdAt", { precision: 3, mode: "date" }).defaultNow(),
  updatedAt: timestamp("updatedAt", { precision: 3, mode: "date" })
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const productCarts = pgTable(
  "ProductCart",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => nanoid()),
    amount: integer("amount").notNull(),
    price: doublePrecision("price").notNull(),
    productId: text("productId")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    cartId: text("cartId")
      .notNull()
      .references(() => carts.id, { onDelete: "cascade" }),
    createdAt: timestamp("createdAt", { precision: 3, mode: "date" }).defaultNow(),
    updatedAt: timestamp("updatedAt", { precision: 3, mode: "date" })
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex("ProductCart_productId_cartId_key").on(
      table.productId,
      table.cartId,
    ),
    index("ProductCart_productId_idx").on(table.productId),
    index("ProductCart_cartId_idx").on(table.cartId),
  ],
);

/* ------------------------------------------------------------------ */
/* Relations (drizzle query API)                                      */
/* ------------------------------------------------------------------ */

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  accounts: many(accounts),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, { fields: [accounts.userId], references: [users.id] }),
}));

export const brandsRelations = relations(brands, ({ many }) => ({
  models: many(models),
}));

export const modelsRelations = relations(models, ({ one }) => ({
  brand: one(brands, { fields: [models.brandId], references: [brands.id] }),
}));

export const productsRelations = relations(products, ({ many }) => ({
  images: many(images),
  productCarts: many(productCarts),
  purchaseOrders: many(purchaseOrders),
}));

export const imagesRelations = relations(images, ({ one }) => ({
  product: one(products, {
    fields: [images.productId],
    references: [products.id],
  }),
}));

export const cartsRelations = relations(carts, ({ many }) => ({
  productCarts: many(productCarts),
}));

export const productCartsRelations = relations(productCarts, ({ one }) => ({
  cart: one(carts, { fields: [productCarts.cartId], references: [carts.id] }),
  product: one(products, {
    fields: [productCarts.productId],
    references: [products.id],
  }),
}));

export const purchaseOrdersRelations = relations(purchaseOrders, ({ one }) => ({
  product: one(products, {
    fields: [purchaseOrders.productId],
    references: [products.id],
  }),
  place: one(establishments, {
    fields: [purchaseOrders.placeId],
    references: [establishments.id],
  }),
}));

export const establishmentsRelations = relations(establishments, ({ many }) => ({
  purchaseOrders: many(purchaseOrders),
}));

/* ------------------------------------------------------------------ */
/* Inferred row types                                                 */
/* ------------------------------------------------------------------ */

export type UserRow = typeof users.$inferSelect;
export type SessionRow = typeof sessions.$inferSelect;
export type BrandRow = typeof brands.$inferSelect;
export type ModelRow = typeof models.$inferSelect;
export type ProductRow = typeof products.$inferSelect;
export type ImageRow = typeof images.$inferSelect;
export type CartStatus = (typeof cartStatusEnum.enumValues)[number];
export type CartRow = typeof carts.$inferSelect;
export type ProductCartRow = typeof productCarts.$inferSelect;
export type PurchaseType = (typeof purchaseTypeEnum.enumValues)[number];
export type EstablishmentRow = typeof establishments.$inferSelect;
export type PurchaseOrderRow = typeof purchaseOrders.$inferSelect;
