
import { Router } from "express";
import { pool } from "../db/pool";

export const metricsRouter = Router();

metricsRouter.get("/", async (_req, res) => {
    try {
        const summaryRes = await pool.query(`
      SELECT
        COUNT(*)::int AS total_spans,
        COUNT(*) FILTER (WHERE status = 'ERROR')::int AS error_spans,
        ROUND(
          COALESCE(
            (COUNT(*) FILTER (WHERE status = 'ERROR')::numeric / NULLIF(COUNT(*), 0)) * 100,
            0
          ),
          2
        ) AS error_rate_pct,
        ROUND(COALESCE(percentile_cont(0.50) WITHIN GROUP (ORDER BY duration_ms), 0)::numeric, 2) AS p50_ms,
        ROUND(COALESCE(percentile_cont(0.95) WITHIN GROUP (ORDER BY duration_ms), 0)::numeric, 2) AS p95_ms,
        ROUND(COALESCE(percentile_cont(0.99) WITHIN GROUP (ORDER BY duration_ms), 0)::numeric, 2) AS p99_ms
      FROM spans
    `);

        const endpointsRes = await pool.query(`
      SELECT
        service_name,
        operation_name,
        COUNT(*)::int AS span_count,
        ROUND(
          COALESCE(
            (COUNT(*) FILTER (WHERE status = 'ERROR')::numeric / NULLIF(COUNT(*), 0)) * 100,
            0
          ),
          2
        ) AS error_rate_pct,
        ROUND(COALESCE(percentile_cont(0.50) WITHIN GROUP (ORDER BY duration_ms), 0)::numeric, 2) AS p50_ms,
        ROUND(COALESCE(percentile_cont(0.95) WITHIN GROUP (ORDER BY duration_ms), 0)::numeric, 2) AS p95_ms,
        ROUND(COALESCE(percentile_cont(0.99) WITHIN GROUP (ORDER BY duration_ms), 0)::numeric, 2) AS p99_ms
      FROM spans
      GROUP BY service_name, operation_name
      ORDER BY p95_ms DESC
      LIMIT 15
    `);

        res.json({
            summary: summaryRes.rows[0],
            endpoints: endpointsRes.rows,
        });
    } catch (err) {
        console.error("Failed to compute metrics:", err);
        res.status(500).json({ error: "Failed to compute metrics" });
    }
});