import fs from "fs";
import path from "path";
import { pool } from "./pool";

async function migrate() {
    const candidates = [
        path.join(__dirname, "schema.sql"),
        path.join(process.cwd(), "src", "db", "schema.sql"),
    ];

    const schemaPath = candidates.find((p) => fs.existsSync(p));
    if (!schemaPath) {
        throw new Error("Could not locate schema.sql");
    }

    const sql = fs.readFileSync(schemaPath, "utf8");
    await pool.query(sql);

    const existingRule = await pool.query("SELECT id FROM alert_rules LIMIT 1");
    if (existingRule.rowCount === 0) {
        await pool.query(
            `INSERT INTO alert_rules (name, service_name, max_p95_ms, max_error_rate_pct, enabled)
       VALUES
         ('Payment Latency Guard', 'payment-service', 800, 5.00, TRUE),
         ('Checkout Error Guard', 'order-service', 600, 3.00, TRUE)`
        );
    }

    console.log("TraceLens database migration completed.");
}

migrate()
    .catch((err) => {
        console.error("Migration failed:", err);
        process.exitCode = 1;
    })
    .finally(async () => {
        await pool.end();
    });
