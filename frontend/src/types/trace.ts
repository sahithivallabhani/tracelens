export type SpanStatus = "OK" | "ERROR";

export interface TraceSummary {
    trace_id: string;
    root_service: string;
    root_operation: string;
    start_time_ms: number;
    duration_ms: number;
    status: SpanStatus;
    span_count: number;
    created_at: string;
}

export interface SpanNode {
    span_id: string;
    trace_id: string;
    parent_span_id: string | null;
    service_name: string;
    operation_name: string;
    start_time_ms: number;
    duration_ms: number;
    offset_pct: number;
    width_pct: number;
    depth: number;
    status: SpanStatus;
    attributes: Record<string, unknown>;
    children: SpanNode[];
}

export interface TraceDetailResponse {
    trace: TraceSummary;
    spans: Omit<SpanNode, "offset_pct" | "width_pct" | "depth" | "children">[];
    tree: SpanNode[];
}

export interface EndpointMetric {
    service_name: string;
    operation_name: string;
    span_count: number;
    error_rate_pct: number;
    p50_ms: number;
    p95_ms: number;
    p99_ms: number;
}

export interface MetricsResponse {
    summary: {
        total_spans: number;
        error_spans: number;
        error_rate_pct: number;
        p50_ms: number;
        p95_ms: number;
        p99_ms: number;
    };
    endpoints: EndpointMetric[];
}

export interface AlertRule {
    id: number;
    name: string;
    service_name: string;
    max_p95_ms: number;
    max_error_rate_pct: number;
    enabled: boolean;
    created_at: string;
}

export interface AlertEvent {
    id: number;
    rule_id: number;
    service_name: string;
    reason: string;
    observed_p95_ms: number | null;
    observed_error_rate_pct: number | null;
    triggered_at: string;
}

export interface AlertsResponse {
    rules: AlertRule[];
    events: AlertEvent[];
}

export interface CreateAlertRuleInput {
    name: string;
    service_name: string;
    max_p95_ms: number;
    max_error_rate_pct: number;
    enabled?: boolean;
}
