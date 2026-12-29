import { today, type VisitStatus } from "@/lib/contracts";
import { formatDate, formatDay } from "@/lib/format";

// Order and colours were checked for colour-blind readability.
const series = [
  { key: "completed", label: "Completed", color: "#008a17" },
  { key: "scheduled", label: "Scheduled", color: "#257de0" },
  { key: "overdue", label: "Overdue", color: "#f2a600" },
  { key: "unassigned", label: "Unassigned", color: "#6a4ce2" },
  { key: "missed", label: "Missed", color: "#ec4647" },
] as const;
type Key = (typeof series)[number]["key"];

const DAY = 86_400_000;

function category(status: VisitStatus, date: string): Key | null {
  if (status === "completed" || status === "missed") return status;
  if (status === "cancelled") return null;
  if (date < today()) return "overdue";
  return status === "scheduled" ? "scheduled" : "unassigned";
}

// A stacked bar for each week: 6 past weeks, this week and 5 ahead.
export function WeeklyVisits({ visits }: { visits: { scheduled_date: string; status: VisitStatus }[] }) {
  const now = Date.parse(today());
  const monday = now - ((new Date(now).getUTCDay() + 6) % 7) * DAY;
  const weeks = Array.from({ length: 12 }, (_, i) => {
    const start = monday + (i - 6) * 7 * DAY;
    const counts: Record<Key, number> = { completed: 0, scheduled: 0, overdue: 0, unassigned: 0, missed: 0 };
    for (const v of visits) {
      const time = Date.parse(v.scheduled_date);
      const kind = category(v.status, v.scheduled_date);
      if (kind && time >= start && time < start + 7 * DAY) counts[kind]++;
    }
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const iso = new Date(start).toISOString().slice(0, 10);
    return { label: formatDay(iso), date: formatDate(iso), current: i === 6, counts, total };
  });
  const top = Math.max(4, Math.ceil(Math.max(...weeks.map((w) => w.total)) / 4) * 4);

  const totals = Object.fromEntries(series.map((s) => [s.key, weeks.reduce((sum, w) => sum + w.counts[s.key], 0)]));

  return (
    <div className="flex flex-1 flex-col gap-4">
      <ul className="flex flex-wrap gap-2 text-xs text-slate-600">
        {series.map((s) => (
          <li key={s.key} className="flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-1">
            <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} />
            {s.label}
            <strong className="text-slate-900">{totals[s.key]}</strong>
          </li>
        ))}
      </ul>

      <div className="flex gap-2 pt-1">
        <div aria-hidden className="relative h-52 w-5 text-right text-xs text-slate-400">
          {[1, 0.5, 0].map((part) => (
            <span key={part} className="absolute right-0 translate-y-1/2" style={{ bottom: `${part * 100}%` }}>{top * part}</span>
          ))}
        </div>
        <div className="relative flex h-52 flex-1 items-stretch border-b border-slate-300">
          {[0.25, 0.5, 0.75, 1].map((part) => (
            <span key={part} aria-hidden className="absolute inset-x-0 border-t border-slate-100" style={{ bottom: `${part * 100}%` }} />
          ))}
          {weeks.map((w, i) => (
            <div
              key={w.label}
              tabIndex={0}
              aria-label={`Week of ${w.date}: ${w.total} visits`}
              className={`group relative flex flex-1 flex-col-reverse items-center gap-[2px] rounded-t-md hover:bg-slate-100/70 focus:bg-slate-100/70 ${w.current ? "bg-blue-50" : ""}`}
            >
              {series.filter((s) => w.counts[s.key] > 0).map((s) => (
                <span
                  key={s.key}
                  className="relative w-1/2 max-w-6 last:rounded-t"
                  style={{ height: `${(w.counts[s.key] / top) * 100}%`, background: s.color }}
                />
              ))}
              {/* Details shown when you point at, or tab to, a week. */}
              <div className={`pointer-events-none absolute top-0 z-10 hidden w-40 rounded-lg border bg-white p-3 text-xs shadow-lg group-hover:block group-focus:block ${i < 6 ? "left-0" : "right-0"}`}>
                <p className="mb-1 font-semibold">Week of {w.date}</p>
                {w.total === 0 && <p>No visits</p>}
                {series.filter((s) => w.counts[s.key] > 0).map((s) => (
                  <p key={s.key} className="flex justify-between gap-2"><span>{s.label}</span><strong>{w.counts[s.key]}</strong></p>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div aria-hidden className="ml-7 flex text-[10px] text-slate-500 sm:text-xs">
        {weeks.map((w, i) => (
          <span key={w.label} className={`flex-1 whitespace-nowrap text-center ${w.current ? "font-bold text-blue-800" : ""}`}>
            <span className={i % 2 ? "hidden sm:inline" : ""}>{w.label}</span>
          </span>
        ))}
      </div>
      <p className="muted">The shaded column is this week: <strong className="text-slate-900">{weeks[6].total}</strong> {weeks[6].total === 1 ? "visit" : "visits"}.</p>

      <details className="text-sm">
        <summary className="link">Show as a table</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="table">
            <thead>
              <tr><th>Week of</th>{series.map((s) => <th key={s.key}>{s.label}</th>)}</tr>
            </thead>
            <tbody>
              {weeks.map((w) => (
                <tr key={w.label}><td className="whitespace-nowrap">{w.date}</td>{series.map((s) => <td key={s.key}>{w.counts[s.key]}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
