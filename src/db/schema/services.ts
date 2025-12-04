import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

export const services = sqliteTable("services", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    basePrice: real("base_price").notNull(),
    duration: integer("duration").notNull(), // duration in minutes
    description: text("description"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
});

export type Service = typeof services.$inferSelect;
export type NewService = typeof services.$inferInsert;

export const insertServiceSchema = createInsertSchema(services, {
    name: z.string().min(1).max(100),
    basePrice: z.number().positive(),
    duration: z.number().int().positive(),
    description: z.string().max(500).optional(),
});

export const selectServiceSchema = createSelectSchema(services);