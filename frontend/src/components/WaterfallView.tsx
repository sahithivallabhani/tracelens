import { SpanNode } from "../types/trace";

interface WaterfallViewProps {
    nodes: SpanNode[];
    onSelectSpan?: (node: SpanNode) => void;
}

function SpanRow({
    node,
    onSelectSpan,
}: {
    node: SpanNode;
    onSelectSpan?: (node: SpanNode) => void;
}) {
    const isError = node.status === "ERROR";

    return (
        <div>
            <button
                type="button"
                onClick={() => onSelectSpan?.(node)}
                className="w-full text-left grid grid-cols-12 items-center gap-3 py-2 px-3 hover:bg-slate-900/80 border-b border-slate-800/70 text-xs"
            >
                <div
                    className="col-span-5 truncate font-mono text-slate-200"
                    style={{ paddingLeft: `${node.depth * 14}px` }}
                    title={`${node.service_name} · ${node.operation_name}`}
                >
                    <span className="text-indigo-400 mr-1.5">[{node.service_name}]</span>
                    <span>{node.operation_name}</span>
                </div>

                <div className="col-span-5 relative h-5 bg-slate-950 rounded overflow-hidden border border-slate-800">
                    <div
                        className={`absolute top-0.5 bottom-0.5 rounded ${isError ? "bg-rose-500" : "bg-indigo-500"
                            }`}
                        style={{
                            left: `${node.offset_pct}%`,
                            width: `${node.width_pct}%`,
                        }}
                    />
                </div>

                <div className="col-span-2 text-right font-mono text-slate-300">
                    {node.duration_ms} ms
                </div>
            </button>

            {node.children.map((child) => (
                <SpanRow
                    key={child.span_id}
                    node={child}
                    onSelectSpan={onSelectSpan}
                />
            ))}
        </div>
    );
}

export function WaterfallView({ nodes, onSelectSpan }: WaterfallViewProps) {
    if (nodes.length === 0) {
        return (
            <div className="rounded-lg border border-slate-800 p-6 text-sm text-slate-400">
                No spans found for this trace.
            </div>
        );
    }

    return (
        <div className="rounded-lg border border-slate-800 overflow-hidden bg-slate-950/60">
            <div className="grid grid-cols-12 gap-3 px-3 py-2 text-[11px] uppercase tracking-wider text-slate-400 bg-slate-900 border-b border-slate-800">
                <div className="col-span-5">Service / Operation</div>
                <div className="col-span-5">Timeline Bar</div>
                <div className="col-span-2 text-right">Duration</div>
            </div>
            {nodes.map((root) => (
                <SpanRow key={root.span_id} node={root} onSelectSpan={onSelectSpan} />
            ))}
        </div>
    );
}
