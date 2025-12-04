import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

export const parts = sqliteTable("parts", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    price: real("price").notNull(),
    stockQuantity: integer("stock_quantity").notNull().default(0),
    partNumber: text("part_number").unique(),
    description: text("description"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
});

export type Part = typeof parts.$inferSelect;
export type NewPart = typeof parts.$inferInsert;

export const insertPartSchema = createInsertSchema(parts, {
    name: z.string().min(1).max(100),
    price: z.number().positive(),
    stockQuantity: z.number().int().min(0),
    partNumber: z.string().max(50).optional(),
    description: z.string().max(500).optional(),
});

export const selectPartSchema = createSelectSchema(parts);