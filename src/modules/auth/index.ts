import { Elysia } from "elysia";
import { db } from "../../db";
import { users, insertUserSchema } from "../../db/schema";
import { hashPassword, comparePassword, createJwtConfig } from "../../utils/auth";
import { successResponse, errorResponse } from "../../utils/response";
import { eq } from "drizzle-orm";

export const authModule = new Elysia({ prefix: "/auth" })
    .use(createJwtConfig())
    .post("/register", async ({ body, set }) => {
        try {
            // Validate input
            const validatedData = insertUserSchema.parse(body);

            // Check if username already exists
            const existingUser = await db.select().from(users).where(eq(users.username, validatedData.username)).limit(1);

            if (existingUser.length > 0) {
                set.status = 400;
                return errorResponse("Username already exists");
            }

            // Hash password
            const hashedPassword = await hashPassword(validatedData.password);

            // Create user
            const newUser = await db.insert(users).values({
                ...validatedData,
                password: hashedPassword,
            }).returning();

            // Remove password from response
            const { password, ...userWithoutPassword } = newUser[0];

            return successResponse(userWithoutPassword, "User registered successfully");
        } catch (error) {
            set.status = 400;
            return errorResponse("Registration failed", error instanceof Error ? error.message : "Unknown error");
        }
    }, {
        body: insertUserSchema,
    })
    .post("/login", async ({ body, jwt, cookie: { auth }, set }) => {
        try {
            const { username, password } = body as { username: string; password: string };

            // Find user
            const user = await db.select().from(users).where(eq(users.username, username)).limit(1);

            if (user.length === 0) {
                set.status = 401;
                return errorResponse("Invalid credentials");
            }

            // Verify password
            const isValidPassword = await comparePassword(password, user[0].password);

            if (!isValidPassword) {
                set.status = 401;
                return errorResponse("Invalid credentials");
            }

            // Create JWT token
            const token = await jwt.sign({
                userId: user[0].id,
                username: user[0].username,
                role: user[0].role,
            });

            // Set cookie
            auth.set({
                value: token,
                httpOnly: true,
                maxAge: 7 * 86400, // 7 days
                path: "/",
            });

            // Remove password from response
            const { password: _, ...userWithoutPassword } = user[0];

            return successResponse({
                user: userWithoutPassword,
                token,
            }, "Login successful");
        } catch (error) {
            set.status = 400;
            return errorResponse("Login failed", error instanceof Error ? error.message : "Unknown error");
        }
    })
    .post("/logout", ({ cookie: { auth }, set }) => {
        auth.remove();
        set.status = 200;
        return successResponse(null, "Logout successful");
    });