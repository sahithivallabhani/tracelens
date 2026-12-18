import { FormEvent, useEffect, useState } from "react";
import { createAlertRule, fetchAlerts } from "../api/client";
import { AlertEvent, AlertRule } from "../types/trace";

export function Alerts() {
    const [rules, setRules] = useState<AlertRule[]>([]);
    const [events, setEvents] = useState<AlertEvent[]>([]);
    const [name, setName] = useState("");
    const [serviceName, setServiceName] = useState("payment-service");
    const [maxP95Ms, setMaxP95Ms] = useState("800");
    const [maxErrorRatePct, setMaxErrorRatePct] = useState("5");
    const [saving, setSaving] = useState(false);

    const loadAlerts = async () => {
        const data = await fetchAlerts();
        setRules(data.rules);
        setEvents(data.events);
    };

    useEffect(() => {
        void loadAlerts();
    }, []);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!name.trim()) return;
        setSaving(true);
        try {
            await createAlertRule({
                name: name.trim(),
                service_name: serviceName.trim(),
                max_p95_ms: Number(maxP95Ms),
                max_error_rate_pct: Number(maxErrorRatePct),
            });
            setName("");
            await loadAlerts();
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-xl font-semibold text-white">Alerts</h2>
                <p className="text-sm text-slate-400">
                    Configure latency and error-rate rules and inspect triggered anomalies.
                </p>
            </div>

            <form
                onSubmit={(e) => void handleSubmit(e)}
                className="rounded-lg border border-slate-800 bg-slate-900/60 p-4 grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
            >
                <div className="flex flex-col gap-1">
                    <label className="text-xs text-slate-400">Rule Name</label>
                    <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Auth Latency Rule"
                        className="rounded bg-slate-950 border border-slate-700 px-3 py-1.5 text-sm text-white"
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <label className="text-xs text-slate-400">Service</label>
                    <input
                        type="text"
                        required
                        value={serviceName}
                        onChange={(e) => setServiceName(e.target.value)}
                        className="rounded bg-slate-950 border border-slate-700 px-3 py-1.5 text-sm text-white"
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <label className="text-xs text-slate-400">Max p95 (ms)</label>
                    <input
                        type="number"
                        min={1}
                        required
                        value={maxP95Ms}
                        onChange={(e) => setMaxP95Ms(e.target.value)}
                        className="rounded bg-slate-950 border border-slate-700 px-3 py-1.5 text-sm text-white"
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <label className="text-xs text-slate-400">Max Error %</label>
                    <input
                        type="number"
                        min={0}
                        max={100}
                        step="0.1"
                        required
                        value={maxErrorRatePct}
                        onChange={(e) => setMaxErrorRatePct(e.target.value)}
                        className="rounded bg-slate-950 border border-slate-700 px-3 py-1.5 text-sm text-white"
                    />
                </div>
                <button
                    type="submit"
                    disabled={saving}
                    className="rounded bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-4 py-1.5 text-sm font-medium text-white"
                >
                    {saving ? "Saving..." : "Add Rule"}
                </button>
            </form>

            <section className="rounded-lg border border-slate-800 overflow-hidden">
                <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 text-sm font-medium">
                    Active Alert Rules ({rules.length})
                </div>
                <div className="divide-y divide-slate-800/70">
                    {rules.map((rule) => (
                        <div
                            key={rule.id}
                            className="px-4 py-3 flex items-center justify-between text-sm"
                        >
                            <div>
                                <span className="font-medium text-white mr-3">{rule.name}</span>
                                <span className="font-mono text-indigo-300">{rule.service_name}</span>
                            </div>
                            <div className="font-mono text-xs text-slate-300">
                                p95 &gt; {rule.max_p95_ms}ms · err &gt; {rule.max_error_rate_pct}%
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <section className="rounded-lg border border-slate-800 overflow-hidden">
                <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 text-sm font-medium">
                    Recent Alert Events ({events.length})
                </div>
                <div className="divide-y divide-slate-800/70">
                    {events.length === 0 ? (
                        <div className="px-4 py-5 text-sm text-slate-400">
                            No alert events triggered yet.
                        </div>
                    ) : (
                        events.map((ev) => (
                            <div key={ev.id} className="px-4 py-3 text-sm">
                                <div className="font-mono text-rose-300">{ev.reason}</div>
                                <div className="text-xs text-slate-400 mt-0.5">
                                    {ev.service_name} · {new Date(ev.triggered_at).toLocaleString()}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </section>
        </div>
    );
}
