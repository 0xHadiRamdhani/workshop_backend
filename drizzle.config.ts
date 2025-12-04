import type { Config } from "drizzle-kit";

const config: Config = {
    schema: "./src/db/schema/*",
    out: "./drizzle",
    dialect: "sqlite",
    dbCredentials: {
        url: "./sqlite.db",
    },
};

export default config;