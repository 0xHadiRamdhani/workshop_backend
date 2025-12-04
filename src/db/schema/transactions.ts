import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";
import { vehicles } from "./vehicles";
import { users } from "./users";
import { parts } from "./parts";
import { services } from "./services";

export const transactions = sqliteTable("transactions", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    vehicleId: integer("vehicle_id").notNull().references(() => vehicles.id),
    technicianId: integer("technician_id").notNull().references(() => users.id),
    date: integer("date", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
    totalCost: real("total_cost").notNull(),
    status: text("status", { enum: ["pending", "in_progress", "completed", "cancelled"] }).notNull().default("pending"),
    notes: text("notes"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
});

export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;

export const insertTransactionSchema = createInsertSchema(transactions, {
    vehicleId: z.number().int().positive(),
    technicianId: z.number().int().positive(),
    totalCost: z.number().positive(),
    status: z.enum(["pending", "in_progress", "completed", "cancelled"]),
    notes: z.string().max(1000).optional(),
});

export const selectTransactionSchema = createSelectSchema(transactions);

// Junction tables for many-to-many relationships
export const transactionParts = sqliteTable("transaction_parts", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    transactionId: integer("transaction_id").notNull().references(() => transactions.id),
    partId: integer("part_id").notNull().references(() => parts.id),
    quantity: integer("quantity").notNull(),
    unitPrice: real("unit_price").notNull(),
});

export const transactionServices = sqliteTable("transaction_services", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    transactionId: integer("transaction_id").notNull().references(() => transactions.id),
    serviceId: integer("service_id").notNull().references(() => services.id),
    price: real("price").notNull(),
});