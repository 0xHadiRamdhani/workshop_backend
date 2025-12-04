import { Elysia } from "elysia";
import { db } from "../../db";
import {
    transactions,
    parts,
    services,
    transactionParts,
    transactionServices,
    vehicles,
    users
} from "../../db/schema";
import { successResponse, errorResponse } from "../../utils/response";
import { authMiddleware } from "../../middleware/auth";
import { eq, desc } from "drizzle-orm";

export const transactionsModule = new Elysia({ prefix: "/transactions" })
    .use(authMiddleware())
    .get("/", async ({ query, set }) => {
        try {
            const { page = "1", limit = "10" } = query as {
                page?: string;
                limit?: string;
            };

            const pageNum = parseInt(page);
            const limitNum = parseInt(limit);
            const offset = (pageNum - 1) * limitNum;

            // Get all transactions with basic info
            const allTransactions = await db.select().from(transactions)
                .orderBy(desc(transactions.createdAt))
                .limit(limitNum)
                .offset(offset);

            const total = await db.select().from(transactions);

            return successResponse({
                transactions: allTransactions,
                pagination: {
                    total: total.length,
                    page: pageNum,
                    limit: limitNum,
                    totalPages: Math.ceil(total.length / limitNum),
                },
            });
        } catch (error) {
            set.status = 500;
            return errorResponse("Failed to fetch transactions", error instanceof Error ? error.message : "Unknown error");
        }
    })
    .get("/:id", async ({ params, set }) => {
        try {
            const { id } = params;

            // Get transaction
            const transactionData = await db.select().from(transactions)
                .where(eq(transactions.id, parseInt(id)))
                .limit(1);

            if (transactionData.length === 0) {
                set.status = 404;
                return errorResponse("Transaction not found");
            }

            return successResponse(transactionData[0]);
        } catch (error) {
            set.status = 500;
            return errorResponse("Failed to fetch transaction", error instanceof Error ? error.message : "Unknown error");
        }
    })
    .post("/", async ({ body, set }) => {
        try {
            const {
                vehicleId,
                technicianId,
                parts: partsList,
                services: servicesList,
                notes,
            } = body as {
                vehicleId: number;
                technicianId: number;
                parts?: Array<{ partId: number; quantity: number }>;
                services?: Array<{ serviceId: number }>;
                notes?: string;
            };

            // Validate vehicle and technician exist
            const vehicle = await db.select().from(vehicles).where(eq(vehicles.id, vehicleId)).limit(1);
            const technician = await db.select().from(users).where(eq(users.id, technicianId)).limit(1);

            if (vehicle.length === 0) {
                set.status = 400;
                return errorResponse("Vehicle not found");
            }

            if (technician.length === 0) {
                set.status = 400;
                return errorResponse("Technician not found");
            }

            // Calculate total cost
            let totalCost = 0;

            // Calculate parts cost and check stock
            if (partsList && partsList.length > 0) {
                for (const partItem of partsList) {
                    const part = await db.select().from(parts).where(eq(parts.id, partItem.partId)).limit(1);

                    if (part.length === 0) {
                        set.status = 400;
                        return errorResponse(`Part with ID ${partItem.partId} not found`);
                    }

                    if (part[0].stockQuantity < partItem.quantity) {
                        set.status = 400;
                        return errorResponse(`Insufficient stock for part ${part[0].name}. Available: ${part[0].stockQuantity}, Requested: ${partItem.quantity}`);
                    }

                    totalCost += part[0].price * partItem.quantity;
                }
            }

            // Calculate services cost
            if (servicesList && servicesList.length > 0) {
                for (const serviceItem of servicesList) {
                    const service = await db.select().from(services).where(eq(services.id, serviceItem.serviceId)).limit(1);

                    if (service.length === 0) {
                        set.status = 400;
                        return errorResponse(`Service with ID ${serviceItem.serviceId} not found`);
                    }

                    totalCost += service[0].basePrice;
                }
            }

            // Create transaction
            const newTransaction = await db.insert(transactions).values({
                vehicleId,
                technicianId,
                totalCost,
                notes,
            }).returning();

            // Add parts to transaction and update stock
            if (partsList && partsList.length > 0) {
                for (const partItem of partsList) {
                    const part = await db.select().from(parts).where(eq(parts.id, partItem.partId)).limit(1);

                    // Add to transaction_parts
                    await db.insert(transactionParts).values({
                        transactionId: newTransaction[0].id,
                        partId: partItem.partId,
                        quantity: partItem.quantity,
                        unitPrice: part[0].price,
                    });

                    // Update stock
                    await db.update(parts)
                        .set({ stockQuantity: part[0].stockQuantity - partItem.quantity })
                        .where(eq(parts.id, partItem.partId));
                }
            }

            // Add services to transaction
            if (servicesList && servicesList.length > 0) {
                for (const serviceItem of servicesList) {
                    const service = await db.select().from(services).where(eq(services.id, serviceItem.serviceId)).limit(1);

                    await db.insert(transactionServices).values({
                        transactionId: newTransaction[0].id,
                        serviceId: serviceItem.serviceId,
                        price: service[0].basePrice,
                    });
                }
            }

            return successResponse(newTransaction[0], "Transaction created successfully");
        } catch (error) {
            set.status = 400;
            return errorResponse("Failed to create transaction", error instanceof Error ? error.message : "Unknown error");
        }
    })
    .put("/:id/status", async ({ params, body, set }) => {
        try {
            const { id } = params;
            const { status } = body as { status: "pending" | "in_progress" | "completed" | "cancelled" };

            // Validate status
            const validStatuses = ["pending", "in_progress", "completed", "cancelled"];
            if (!validStatuses.includes(status)) {
                set.status = 400;
                return errorResponse("Invalid status");
            }

            // Check if transaction exists
            const existingTransaction = await db.select().from(transactions).where(eq(transactions.id, parseInt(id))).limit(1);

            if (existingTransaction.length === 0) {
                set.status = 404;
                return errorResponse("Transaction not found");
            }

            // Update status
            const updatedTransaction = await db.update(transactions)
                .set({
                    status,
                    updatedAt: new Date(),
                })
                .where(eq(transactions.id, parseInt(id)))
                .returning();

            return successResponse(updatedTransaction[0], "Transaction status updated successfully");
        } catch (error) {
            set.status = 400;
            return errorResponse("Failed to update transaction status", error instanceof Error ? error.message : "Unknown error");
        }
    });