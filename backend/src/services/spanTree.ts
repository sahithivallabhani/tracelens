export interface FlatSpan {
    span_id: string;
    trace_id: string;
    parent_span_id: string | null;
    service_name: string;
    operation_name: string;
    start_time_ms: number | string;
    duration_ms: number;
    status: "OK" | "ERROR";
    attributes: Record<string, unknown>;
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
    status: "OK" | "ERROR";
    attributes: Record<string, unknown>;
    children: SpanNode[];
}

export function buildSpanTree(
    spans: FlatSpan[],
    traceStartMs: number | string,
    traceDurationMs: number
): SpanNode[] {
    const baseStart = Number(traceStartMs);
    const totalWindow = Math.max(Number(traceDurationMs) || 1, 1);

    const nodeMap = new Map<string, SpanNode>();
    for (const s of spans) {
        const start = Number(s.start_time_ms);
        const offsetPct = Math.max(0, Math.min(100, ((start - baseStart) / totalWindow) * 100));
        const widthPct = Math.max(1.5, Math.min(100 - offsetPct, (s.duration_ms / totalWindow) * 100));

        nodeMap.set(s.span_id, {
            span_id: s.span_id,
            trace_id: s.trace_id,
            parent_span_id: s.parent_span_id,
            service_name: s.service_name,
            operation_name: s.operation_name,
            start_time_ms: start,
            duration_ms: s.duration_ms,
            offset_pct: Number(offsetPct.toFixed(2)),
            width_pct: Number(widthPct.toFixed(2)),
            depth: 0,
            status: s.status,
            attributes: s.attributes || {},
            children: [],
        });
    }

    const roots: SpanNode[] = [];
    for (const node of nodeMap.values()) {
        if (node.parent_span_id && nodeMap.has(node.parent_span_id)) {
            nodeMap.get(node.parent_span_id)!.children.push(node);
        } else {
            roots.push(node);
        }
    }

    const assignDepth = (nodes: SpanNode[], depth: number) => {
        for (const n of nodes) {
            n.depth = depth;
            n.children.sort((a, b) => a.start_time_ms - b.start_time_ms);
            assignDepth(n.children, depth + 1);
        }
    };

    roots.sort((a, b) => a.start_time_ms - b.start_time_ms);
    assignDepth(roots, 0);
    return roots;
}
