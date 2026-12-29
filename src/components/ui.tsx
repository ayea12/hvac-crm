import Link from "next/link";
import { statusLabel } from "@/lib/format";

const tones: Record<string, string> = {
  active: "bg-green-50 text-green-800",
  completed: "bg-green-50 text-green-800",
  scheduled: "bg-blue-50 text-blue-800",
  "draft started": "bg-blue-50 text-blue-800",
  planned: "bg-violet-50 text-violet-800",
  overdue: "bg-amber-50 text-amber-800",
  expired: "bg-amber-50 text-amber-800",
  missed: "bg-red-50 text-red-800",
  lost: "bg-red-50 text-red-800",
};

// A coloured label. The word is always shown, so colour is never the only clue.
export function Badge({ status }: { status: string }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[status] ?? "bg-slate-100 text-slate-700"}`}>
      {statusLabel(status)}
    </span>
  );
}

// Filter buttons that are really links.
export function Tabs({ items }: { items: { label: string; href: string; on: boolean }[] }) {
  return (
    <nav className="tabs">
      {items.map((t) => (
        <Link key={t.href} href={t.href} className={t.on ? "tab tab-on" : "tab"} aria-current={t.on ? "page" : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
