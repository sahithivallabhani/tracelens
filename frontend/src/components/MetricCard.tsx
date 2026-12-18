interface MetricCardProps {
    label: string;
    value: string | number;
    subtitle?: string;
    tone?: "default" | "warn" | "danger";
}

export function MetricCard({
    label,
    value,
    subtitle,
    tone = "default",
}: MetricCardProps) {
    const toneClass =
        tone === "danger"
            ? "border-rose-500/40 text-rose-300"
            : tone === "warn"
                ? "border-amber-500/40 text-amber-300"
                : "border-slate-800 text-white";

    return (
        <div className={`rounded-lg border bg-slate-900/70 p-4 ${toneClass}`}>
            <div className="text-xs uppercase tracking-wider text-slate-400">
                {label}
            </div>
            <div className="mt-1 text-2xl font-semibold">{value}</div>
            {subtitle && (
                <div className="mt-1 text-xs text-slate-400">{subtitle}</div>
            )}
        </div>
    );
}
