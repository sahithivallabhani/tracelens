# TraceLens

Lightweight distributed tracing and API performance profiler inspired by OpenTelemetry concepts.

## Architecture Overview

```text
Services -> POST /v1/traces -> Express API -> PostgreSQL (traces, spans, alerts)
                                    |
                                    +-> Alert Engine (latency & error thresholds)
                                    +-> React Dashboard (p50/p95/p99 & waterfalls)
