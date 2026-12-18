
import {
    AlertsResponse,
    CreateAlertRuleInput,
    MetricsResponse,
    TraceDetailResponse,
    TraceSummary,
} from "../types/trace";

const API_BASE =
    import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${API_BASE}${path}`, {
        headers: { "Content-Type": "application/json" },
        ...init,
    });
    if (!res.ok) {
        throw new Error(`API error ${res.status} on ${path}`);
    }
    return res.json() as Promise<T>;
}

export function fetchMetrics(): Promise<MetricsResponse> {
    return request<MetricsResponse>("/v1/metrics");
}

export function fetchTraces(filters?: {
    service?: string;
    status?: string;
    minDurationMs?: number;
}): Promise<{ traces: TraceSummary[] }> {
    const params = new URLSearchParams();
    if (filters?.service) params.set("service", filters.service);
    if (filters?.status) params.set("status", filters.status);
    if (filters?.minDurationMs) {
        params.set("minDurationMs", String(filters.minDurationMs));
    }
    const query = params.toString();
    return request<{ traces: TraceSummary[] }>(
        `/v1/traces${query ? `?${query}` : ""}`
    );
}

export function fetchTraceDetail(traceId: string): Promise<TraceDetailResponse> {
    return request<TraceDetailResponse>(`/v1/traces/${encodeURIComponent(traceId)}`);
}

export function fetchAlerts(): Promise<AlertsResponse> {
    return request<AlertsResponse>("/v1/alerts");
}

export function createAlertRule(input: CreateAlertRuleInput) {
    return request("/v1/alerts", {
        method: "POST",
        body: JSON.stringify(input),
    });
}