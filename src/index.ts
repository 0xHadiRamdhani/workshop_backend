import { Elysia } from "elysia";
import { cors } from "@elysiajs/cors";
import { swagger } from "@elysiajs/swagger";
import { jwt } from "@elysiajs/jwt";
import { Database } from "bun:sqlite";
import { authModule } from "./modules/auth";
import { vehiclesModule } from "./modules/vehicles";
import { partsModule } from "./modules/parts";
import { servicesModule } from "./modules/services";
import { transactionsModule } from "./modules/transactions";

// Initialize database
const db = new Database("sqlite.db");
console.log("✅ Database connected");

const app = new Elysia()
  .use(cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:3000",
    credentials: true,
  }))
  .use(swagger({
    path: "/docs",
    documentation: {
      info: {
        title: "Workshop Management API",
        version: "1.0.0",
        description: "RESTful API for managing workshop operations including vehicles, parts, services, and transactions",
      },
      tags: [
        { name: "Auth", description: "Authentication endpoints" },
        { name: "Vehicles", description: "Vehicle management endpoints" },
        { name: "Parts", description: "Parts inventory endpoints" },
        { name: "Services", description: "Service management endpoints" },
        { name: "Transactions", description: "Transaction management endpoints" },
      ],
    },
  }))
  .use(jwt({
    name: "jwt",
    secret: process.env.JWT_SECRET || "your-secret-key-change-in-production",
    exp: process.env.JWT_EXPIRES_IN || "7d",
  }))
  .get("/", () => ({
    message: "Welcome to Workshop Management API",
    version: "1.0.0",
    documentation: "/docs",
  }))
  .get("/health", () => ({
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: "1.0.0",
  }))
  .use(authModule)
  .use(vehiclesModule)
  .use(partsModule)
  .use(servicesModule)
  .use(transactionsModule)
  .listen(process.env.PORT || 3000);

console.log(
  `🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`
);
console.log(`📚 API Documentation available at http://localhost:3000/docs`);
