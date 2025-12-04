import { Elysia } from "elysia";
import { db } from "../../db";
import { services, insertServiceSchema } from "../../db/schema";
import { successResponse, errorResponse } from "../../utils/response";
import { authMiddleware } from "../../middleware/auth";
import { eq, like, desc, sql } from "drizzle-orm";

export const servicesModule = new Elysia({ prefix: "/services" })
    .use(authMiddleware())
    .get("/", async ({ query: requestQuery, set }) => {
        try {
            const { search, page = "1", limit = "10" } = requestQuery as {
                search?: string;
                page?: string;
                limit?: string;
            };

            const pageNum = parseInt(page);
            const limitNum = parseInt(limit);
            const offset = (pageNum - 1) * limitNum;

            // Build the query with conditional search
            let baseQuery = db.select().from(services);

            // Apply search filter and get results in a single query
            const allServices = search
                ? await baseQuery.where(like(services.name, `%${search}%`))
                : await baseQuery;

            const total = allServices.length;

            // Apply pagination to the results
            const paginatedServices = allServices
                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                .slice(offset, offset + limitNum);

            return successResponse({
                services: paginatedServices,
                pagination: {
                    total,
                    page: pageNum,
                    limit: limitNum,
                    totalPages: Math.ceil(total / limitNum),
                },
            });
        } catch (error) {
            set.status = 500;
            return errorResponse("Failed to fetch services", error instanceof Error ? error.message : "Unknown error");
        }
    })
    .get("/:id", async ({ params, set }) => {
        try {
            const { id } = params;
            const service = await db.select().from(services).where(eq(services.id, parseInt(id))).limit(1);

            if (service.length === 0) {
                set.status = 404;
                return errorResponse("Service not found");
            }

            return successResponse(service[0]);
        } catch (error) {
            set.status = 500;
            return errorResponse("Failed to fetch service", error instanceof Error ? error.message : "Unknown error");
        }
    })
    .post("/", async ({ body, set }) => {
        try {
            const validatedData = insertServiceSchema.parse(body);

            const newService = await db.insert(services).values(validatedData).returning();

            return successResponse(newService[0], "Service created successfully");
        } catch (error) {
            set.status = 400;
            return errorResponse("Failed to create service", error instanceof Error ? error.message : "Unknown error");
        }
    }, {
        body: insertServiceSchema,
    })
    .put("/:id", async ({ params, body, set }) => {
        try {
            const { id } = params;
            const validatedData = insertServiceSchema.parse(body);

            // Check if service exists
            const existingService = await db.select().from(services).where(eq(services.id, parseInt(id))).limit(1);

            if (existingService.length === 0) {
                set.status = 404;
                return errorResponse("Service not found");
            }

            const updatedService = await db.update(services)
                .set({
                    ...validatedData,
                    updatedAt: new Date(),
                })
                .where(eq(services.id, parseInt(id)))
                .returning();

            return successResponse(updatedService[0], "Service updated successfully");
        } catch (error) {
            set.status = 400;
            return errorResponse("Failed to update service", error instanceof Error ? error.message : "Unknown error");
        }
    }, {
        body: insertServiceSchema,
    })
    .delete("/:id", async ({ params, set }) => {
        try {
            const { id } = params;

            // Check if service exists
            const existingService = await db.select().from(services).where(eq(services.id, parseInt(id))).limit(1);

            if (existingService.length === 0) {
                set.status = 404;
                return errorResponse("Service not found");
            }

            // Check if service is used in any transactions
            // For now, we'll allow deletion but in production you might want to implement soft delete
            // or check for existing transactions

            await db.delete(services).where(eq(services.id, parseInt(id)));

            return successResponse(null, "Service deleted successfully");
        } catch (error) {
            set.status = 500;
            return errorResponse("Failed to delete service", error instanceof Error ? error.message : "Unknown error");
        }
    });