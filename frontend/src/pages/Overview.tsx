import { useEffect, useState } from "react";
import { fetchMetrics, fetchTraces } from "../api/client";
import { MetricCard } from "../components/MetricCard";
import { MetricsResponse, TraceSummary } from "../types/trace";

interface OverviewProps {
    onSelectTrace: (traceId: string) => void;
}

export function Overview({ onSelectTrace }: OverviewProps) {
    const [metrics, setMetrics] = useState<MetricsResponse | null>(null);
    const [recentTraces, setRecentTraces] = useState<TraceSummary[]>([]);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        Promise.all([fetchMetrics(), fetchTraces()])
            .then(([m, t]) => {
                setMetrics(m);
                setRecentTraces(t.traces.slice(0, 8));
            })
            .catch((err) => setError(String(err)));
    }, []);

    if (error) {
        return (
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/30 p-4 text-sm text-rose-200">
                Failed to load dashboard data: {error}
            </div>
        );
    }

    const summary = metrics?.summary;

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-xl font-semibold text-white">Overview</h2>
                <p className="text-sm text-slate-400">
                    Latency percentiles, error rates, and slowest endpoints across traced services.
                </p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <MetricCard label="p50 Latency" value={`${summary?.p50_ms ?? 0} ms`} />
                <MetricCard
                    label="p95 Latency"
                    value={`${summary?.p95_ms ?? 0} ms`}
                    tone={(summary?.p95_ms ?? 0) > 800 ? "warn" : "default"}
                />
                <MetricCard
                    label="p99 Latency"
                    value={`${summary?.p99_ms ?? 0} ms`}
                    tone={(summary?.p99_ms ?? 0) > 1200 ? "danger" : "default"}
                />
                <MetricCard
                    label="Error Rate"
                    value={`${summary?.error_rate_pct ?? 0}%`}
                    subtitle={`${summary?.error_spans ?? 0} / ${summary?.total_spans ?? 0} spans`}
                    tone={(summary?.error_rate_pct ?? 0) > 5 ? "danger" : "default"}
                />
            </div>

            <section className="rounded-lg border border-slate-800 overflow-hidden">
                <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 text-sm font-medium">
                    Endpoints by p95 Latency
                </div>
                <table className="w-full text-sm">
                    <thead className="text-xs uppercase text-slate-400 border-b border-slate-800 bg-slate-950/50">
                        <tr>
                            <th className="text-left px-4 py-2">Service</th>
                            <th className="text-left px-4 py-2">Operation</th>
                            <th className="text-right px-4 py-2">p50</th>
                            <th className="text-right px-4 py-2">p95</th>
                            <th className="text-right px-4 py-2">Error %</th>
                        </tr>
                    </thead>
                    <tbody>
                        {(metrics?.endpoints ?? []).map((ep) => (
                            <tr
                                key={`${ep.service_name}-${ep.operation_name}`}
                                className="border-b border-slate-800/70"
                            >
                                <td className="px-4 py-2 font-mono text-indigo-300">{ep.service_name}</td>
                                <td className="px-4 py-2 font-mono">{ep.operation_name}</td>
                                <td className="px-4 py-2 text-right">{ep.p50_ms} ms</td>
                                <td className="px-4 py-2 text-right">{ep.p95_ms} ms</td>
                                <td className="px-4 py-2 text-right">{ep.error_rate_pct}%</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </section>

            <section className="rounded-lg border border-slate-800 overflow-hidden">
                <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 text-sm font-medium">
                    Recent Traces
                </div>
                <div className="divide-y divide-slate-800/70">
                    {recentTraces.map((tr) => (
                        <button
                            key={tr.trace_id}
                            type="button"
                            onClick={() => onSelectTrace(tr.trace_id)}
                            className="w-full flex items-center justify-between px-4 py-3 text-sm hover:bg-slate-900/70 text-left"
                        >
                            <div>
                                <span className="font-mono text-white mr-3">{tr.trace_id}</span>
                                <span className="text-slate-400">{tr.root_operation}</span>
                            </div>
                            <div className="flex items-center gap-4">
                                <span className="font-mono text-slate-300">{tr.duration_ms} ms</span>
                                <span
                                    className={`px-2 py-0.5 rounded text-xs ${tr.status === "ERROR"
                                            ? "bg-rose-500/20 text-rose-300"
                                            : "bg-emerald-500/20 text-emerald-300"
                                        }`}
                                >
                                    {tr.status}
                                </span>
                            </div>
                        </button>
                    ))}
                </div>
            </section>
        </div>
    );
}
