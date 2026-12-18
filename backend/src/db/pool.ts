import dotenv from "dotenv";
import { Pool } from "pg";

dotenv.config();

const connectionString =
    process.env.DATABASE_URL ||
    "postgresql://tracelens:tracelens@localhost:5432/tracelens";

export const pool = new Pool({
    connectionString,
    max: 15,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
});

pool.on("error", (err) => {
    console.error("Unexpected PostgreSQL pool error:", err);
});
