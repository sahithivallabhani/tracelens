import { useEffect, useState } from "react";
import { fetchTraces } from "../api/client";
import { FilterBar } from "../components/FilterBar";
import { TraceSummary } from "../types/trace";

interface TraceExplorerProps {
    onSelectTrace: (traceId: string) => void;
}

export function TraceExplorer({ onSelectTrace }: TraceExplorerProps) {
    const [service, setService] = useState("");
    const [status, setStatus] = useState("");
    const [minDurationMs, setMinDurationMs] = useState("");
    const [traces, setTraces] = useState<TraceSummary[]>([]);
    const [loading, setLoading] = useState(false);

    const loadTraces = async () => {
        setLoading(true);
        try {
            const data = await fetchTraces({
                service: service || undefined,
                status: status || undefined,
                minDurationMs: minDurationMs ? Number(minDurationMs) : undefined,
            });
            setTraces(data.traces);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadTraces();
    }, []);

    return (
        <div>
            <div className="mb-5">
                <h2 className="text-xl font-semibold text-white">Trace Explorer</h2>
                <p className="text-sm text-slate-400">
                    Filter traces by service, status, or minimum duration and click any row to inspect its waterfall.
                </p>
            </div>

            <FilterBar
                service={service}
                status={status}
                minDurationMs={minDurationMs}
                onServiceChange={setService}
                onStatusChange={setStatus}
                onMinDurationChange={setMinDurationMs}
                onApply={() => void loadTraces()}
            />

            <div className="rounded-lg border border-slate-800 overflow-hidden">
                <table className="w-full text-sm">
                    <thead className="text-xs uppercase text-slate-400 bg-slate-900 border-b border-slate-800">
                        <tr>
                            <th className="text-left px-4 py-2.5">Trace ID</th>
                            <th className="text-left px-4 py-2.5">Root Service</th>
                            <th className="text-left px-4 py-2.5">Operation</th>
                            <th className="text-right px-4 py-2.5">Spans</th>
                            <th className="text-right px-4 py-2.5">Duration</th>
                            <th className="text-right px-4 py-2.5">Status</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                        {loading ? (
                            <tr>
                                <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                                    Loading traces...
                                </td>
                            </tr>
                        ) : traces.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                                    No matching traces found.
                                </td>
                            </tr>
                        ) : (
                            traces.map((tr) => (
                                <tr
                                    key={tr.trace_id}
                                    onClick={() => onSelectTrace(tr.trace_id)}
                                    className="hover:bg-slate-900/70 cursor-pointer"
                                >
                                    <td className="px-4 py-2.5 font-mono text-indigo-300">{tr.trace_id}</td>
                                    <td className="px-4 py-2.5 font-mono">{tr.root_service}</td>
                                    <td className="px-4 py-2.5">{tr.root_operation}</td>
                                    <td className="px-4 py-2.5 text-right">{tr.span_count}</td>
                                    <td className="px-4 py-2.5 text-right font-mono">{tr.duration_ms} ms</td>
                                    <td className="px-4 py-2.5 text-right">
                                        <span
                                            className={`px-2 py-0.5 rounded text-xs ${tr.status === "ERROR"
                                                    ? "bg-rose-500/20 text-rose-300"
                                                    : "bg-emerald-500/20 text-emerald-300"
                                                }`}
                                        >
                                            {tr.status}
                                        </span>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
