import { Router } from "express";
import { pool } from "../db/pool";
import { buildSpanTree, FlatSpan } from "../services/spanTree";

export const tracesRouter = Router();

tracesRouter.get("/", async (req, res) => {
    const service = typeof req.query.service === "string" ? req.query.service.trim() : "";
    const status = typeof req.query.status === "string" ? req.query.status.trim() : "";
    const minDurationMs = Number(req.query.minDurationMs || 0);
    const limit = Math.min(Math.max(Number(req.query.limit || 50), 1), 200);

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (service) {
        params.push(service);
        conditions.push(`root_service = $${params.length}`);
    }
    if (status === "OK" || status === "ERROR") {
        params.push(status);
        conditions.push(`status = $${params.length}`);
    }
    if (!Number.isNaN(minDurationMs) && minDurationMs > 0) {
        params.push(minDurationMs);
        conditions.push(`duration_ms >= $${params.length}`);
    }

    params.push(limit);
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    try {
        const result = await pool.query(
            `SELECT trace_id, root_service, root_operation, start_time_ms, duration_ms, status, span_count, created_at
       FROM traces
       ${whereClause}
       ORDER BY start_time_ms DESC
       LIMIT $${params.length}`,
            params
        );

        res.json({ traces: result.rows });
    } catch (err) {
        console.error("Failed to fetch traces:", err);
        res.status(500).json({ error: "Failed to fetch traces" });
    }
});

tracesRouter.get("/:traceId", async (req, res) => {
    const { traceId } = req.params;

    try {
        const traceRes = await pool.query(
            `SELECT trace_id, root_service, root_operation, start_time_ms, duration_ms, status, span_count, created_at
       FROM traces
       WHERE trace_id = $1`,
            [traceId]
        );

        if (traceRes.rowCount === 0) {
            res.status(404).json({ error: "Trace not found" });
            return;
        }

        const spansRes = await pool.query<FlatSpan>(
            `SELECT span_id, trace_id, parent_span_id, service_name, operation_name, start_time_ms, duration_ms, status, attributes
       FROM spans
       WHERE trace_id = $1
       ORDER BY start_time_ms ASC, duration_ms DESC`,
            [traceId]
        );

        const trace = traceRes.rows[0];
        const tree = buildSpanTree(spansRes.rows, trace.start_time_ms, trace.duration_ms);

        res.json({
            trace,
            spans: spansRes.rows,
            tree,
        });
    } catch (err) {
        console.error("Failed to fetch trace detail:", err);
        res.status(500).json({ error: "Failed to fetch trace detail" });
    }
});
