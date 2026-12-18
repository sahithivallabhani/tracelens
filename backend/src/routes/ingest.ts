import { Router } from "express";
import { z } from "zod";
import { pool } from "../db/pool";
import { evaluateAlertRules } from "../services/alertEngine";

const NonNegativeInt = z.coerce.number().int().nonnegative();

const RawSpanSchema = z
    .object({
        trace_id: z.string().min(1),
        span_id: z.string().min(1),
        parent_span_id: z.string().nullable().optional(),
        service_name: z.string().min(1),
        operation_name: z.string().min(1).optional(),
        operation: z.string().min(1).optional(),
        start_time_ms: NonNegativeInt,
        end_time_ms: NonNegativeInt.optional(),
        duration_ms: NonNegativeInt.optional(),
        status: z.enum(["OK", "ERROR"]),
        attributes: z.record(z.unknown()).optional().default({}),
    })
    .superRefine((span, ctx) => {
        if (!span.operation_name && !span.operation) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["operation_name"],
                message: "Either operation_name or operation is required",
            });
        }
        if (span.duration_ms === undefined && span.end_time_ms === undefined) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["duration_ms"],
                message: "Either duration_ms or end_time_ms is required",
            });
        }
    })
    .transform((span) => ({
        trace_id: span.trace_id,
        span_id: span.span_id,
        parent_span_id: span.parent_span_id ?? null,
        service_name: span.service_name,
        operation_name: (span.operation_name ?? span.operation)!,
        start_time_ms: span.start_time_ms,
        duration_ms:
            span.duration_ms ??
            Math.max(0, (span.end_time_ms ?? span.start_time_ms) - span.start_time_ms),
        status: span.status,
        attributes: span.attributes,
    }));

const IngestPayloadSchema = z.object({
    spans: z.array(RawSpanSchema).min(1).max(500),
});

export const ingestRouter = Router();

ingestRouter.post("/", async (req, res) => {
    const parsed = IngestPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({
            error: "Invalid span batch payload",
            details: parsed.error.flatten(),
        });
        return;
    }

    const { spans } = parsed.data;
    const client = await pool.connect();

    try {
        await client.query("BEGIN");

        const byTrace = new Map<string, typeof spans>();
        for (const span of spans) {
            const list = byTrace.get(span.trace_id) || [];
            list.push(span);
            byTrace.set(span.trace_id, list);
        }

        for (const [traceId, traceSpans] of byTrace.entries()) {
            const root =
                traceSpans.find((s) => !s.parent_span_id) ||
                [...traceSpans].sort((a, b) => a.start_time_ms - b.start_time_ms)[0];

            const minStart = Math.min(...traceSpans.map((s) => s.start_time_ms));
            const maxEnd = Math.max(
                ...traceSpans.map((s) => s.start_time_ms + s.duration_ms)
            );
            const totalDuration = Math.max(0, maxEnd - minStart);
            const hasError = traceSpans.some((s) => s.status === "ERROR");

            await client.query(
                `INSERT INTO traces (
           trace_id, root_service, root_operation, start_time_ms, duration_ms, status, span_count
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (trace_id) DO UPDATE SET
           start_time_ms = LEAST(traces.start_time_ms, EXCLUDED.start_time_ms),
           duration_ms = GREATEST(traces.duration_ms, EXCLUDED.duration_ms),
           status = CASE WHEN traces.status = 'ERROR' OR EXCLUDED.status = 'ERROR' THEN 'ERROR' ELSE 'OK' END,
           span_count = traces.span_count + EXCLUDED.span_count`,
                [
                    traceId,
                    root.service_name,
                    root.operation_name,
                    minStart,
                    totalDuration,
                    hasError ? "ERROR" : "OK",
                    traceSpans.length,
                ]
            );
        }

        for (const span of spans) {
            await client.query(
                `INSERT INTO spans (
           span_id, trace_id, parent_span_id, service_name, operation_name,
           start_time_ms, duration_ms, status, attributes
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)
         ON CONFLICT (span_id) DO NOTHING`,
                [
                    span.span_id,
                    span.trace_id,
                    span.parent_span_id ?? null,
                    span.service_name,
                    span.operation_name,
                    span.start_time_ms,
                    span.duration_ms,
                    span.status,
                    JSON.stringify(span.attributes ?? {}),
                ]
            );
        }

        await client.query("COMMIT");

        const services = Array.from(new Set(spans.map((s) => s.service_name)));
        const triggeredAlerts = await evaluateAlertRules(services);

        res.status(202).json({
            accepted: spans.length,
            traces_touched: byTrace.size,
            triggered_alerts: triggeredAlerts,
        });
    } catch (err) {
        await client.query("ROLLBACK");
        console.error("Failed to ingest spans:", err);
        res.status(500).json({ error: "Failed to ingest trace spans" });
    } finally {
        client.release();
    }
});
