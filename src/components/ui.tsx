import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { statusLabel } from "@/lib/format";

const tones: Record<string, string> = {
  active: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
  completed: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
  scheduled: "bg-sky-50 text-sky-800 ring-sky-600/20",
  "draft started": "bg-sky-50 text-sky-800 ring-sky-600/20",
  planned: "bg-violet-50 text-violet-800 ring-violet-600/20",
  overdue: "bg-amber-50 text-amber-800 ring-amber-600/30",
  expired: "bg-amber-50 text-amber-800 ring-amber-600/30",
  missed: "bg-red-50 text-red-800 ring-red-600/20",
  lost: "bg-red-50 text-red-800 ring-red-600/20",
};

// A coloured label. The word is always shown, so colour is never the only clue.
export function Badge({ status }: { status: string }) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${tones[status] ?? "bg-slate-100 text-slate-700 ring-slate-500/20"}`}>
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

// A round badge with a person's initials.
export function Avatar({ name, onNavy = false }: { name: string; onNavy?: boolean }) {
  const initials = name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase();
  return (
    <span aria-hidden className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${onNavy ? "bg-white/10 text-sky-200" : "bg-sky-50 text-sky-800"}`}>
      {initials}
    </span>
  );
}

// Shown where a list has nothing in it.
export function EmptyState({ icon, title, hint }: { icon: IconName; title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <Icon name={icon} />
      </span>
      <p className="font-medium">{title}</p>
      {hint && <p className="muted">{hint}</p>}
    </div>
  );
}
