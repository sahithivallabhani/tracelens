import { pool } from "../db/pool";

export interface TriggeredAlert {
    rule_id: number;
    service_name: string;
    reason: string;
}

export async function evaluateAlertRules(
    services: string[]
): Promise<TriggeredAlert[]> {
    if (services.length === 0) {
        return [];
    }

    const rulesRes = await pool.query<{
        id: number;
        name: string;
        service_name: string;
        max_p95_ms: number;
        max_error_rate_pct: string;
    }>(
        `SELECT id, name, service_name, max_p95_ms, max_error_rate_pct
     FROM alert_rules
     WHERE enabled = TRUE AND service_name = ANY($1::text[])`,
        [services]
    );

    const triggered: TriggeredAlert[] = [];

    for (const rule of rulesRes.rows) {
        const statsRes = await pool.query<{
            p95_ms: string;
            error_rate_pct: string;
            span_count: number;
        }>(
            `SELECT
         COUNT(*)::int AS span_count,
         COALESCE(percentile_cont(0.95) WITHIN GROUP (ORDER BY duration_ms), 0)::numeric(10, 2) AS p95_ms,
         COALESCE(
           (COUNT(*) FILTER (WHERE status = 'ERROR')::numeric / NULLIF(COUNT(*), 0)) * 100,
           0
         )::numeric(5, 2) AS error_rate_pct
       FROM spans
       WHERE service_name = $1`,
            [rule.service_name]
        );

        const stats = statsRes.rows[0];
        if (!stats || stats.span_count === 0) {
            continue;
        }

        const p95 = Number(stats.p95_ms);
        const errRate = Number(stats.error_rate_pct);
        const maxErr = Number(rule.max_error_rate_pct);

        const reasons: string[] = [];
        if (p95 > rule.max_p95_ms) {
            reasons.push(`p95 ${p95}ms > ${rule.max_p95_ms}ms`);
        }
        if (errRate > maxErr) {
            reasons.push(`error rate ${errRate}% > ${maxErr}%`);
        }

        if (reasons.length > 0) {
            const reason = `${rule.name}: ${reasons.join(", ")}`;
            await pool.query(
                `INSERT INTO alert_events (rule_id, service_name, reason, observed_p95_ms, observed_error_rate_pct)
         VALUES ($1, $2, $3, $4, $5)`,
                [rule.id, rule.service_name, reason, p95, errRate]
            );
            triggered.push({
                rule_id: rule.id,
                service_name: rule.service_name,
                reason,
            });
        }
    }

    return triggered;
}
