import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool";

const CreateRuleSchema = z.object({
    name: z.string().min(2).max(120),
    service_name: z.string().min(1).max(120),
    max_p95_ms: z.number().int().positive(),
    max_error_rate_pct: z.number().min(0).max(100),
    enabled: z.boolean().optional().default(true),
});

export const alertsRouter = Router();

alertsRouter.get("/", async (_req, res) => {
    try {
        const [rulesRes, eventsRes] = await Promise.all([
            pool.query(
                `SELECT id, name, service_name, max_p95_ms, max_error_rate_pct, enabled, created_at
         FROM alert_rules
         ORDER BY id DESC`
            ),
            pool.query(
                `SELECT id, rule_id, service_name, reason, observed_p95_ms, observed_error_rate_pct, triggered_at
         FROM alert_events
         ORDER BY triggered_at DESC
         LIMIT 50`
            ),
        ]);

        res.json({
            rules: rulesRes.rows,
            events: eventsRes.rows,
        });
    } catch (err) {
        console.error("Failed to load alerts:", err);
        res.status(500).json({ error: "Failed to load alerts" });
    }
});

alertsRouter.post("/", async (req, res) => {
    const parsed = CreateRuleSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({
            error: "Invalid alert rule payload",
            details: parsed.error.flatten(),
        });
        return;
    }

    const { name, service_name, max_p95_ms, max_error_rate_pct, enabled } = parsed.data;

    try {
        const result = await pool.query(
            `INSERT INTO alert_rules (name, service_name, max_p95_ms, max_error_rate_pct, enabled)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, service_name, max_p95_ms, max_error_rate_pct, enabled, created_at`,
            [name, service_name, max_p95_ms, max_error_rate_pct, enabled]
        );

        res.status(201).json({ rule: result.rows[0] });
    } catch (err) {
        console.error("Failed to create alert rule:", err);
        res.status(500).json({ error: "Failed to create alert rule" });
    }
});
