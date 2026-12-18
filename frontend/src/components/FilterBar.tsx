interface FilterBarProps {
    service: string;
    status: string;
    minDurationMs: string;
    onServiceChange: (val: string) => void;
    onStatusChange: (val: string) => void;
    onMinDurationChange: (val: string) => void;
    onApply: () => void;
}

export function FilterBar({
    service,
    status,
    minDurationMs,
    onServiceChange,
    onStatusChange,
    onMinDurationChange,
    onApply,
}: FilterBarProps) {
    return (
        <div className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-800 bg-slate-900/60 p-4 mb-5">
            <div className="flex flex-col gap-1">
                <label className="text-xs text-slate-400">Service</label>
                <input
                    type="text"
                    value={service}
                    onChange={(e) => onServiceChange(e.target.value)}
                    placeholder="e.g. api-gateway"
                    className="rounded bg-slate-950 border border-slate-700 px-3 py-1.5 text-sm text-white"
                />
            </div>

            <div className="flex flex-col gap-1">
                <label className="text-xs text-slate-400">Status</label>
                <select
                    value={status}
                    onChange={(e) => onStatusChange(e.target.value)}
                    className="rounded bg-slate-950 border border-slate-700 px-3 py-1.5 text-sm text-white"
                >
                    <option value="">All</option>
                    <option value="OK">OK</option>
                    <option value="ERROR">ERROR</option>
                </select>
            </div>

            <div className="flex flex-col gap-1">
                <label className="text-xs text-slate-400">Min Duration (ms)</label>
                <input
                    type="number"
                    min={0}
                    value={minDurationMs}
                    onChange={(e) => onMinDurationChange(e.target.value)}
                    placeholder="500"
                    className="w-36 rounded bg-slate-950 border border-slate-700 px-3 py-1.5 text-sm text-white"
                />
            </div>

            <button
                type="button"
                onClick={onApply}
                className="rounded bg-indigo-600 hover:bg-indigo-500 px-4 py-1.5 text-sm font-medium text-white"
            >
                Apply Filters
            </button>
        </div>
    );
}
