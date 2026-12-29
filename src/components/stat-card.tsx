import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";

export type Tone = "good" | "warning" | "bad" | "neutral";

const iconTones: Record<Tone, string> = {
  good: "bg-emerald-50 text-emerald-700",
  warning: "bg-amber-50 text-amber-700",
  bad: "bg-red-50 text-red-700",
  neutral: "bg-sky-50 text-sky-700",
};
const dots: Record<Tone, string> = {
  good: "bg-emerald-600",
  warning: "bg-amber-500",
  bad: "bg-red-600",
  neutral: "bg-sky-500",
};

// One number on the dashboard. The status is written out, so colour is never
// the only clue.
export function StatCard({ title, value, icon, tone, status, note, href, className = "" }: {
  title: string; value: string | number; icon: IconName; tone: Tone; status: string; note: string; href: string; className?: string;
}) {
  return (
    <Link href={href} className={`card flex flex-col gap-3 transition hover:border-sky-300 hover:shadow-md ${className}`}>
      <span className="flex items-start justify-between gap-2">
        <span className="text-sm font-medium text-slate-600">{title}</span>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconTones[tone]}`}>
          <Icon name={icon} />
        </span>
      </span>
      <span className="text-3xl font-semibold tracking-tight">{value}</span>
      <span className="mt-auto flex flex-col gap-1 border-t pt-3 text-xs">
        <span className="flex items-center gap-1.5 font-medium text-slate-700">
          <span aria-hidden className={`h-2 w-2 rounded-full ${dots[tone]}`} />
          {status}
        </span>
        <span className="text-slate-500">{note}</span>
      </span>
    </Link>
  );
}
