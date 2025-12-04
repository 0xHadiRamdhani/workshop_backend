import { Elysia } from "elysia";
import { JwtPayload } from "../types";
import { createJwtConfig } from "../utils/auth";

export const authMiddleware = (roles?: string[]) => {
    return new Elysia()
        .use(createJwtConfig())
        .derive(async ({ jwt, cookie: { auth }, set }) => {
            // Check if auth cookie exists
            if (!auth?.value) {
                set.status = 401;
                throw new Error("Unauthorized: No authentication token provided");
            }

            try {
                // Verify JWT token
                const token = auth.value;
                if (typeof token !== 'string') {
                    set.status = 401;
                    throw new Error("Unauthorized: Invalid token format");
                }

                const payload = await jwt.verify(token);

                if (!payload) {
                    set.status = 401;
                    throw new Error("Unauthorized: Invalid or expired token");
                }

                // Check role if specified
                if (roles && roles.length > 0) {
                    const userRole = (payload as any).role;
                    if (!roles.includes(userRole)) {
                        set.status = 403;
                        throw new Error("Forbidden: Insufficient permissions");
                    }
                }

                return {
                    user: {
                        userId: (payload as any).userId,
                        username: (payload as any).username,
                        role: (payload as any).role,
                        iat: (payload as any).iat,
                        exp: (payload as any).exp,
                    } as JwtPayload,
                };
            } catch (error) {
                set.status = 401;
                throw new Error("Unauthorized: Invalid token");
            }
        });
};