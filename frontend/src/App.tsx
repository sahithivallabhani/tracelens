import { useEffect, useState } from "react";
import { Alerts } from "./pages/Alerts";
import { Overview } from "./pages/Overview";
import { TraceDetail } from "./pages/TraceDetail";
import { TraceExplorer } from "./pages/TraceExplorer";

type Page = "overview" | "traces" | "alerts";

export default function App() {
    const [page, setPage] = useState<Page>("overview");
    const [selectedTraceId, setSelectedTraceId] = useState<string | null>(null);

    useEffect(() => {
        setSelectedTraceId(null);
    }, [page]);

    const navItems: { id: Page; label: string }[] = [
        { id: "overview", label: "Overview" },
        { id: "traces", label: "Trace Explorer" },
        { id: "alerts", label: "Alerts" },
    ];

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex">
            <aside className="w-60 border-r border-slate-800 p-5 flex flex-col gap-6">
                <div>
                    <h1 className="text-lg font-bold tracking-tight text-white">TraceLens</h1>
                    <p className="text-xs text-slate-400">API Latency & Span Profiler</p>
                </div>
                <nav className="flex flex-col gap-1">
                    {navItems.map((item) => (
                        <button
                            key={item.id}
                            onClick={() => setPage(item.id)}
                            className={`text-left px-3 py-2 rounded-md text-sm font-medium transition ${page === item.id
                                    ? "bg-indigo-600 text-white"
                                    : "text-slate-300 hover:bg-slate-900"
                                }`}
                        >
                            {item.label}
                        </button>
                    ))}
                </nav>
            </aside>

            <main className="flex-1 p-7 max-w-6xl">
                {page === "overview" && (
                    <Overview onSelectTrace={(id) => {
                        setSelectedTraceId(id);
                        setPage("traces");
                    }} />
                )}
                {page === "traces" && selectedTraceId && (
                    <TraceDetail
                        traceId={selectedTraceId}
                        onBack={() => setSelectedTraceId(null)}
                    />
                )}
                {page === "traces" && !selectedTraceId && (
                    <TraceExplorer onSelectTrace={(id) => setSelectedTraceId(id)} />
                )}
                {page === "alerts" && <Alerts />}
            </main>
        </div>
    );
}
