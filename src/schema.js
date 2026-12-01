import { isNull, relations } from "drizzle-orm";
import {
    index,
    integer,
    real,
    sqliteTable,
    text,
    uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { v7 as uuidv7 } from "uuid";
import { user } from "./auth-schema.js";

export const lists = sqliteTable("lists", {
    id: text("id")
        .primaryKey()
        .$defaultFn(() => uuidv7()),
    author: text("author")
        .notNull()
        .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description"),
    currency: text("currency").default("USD"),
    shortUrl: text("shortUrl").unique(),
    private: integer("private", { mode: "boolean" }).default(0),
    createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(
        () => new Date(),
    ),
    updatedAt: integer("updatedAt", { mode: "timestamp" })
        .$defaultFn(() => new Date())
        .$onUpdate(() => new Date()),
    spoilSurprises: integer("spoilSurprises", { mode: "boolean" }).default(0),
    type: text("type", {
        enum: ["standard", "wedding"],
    }).default("standard"),
    primaryFont: text("primaryFont"),
    secondaryFont: text("secondaryFont"),
    accentColor: text("accentColor"),
    weddingDate: text("weddingDate"),
    registryTitle: text("registryTitle"),
    weddingSections: text("weddingSections", { mode: "json" }),
    weddingConfigVersion: integer("weddingConfigVersion").default(1),
    publicExpiry: integer("publicExpiry", { mode: "timestamp" }),
});

export const weddingListPurchases = sqliteTable(
    "wedding_list_purchases",
    {
        orderId: text("order_id").primaryKey(),
        listId: text("list_id").references(() => lists.id, {
            onDelete: "set null",
        }),
        customerId: text("customer_id").notNull(),
        paidAt: integer("paid_at", { mode: "timestamp" }).notNull(),
        startsAt: integer("starts_at", { mode: "timestamp" }).notNull(),
        expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
        refundedAt: integer("refunded_at", { mode: "timestamp" }),
    },
    (table) => [
        index("wedding_purchases_list_expiry").on(
            table.listId,
            table.expiresAt,
        ),
    ],
);

export const items = sqliteTable("items", {
    id: text("id")
        .primaryKey()
        .$defaultFn(() => uuidv7()),
    title: text("title").notNull(),
    description: text("description"),
    price: real("price"),
    url: text("url"),
    image: text("image"),
    imageID: text("imageID"),
    priority: text("priority"),
    displayPrice: integer("displayPrice", { mode: "boolean" }).default(1),
    allowContributions: integer("allowContributions", { mode: "boolean" })
        .notNull()
        .default(0),
    list: text("list").references(() => lists.id, { onDelete: "cascade" }),
    communityList: text("communityList").references(() => lists.id, {
        onDelete: "cascade",
    }),
    contributor: text("contributor"),
    createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(
        () => new Date(),
    ),
    updatedAt: integer("updatedAt", { mode: "timestamp" })
        .$defaultFn(() => new Date())
        .$onUpdate(() => new Date()),
});

export const fulfillments = sqliteTable(
    "fulfillments",
    {
        id: text("id")
            .primaryKey()
            .$defaultFn(() => uuidv7()),
        createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(
            () => new Date(),
        ),
        updatedAt: integer("updatedAt", { mode: "timestamp" })
            .$defaultFn(() => new Date())
            .$onUpdate(() => new Date()),
        item: text("item").references(() => items.id, { onDelete: "set null" }),
        name: text("name").notNull(),
        amount: real("amount"),
    },
    (table) => [
        index("fulfillments_item_idx").on(table.item),
        uniqueIndex("fulfillments_item_full_unique")
            .on(table.item)
            .where(isNull(table.amount)),
    ],
);

export const autofills = sqliteTable("autofills", {
    id: text("id")
        .primaryKey()
        .$defaultFn(() => uuidv7()),
    attempt: integer("attempt").notNull(),
    attemptStatus: text("attemptStatus"),
    status: text("status", {
        enum: ["processing", "failed", "completed"],
    }).default("processing"),
    autofillURL: text("autofillURL"),
    executionTime: real("executionTime"),
    outputData: text("outputData"),
    totalAttempts: integer("totalAttempts"),
    createdAt: integer("createdAt", { mode: "timestamp" }).$defaultFn(
        () => new Date(),
    ),
    updatedAt: integer("updatedAt", { mode: "timestamp" })
        .$defaultFn(() => new Date())
        .$onUpdate(() => new Date()),
});

export const cache = sqliteTable(
    "local_cache",
    {
        key: text().primaryKey(),
        value: text().notNull(),
        expiresAt: integer("expires_at").notNull(),
    },
    (table) => [index("local_cache_expiry").on(table.expiresAt)],
);

export const localImages = sqliteTable("local_images", {
    id: text().primaryKey(),
    name: text().notNull(),
    contentType: text("content_type").notNull(),
    uploaded: integer({ mode: "timestamp_ms" }).notNull(),
});

export const listRelations = relations(lists, ({ many, one }) => ({
    authorUser: one(user, {
        fields: [lists.author],
        references: [user.id],
    }),
    items: many(items, { relationName: "list" }),
    weddingPurchases: many(weddingListPurchases),
}));

export const weddingListPurchaseRelations = relations(
    weddingListPurchases,
    ({ one }) => ({
        list: one(lists, {
            fields: [weddingListPurchases.listId],
            references: [lists.id],
        }),
    }),
);

export const itemRelations = relations(items, ({ many, one }) => ({
    list: one(lists, {
        fields: [items.list],
        references: [lists.id],
        relationName: "list",
    }),
    fulfillments: many(fulfillments),
    communityList: one(lists, {
        fields: [items.communityList],
        references: [lists.id],
        relationName: "communityList",
    }),
}));

export const fulfillmentRelations = relations(fulfillments, ({ one }) => ({
    item: one(items, {
        fields: [fulfillments.item],
        references: [items.id],
    }),
}));
