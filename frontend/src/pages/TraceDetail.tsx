import { useEffect, useState } from "react";
import { fetchTraceDetail } from "../api/client";
import { WaterfallView } from "../components/WaterfallView";
import { SpanNode, TraceDetailResponse } from "../types/trace";

interface TraceDetailProps {
    traceId: string;
    onBack: () => void;
}

export function TraceDetail({ traceId, onBack }: TraceDetailProps) {
    const [data, setData] = useState<TraceDetailResponse | null>(null);
    const [selectedSpan, setSelectedSpan] = useState<SpanNode | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        fetchTraceDetail(traceId)
            .then((res) => {
                setData(res);
                setSelectedSpan(res.tree[0] ?? null);
            })
            .catch((err) => setError(String(err)));
    }, [traceId]);

    if (error) {
        return (
            <div className="space-y-4">
                <button
                    type="button"
                    onClick={onBack}
                    className="text-sm text-indigo-400 hover:underline"
                >
                    Back to Trace Explorer
                </button>
                <div className="rounded-lg border border-rose-500/40 p-4 text-sm text-rose-200">
                    {error}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-5">
            <div className="flex items-center justify-between">
                <div>
                    <button
                        type="button"
                        onClick={onBack}
                        className="text-xs text-indigo-400 hover:underline mb-1 inline-block"
                    >
                        ← Back to Trace Explorer
                    </button>
                    <h2 className="text-xl font-semibold font-mono text-white">
                        {traceId}
                    </h2>
                    {data && (
                        <p className="text-sm text-slate-400">
                            {data.trace.root_service} · {data.trace.root_operation} ·{" "}
                            {data.trace.duration_ms} ms total
                        </p>
                    )}
                </div>
            </div>

            <WaterfallView
                nodes={data?.tree ?? []}
                onSelectSpan={(node) => setSelectedSpan(node)}
            />

            {selectedSpan && (
                <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-4">
                    <div className="text-xs uppercase tracking-wider text-slate-400 mb-2">
                        Span Inspector — {selectedSpan.span_id}
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm mb-3">
                        <div>
                            <span className="text-slate-400 block text-xs">Service</span>
                            <span className="font-mono">{selectedSpan.service_name}</span>
                        </div>
                        <div>
                            <span className="text-slate-400 block text-xs">Operation</span>
                            <span className="font-mono">{selectedSpan.operation_name}</span>
                        </div>
                        <div>
                            <span className="text-slate-400 block text-xs">Duration</span>
                            <span className="font-mono">{selectedSpan.duration_ms} ms</span>
                        </div>
                        <div>
                            <span className="text-slate-400 block text-xs">Status</span>
                            <span className="font-mono">{selectedSpan.status}</span>
                        </div>
                    </div>
                    <pre className="text-xs bg-slate-950 border border-slate-800 rounded p-3 overflow-x-auto text-slate-300">
                        {JSON.stringify(selectedSpan.attributes, null, 2)}
                    </pre>
                </div>
            )}
        </div>
    );
}
