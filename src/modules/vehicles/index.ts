import { Elysia } from "elysia";
import { db } from "../../db";
import { vehicles, insertVehicleSchema } from "../../db/schema";
import { successResponse, errorResponse } from "../../utils/response";
import { authMiddleware } from "../../middleware/auth";
import { eq, like, and, or } from "drizzle-orm";

export const vehiclesModule = new Elysia({ prefix: "/vehicles" })
    .use(authMiddleware())
    .get("/", async ({ query, set }) => {
        try {
            const { search, page = "1", limit = "10" } = query as { search?: string; page?: string; limit?: string };

            const pageNum = parseInt(page);
            const limitNum = parseInt(limit);
            const offset = (pageNum - 1) * limitNum;

            // Build query with search conditions
            let queryBuilder = db.select().from(vehicles);

            if (search) {
                // Use type assertion to work around drizzle-orm type inference issue
                const searchCondition = or(
                    like(vehicles.plateNumber, `%${search}%`),
                    like(vehicles.ownerName, `%${search}%`),
                    like(vehicles.model, `%${search}%`)
                );
                queryBuilder = (queryBuilder as any).where(searchCondition);
            }

            // Execute query and get results
            const allVehicles = await queryBuilder;
            const total = allVehicles.length;

            // For pagination, we need to re-execute the query with limits
            // Since we already have all results, we can slice them for pagination
            const paginatedVehicles = allVehicles.slice(offset, offset + limitNum);

            return successResponse({
                vehicles: paginatedVehicles,
                pagination: {
                    total,
                    page: pageNum,
                    limit: limitNum,
                    totalPages: Math.ceil(total / limitNum),
                },
            });
        } catch (error) {
            set.status = 500;
            return errorResponse("Failed to fetch vehicles", error instanceof Error ? error.message : "Unknown error");
        }
    })
    .get("/:id", async ({ params, set }) => {
        try {
            const { id } = params;
            const vehicle = await db.select().from(vehicles).where(eq(vehicles.id, parseInt(id))).limit(1);

            if (vehicle.length === 0) {
                set.status = 404;
                return errorResponse("Vehicle not found");
            }

            return successResponse(vehicle[0]);
        } catch (error) {
            set.status = 500;
            return errorResponse("Failed to fetch vehicle", error instanceof Error ? error.message : "Unknown error");
        }
    })
    .post("/", async ({ body, set }) => {
        try {
            const validatedData = insertVehicleSchema.parse(body);

            // Check if plate number already exists
            const existingVehicle = await db.select().from(vehicles).where(eq(vehicles.plateNumber, validatedData.plateNumber)).limit(1);

            if (existingVehicle.length > 0) {
                set.status = 400;
                return errorResponse("Vehicle with this plate number already exists");
            }

            const newVehicle = await db.insert(vehicles).values(validatedData).returning();

            return successResponse(newVehicle[0], "Vehicle created successfully");
        } catch (error) {
            set.status = 400;
            return errorResponse("Failed to create vehicle", error instanceof Error ? error.message : "Unknown error");
        }
    }, {
        body: insertVehicleSchema,
    })
    .put("/:id", async ({ params, body, set }) => {
        try {
            const { id } = params;
            const validatedData = insertVehicleSchema.parse(body);

            // Check if vehicle exists
            const existingVehicle = await db.select().from(vehicles).where(eq(vehicles.id, parseInt(id))).limit(1);

            if (existingVehicle.length === 0) {
                set.status = 404;
                return errorResponse("Vehicle not found");
            }

            // Check if plate number is being changed and if it conflicts with another vehicle
            if (validatedData.plateNumber !== existingVehicle[0].plateNumber) {
                const plateConflict = await db.select().from(vehicles).where(
                    and(eq(vehicles.plateNumber, validatedData.plateNumber), eq(vehicles.id, parseInt(id)))
                ).limit(1);

                if (plateConflict.length > 0) {
                    set.status = 400;
                    return errorResponse("Another vehicle with this plate number already exists");
                }
            }

            const updatedVehicle = await db.update(vehicles)
                .set({
                    ...validatedData,
                    updatedAt: new Date(),
                })
                .where(eq(vehicles.id, parseInt(id)))
                .returning();

            return successResponse(updatedVehicle[0], "Vehicle updated successfully");
        } catch (error) {
            set.status = 400;
            return errorResponse("Failed to update vehicle", error instanceof Error ? error.message : "Unknown error");
        }
    }, {
        body: insertVehicleSchema,
    })
    .delete("/:id", async ({ params, set }) => {
        try {
            const { id } = params;

            // Check if vehicle exists
            const existingVehicle = await db.select().from(vehicles).where(eq(vehicles.id, parseInt(id))).limit(1);

            if (existingVehicle.length === 0) {
                set.status = 404;
                return errorResponse("Vehicle not found");
            }

            // Check if vehicle has any transactions (soft delete consideration)
            // For now, we'll allow deletion but in production you might want to implement soft delete

            await db.delete(vehicles).where(eq(vehicles.id, parseInt(id)));

            return successResponse(null, "Vehicle deleted successfully");
        } catch (error) {
            set.status = 500;
            return errorResponse("Failed to delete vehicle", error instanceof Error ? error.message : "Unknown error");
        }
    });