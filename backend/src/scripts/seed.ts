import crypto from "crypto";
import { pool } from "../db/pool";

interface SpanInput {
    span_id: string;
    trace_id: string;
    parent_span_id: string | null;
    service_name: string;
    operation_name: string;
    start_time_ms: number;
    duration_ms: number;
    status: "OK" | "ERROR";
    attributes: Record<string, unknown>;
}

function id(prefix: string): string {
    return `${prefix}_${crypto.randomBytes(4).toString("hex")}`;
}

async function seed() {
    const baseNow = Date.now() - 1000 * 60 * 30;
    const spans: SpanInput[] = [];

    for (let i = 0; i < 20; i++) {
        const traceId = `tr_order_${String(i + 1).padStart(3, "0")}`;
        const start = baseNow + i * 45000;
        const isSlowPayment = i % 5 === 0;
        const isFailedOrder = i % 7 === 0;

        const gatewaySpan = id("sp");
        const authSpan = id("sp");
        const restaurantSpan = id("sp");
        const paymentSpan = id("sp");
        const dbSpan = id("sp");

        const authDur = 80 + (i % 4) * 20;
        const restDur = 90 + (i % 3) * 25;
        const payDur = isSlowPayment ? 1450 : 220 + (i % 5) * 35;
        const dbDur = 70 + (i % 4) * 15;
        const totalDur = authDur + restDur + payDur + dbDur + 60;

        spans.push(
            {
                span_id: gatewaySpan,
                trace_id: traceId,
                parent_span_id: null,
                service_name: "api-gateway",
                operation_name: "POST /v1/orders",
                start_time_ms: start,
                duration_ms: totalDur,
                status: isFailedOrder ? "ERROR" : "OK",
                attributes: { http_method: "POST", route: "/v1/orders", region: "ap-south-1" },
            },
            {
                span_id: authSpan,
                trace_id: traceId,
                parent_span_id: gatewaySpan,
                service_name: "auth-service",
                operation_name: "verifyJwtToken",
                start_time_ms: start + 10,
                duration_ms: authDur,
                status: "OK",
                attributes: { cache_hit: true },
            },
            {
                span_id: restaurantSpan,
                trace_id: traceId,
                parent_span_id: gatewaySpan,
                service_name: "order-service",
                operation_name: "checkRestaurantAvailability",
                start_time_ms: start + 15 + authDur,
                duration_ms: restDur,
                status: "OK",
                attributes: { restaurant_id: `rst_${100 + i}` },
            },
            {
                span_id: paymentSpan,
                trace_id: traceId,
                parent_span_id: gatewaySpan,
                service_name: "payment-service",
                operation_name: "chargeUpiIntent",
                start_time_ms: start + 20 + authDur + restDur,
                duration_ms: payDur,
                status: isFailedOrder ? "ERROR" : "OK",
                attributes: {
                    gateway: "upi-switch",
                    slow_flag: isSlowPayment,
                    error_code: isFailedOrder ? "UPI_TIMEOUT" : null,
                },
            },
            {
                span_id: dbSpan,
                trace_id: traceId,
                parent_span_id: gatewaySpan,
                service_name: "order-service",
                operation_name: "INSERT INTO orders",
                start_time_ms: start + 25 + authDur + restDur + payDur,
                duration_ms: dbDur,
                status: isFailedOrder ? "ERROR" : "OK",
                attributes: { db_system: "postgresql" },
            }
        );
    }

    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        const byTrace = new Map<string, SpanInput[]>();
        for (const s of spans) {
            const arr = byTrace.get(s.trace_id) || [];
            arr.push(s);
            byTrace.set(s.trace_id, arr);
        }

        for (const [traceId, list] of byTrace.entries()) {
            const root = list.find((s) => !s.parent_span_id) || list[0];
            const minStart = Math.min(...list.map((s) => s.start_time_ms));
            const maxEnd = Math.max(...list.map((s) => s.start_time_ms + s.duration_ms));
            const hasError = list.some((s) => s.status === "ERROR");

            await client.query(
                `INSERT INTO traces (
           trace_id, root_service, root_operation, start_time_ms, duration_ms, status, span_count
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (trace_id) DO NOTHING`,
                [
                    traceId,
                    root.service_name,
                    root.operation_name,
                    minStart,
                    maxEnd - minStart,
                    hasError ? "ERROR" : "OK",
                    list.length,
                ]
            );
        }

        for (const s of spans) {
            await client.query(
                `INSERT INTO spans (
           span_id, trace_id, parent_span_id, service_name, operation_name,
           start_time_ms, duration_ms, status, attributes
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb)
         ON CONFLICT (span_id) DO NOTHING`,
                [
                    s.span_id,
                    s.trace_id,
                    s.parent_span_id,
                    s.service_name,
                    s.operation_name,
                    s.start_time_ms,
                    s.duration_ms,
                    s.status,
                    JSON.stringify(s.attributes),
                ]
            );
        }

        await client.query("COMMIT");
        console.log(`Seeded ${byTrace.size} traces (${spans.length} spans).`);
    } catch (err) {
        await client.query("ROLLBACK");
        throw err;
    } finally {
        client.release();
    }
}

seed()
    .catch((err) => {
        console.error("Seed failed:", err);
        process.exitCode = 1;
    })
    .finally(async () => {
        await pool.end();
    });
