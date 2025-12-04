import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

export const vehicles = sqliteTable("vehicles", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    plateNumber: text("plate_number").notNull().unique(),
    model: text("model").notNull(),
    ownerName: text("owner_name").notNull(),
    phoneNumber: text("phone_number"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
});

export type Vehicle = typeof vehicles.$inferSelect;
export type NewVehicle = typeof vehicles.$inferInsert;

export const insertVehicleSchema = createInsertSchema(vehicles, {
    plateNumber: z.string().min(3).max(20),
    model: z.string().min(1).max(100),
    ownerName: z.string().min(1).max(100),
    phoneNumber: z.string().max(20).optional(),
});

export const selectVehicleSchema = createSelectSchema(vehicles);