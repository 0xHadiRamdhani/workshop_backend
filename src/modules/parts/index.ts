import { Elysia } from "elysia";
import { db } from "../../db";
import { parts, insertPartSchema } from "../../db/schema";
import { successResponse, errorResponse } from "../../utils/response";
import { authMiddleware } from "../../middleware/auth";
import { eq, like, and, desc, or, lt } from "drizzle-orm";

export const partsModule = new Elysia({ prefix: "/parts" })
    .use(authMiddleware())
    .get("/", async ({ query, set }) => {
        try {
            const { search, page = "1", limit = "10", lowStock } = query as {
                search?: string;
                page?: string;
                limit?: string;
                lowStock?: string;
            };

            const pageNum = parseInt(page);
            const limitNum = parseInt(limit);
            const offset = (pageNum - 1) * limitNum;

            // Build the base query with conditions
            let partsQuery;

            if (search && lowStock === "true") {
                partsQuery = db.select().from(parts).where(
                    and(
                        or(
                            like(parts.name, `%${search}%`),
                            like(parts.partNumber, `%${search}%`)
                        ),
                        lt(parts.stockQuantity, 10)
                    )
                );
            } else if (search) {
                partsQuery = db.select().from(parts).where(
                    or(
                        like(parts.name, `%${search}%`),
                        like(parts.partNumber, `%${search}%`)
                    )
                );
            } else if (lowStock === "true") {
                partsQuery = db.select().from(parts).where(
                    lt(parts.stockQuantity, 10)
                );
            } else {
                partsQuery = db.select().from(parts);
            }

            // Get total count
            const allParts = await partsQuery;
            const total = allParts.length;

            // Get paginated results
            const paginatedParts = await partsQuery
                .limit(limitNum)
                .offset(offset)
                .orderBy(desc(parts.createdAt));

            return successResponse({
                parts: paginatedParts,
                pagination: {
                    total,
                    page: pageNum,
                    limit: limitNum,
                    totalPages: Math.ceil(total / limitNum),
                },
            });
        } catch (error) {
            set.status = 500;
            return errorResponse("Failed to fetch parts", error instanceof Error ? error.message : "Unknown error");
        }
    })
    .get("/:id", async ({ params, set }) => {
        try {
            const { id } = params;
            const part = await db.select().from(parts).where(eq(parts.id, parseInt(id))).limit(1);

            if (part.length === 0) {
                set.status = 404;
                return errorResponse("Part not found");
            }

            return successResponse(part[0]);
        } catch (error) {
            set.status = 500;
            return errorResponse("Failed to fetch part", error instanceof Error ? error.message : "Unknown error");
        }
    })
    .post("/", async ({ body, set }) => {
        try {
            const validatedData = insertPartSchema.parse(body);

            // Check if part number already exists (if provided)
            if (validatedData.partNumber) {
                const existingPart = await db.select().from(parts).where(eq(parts.partNumber, validatedData.partNumber)).limit(1);

                if (existingPart.length > 0) {
                    set.status = 400;
                    return errorResponse("Part with this part number already exists");
                }
            }

            const newPart = await db.insert(parts).values(validatedData).returning();

            return successResponse(newPart[0], "Part created successfully");
        } catch (error) {
            set.status = 400;
            return errorResponse("Failed to create part", error instanceof Error ? error.message : "Unknown error");
        }
    }, {
        body: insertPartSchema,
    })
    .put("/:id", async ({ params, body, set }) => {
        try {
            const { id } = params;
            const validatedData = insertPartSchema.parse(body);

            // Check if part exists
            const existingPart = await db.select().from(parts).where(eq(parts.id, parseInt(id))).limit(1);

            if (existingPart.length === 0) {
                set.status = 404;
                return errorResponse("Part not found");
            }

            // Check if part number is being changed and if it conflicts with another part
            if (validatedData.partNumber && validatedData.partNumber !== existingPart[0].partNumber) {
                const partNumberConflict = await db.select().from(parts).where(
                    and(eq(parts.partNumber, validatedData.partNumber), eq(parts.id, parseInt(id)))
                ).limit(1);

                if (partNumberConflict.length > 0) {
                    set.status = 400;
                    return errorResponse("Another part with this part number already exists");
                }
            }

            const updatedPart = await db.update(parts)
                .set({
                    ...validatedData,
                    updatedAt: new Date(),
                })
                .where(eq(parts.id, parseInt(id)))
                .returning();

            return successResponse(updatedPart[0], "Part updated successfully");
        } catch (error) {
            set.status = 400;
            return errorResponse("Failed to update part", error instanceof Error ? error.message : "Unknown error");
        }
    }, {
        body: insertPartSchema,
    })
    .delete("/:id", async ({ params, set }) => {
        try {
            const { id } = params;

            // Check if part exists
            const existingPart = await db.select().from(parts).where(eq(parts.id, parseInt(id))).limit(1);

            if (existingPart.length === 0) {
                set.status = 404;
                return errorResponse("Part not found");
            }

            // Check if part is used in any transactions
            // For now, we'll allow deletion but in production you might want to implement soft delete
            // or check for existing transactions

            await db.delete(parts).where(eq(parts.id, parseInt(id)));

            return successResponse(null, "Part deleted successfully");
        } catch (error) {
            set.status = 500;
            return errorResponse("Failed to delete part", error instanceof Error ? error.message : "Unknown error");
        }
    });