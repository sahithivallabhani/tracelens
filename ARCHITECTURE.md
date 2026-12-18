
```markdown
# TraceLens Architecture

## Data Model

- **traces**: Stores request-level rollups (`trace_id`, `root_service`, `root_operation`, `start_time_ms`, `duration_ms`, `status`, `span_count`).
- **spans**: Stores individual execution steps (`span_id`, `trace_id`, `parent_span_id`, `service_name`, `operation_name`, `start_time_ms`, `duration_ms`, `status`, `attributes`).
- **alert_rules**: Threshold configurations (`service_name`, `max_p95_ms`, `max_error_rate_pct`, `enabled`).
- **alert_events**: Recorded violations when a rule is breached.

## Latency Percentiles

Metrics endpoints compute **p50**, **p95**, and **p99** using PostgreSQL `percentile_cont(array[0.5, 0.95, 0.99])` over `duration_ms` grouped by service and operation.

## Waterfall Tree Assembly

`services/spanTree.ts` converts flat span rows into a nested tree using `parent_span_id`, computing relative offsets so the React waterfall chart can align child spans against the root trace window.