import { drizzle } from "drizzle-orm/bun-sqlite";
import { Database as BunDatabase } from "bun:sqlite";
import * as schema from "./schema";

// Production-ready database configuration
const getDatabaseConfig = () => {
    const dbPath = process.env.DATABASE_URL || "sqlite.db";

    // Production optimizations
    const config: any = {
        path: dbPath,
    };

    // Enable WAL mode for better concurrency in production
    if (process.env.NODE_ENV === "production") {
        config.create = true;
        config.readonly = false;
    }

    return config;
};

const sqlite = new BunDatabase(getDatabaseConfig().path);

// Enable WAL mode for better performance in production
if (process.env.NODE_ENV === "production") {
    try {
        sqlite.exec("PRAGMA journal_mode = WAL");
        sqlite.exec("PRAGMA synchronous = NORMAL");
        sqlite.exec("PRAGMA cache_size = -64000"); // 64MB cache
        sqlite.exec("PRAGMA temp_store = MEMORY");
        sqlite.exec("PRAGMA mmap_size = 30000000000"); // 30GB mmap
        console.log("✅ SQLite production optimizations enabled");
    } catch (error) {
        console.warn("⚠️  Could not enable SQLite optimizations:", error);
    }
}

export const db = drizzle(sqlite, { schema });

export type Database = typeof db;