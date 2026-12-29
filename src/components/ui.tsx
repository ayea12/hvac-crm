import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";
import { LinkPending } from "@/components/link-pending";
import { statusLabel } from "@/lib/format";

const green = "bg-emerald-50 text-emerald-800 ring-emerald-600/20";
const blue = "bg-sky-50 text-sky-800 ring-sky-600/20";
const amber = "bg-amber-50 text-amber-800 ring-amber-600/30";
const red = "bg-red-50 text-red-800 ring-red-600/20";
const grey = "bg-slate-100 text-slate-700 ring-slate-500/20";

const tones: Record<string, string> = {
  active: green,
  completed: green,
  scheduled: blue,
  "draft started": blue,
  planned: "bg-violet-50 text-violet-800 ring-violet-600/20",
  overdue: amber,
  expired: amber,
  missed: red,
  lost: red,
};

// A coloured label. The word is always shown, so colour is never the only clue.
export function Badge({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${tones[status] ?? grey}`}>
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-current" />
      {statusLabel(status)}
    </span>
  );
}

// Filter buttons that are really links.
export function Tabs({ items }: { items: { label: string; href: string; on: boolean; count?: number }[] }) {
  return (
    <nav className="tabs" aria-label="Filter">
      {items.map((t) => (
        <Link key={t.href} href={t.href} className={t.on ? "tab tab-on" : "tab"} aria-current={t.on ? "page" : undefined}>
          {t.label}
          {t.count !== undefined && <span className="rounded-full bg-slate-200/70 px-1.5 text-xs text-slate-600">{t.count}</span>}
          <LinkPending />
        </Link>
      ))}
    </nav>
  );
}

// The title area at the top of a page.
export function PageHeader({ title, description, back, children }: {
  title: string;
  description?: React.ReactNode;
  back?: { href: string; label: string };
  children?: React.ReactNode; // buttons on the right
}) {
  return (
    <header className="flex flex-col gap-2">
      {back && (
        <Link href={back.href} className="flex w-fit items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-900">
          <Icon name="back" className="h-4 w-4" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="page-title">{title}</h1>
          {description && <div className="muted">{description}</div>}
        </div>
        {children}
      </div>
    </header>
  );
}

// A button that opens a section below it (no pop-up).
export function Disclosure({ title, icon = "plus", children }: { title: string; icon?: IconName; children: React.ReactNode }) {
  return (
    <details className="group">
      <summary className="btn btn-secondary btn-sm list-none [&::-webkit-details-marker]:hidden">
        <Icon name={icon} className="h-3.5 w-3.5" />
        {title}
        <Icon name="down" className="h-3.5 w-3.5 transition group-open:rotate-180" />
      </summary>
      <div className="mt-3 flex flex-col gap-4 rounded-lg border bg-slate-50 p-4">{children}</div>
    </details>
  );
}

// "Showing 11 to 20 of 54", with Previous and Next.
export function Pagination({ page, pages, total, first, shown, link }: {
  page: number; pages: number; total: number; first: number; shown: number; link: (page: number) => string;
}) {
  if (pages <= 1) return null;
  const button = (to: number, label: string) =>
    to < 1 || to > pages ? (
      <span aria-disabled className="btn btn-secondary btn-sm opacity-40">{label}</span>
    ) : (
      <Link href={link(to)} className="btn btn-secondary btn-sm" scroll={false}>{label}<LinkPending /></Link>
    );
  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3">
      <p className="muted">Showing {first} to {first + shown - 1} of {total}</p>
      <div className="flex items-center gap-2">
        {button(page - 1, "Previous")}
        <span className="text-sm text-slate-600">Page {page} of {pages}</span>
        {button(page + 1, "Next")}
      </div>
    </nav>
  );
}

// The search box (and optional dropdowns) above a list.
export function SearchBar({ search, placeholder, keep = {}, clear, children }: {
  search: string;
  placeholder: string;
  keep?: Record<string, string>; // other address settings to keep
  clear?: string; // where "Clear" goes, when something is filtered
  children?: React.ReactNode;
}) {
  return (
    <form className="toolbar" role="search">
      {Object.entries(keep).map(([name, value]) => value && <input key={name} type="hidden" name={name} value={value} />)}
      <span className="relative flex flex-1 sm:max-w-xs">
        <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input key={search} name="q" type="search" defaultValue={search} placeholder={placeholder} aria-label={placeholder} className="w-full !pl-9" />
      </span>
      {children}
      <button className="btn btn-secondary">Search</button>
      {clear && <Link href={clear} className="link text-sm sm:px-2">Clear</Link>}
    </form>
  );
}

// A round badge with a person's (or company's) initials.
export function Avatar({ name, onNavy = false, large = false }: { name: string; onNavy?: boolean; large?: boolean }) {
  const initials = name.split(" ").map((part) => part[0]).slice(0, 2).join("").toUpperCase();
  return (
    <span aria-hidden className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${large ? "h-12 w-12 text-base" : "h-8 w-8 text-xs"} ${onNavy ? "bg-white/10 text-sky-200" : "bg-sky-50 text-sky-800"}`}>
      {initials}
    </span>
  );
}

// Shown where a list has nothing in it.
export function EmptyState({ icon, title, hint, children }: { icon: IconName; title: string; hint?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <Icon name={icon} />
      </span>
      <p className="font-medium">{title}</p>
      {hint && <p className="muted">{hint}</p>}
      {children}
    </div>
  );
}
