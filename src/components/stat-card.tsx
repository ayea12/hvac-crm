import Link from "next/link";
import { Icon, type IconName } from "@/components/icons";

export type Tone = "good" | "warning" | "bad" | "neutral";

const iconTones: Record<Tone, string> = {
  good: "bg-emerald-50 text-emerald-700",
  warning: "bg-amber-50 text-amber-700",
  bad: "bg-red-50 text-red-700",
  neutral: "bg-blue-50 text-blue-700",
};
const dots: Record<Tone, string> = {
  good: "bg-emerald-600",
  warning: "bg-amber-500",
  bad: "bg-red-600",
  neutral: "bg-blue-500",
};

// One number on the dashboard. The status is written out, so colour is never
// the only clue. "solid" makes one card stand out.
export function StatCard({ title, value, icon, tone, status, note, href, solid = false, className = "" }: {
  title: string; value: string | number; icon: IconName; tone: Tone; status: string; note: string; href: string; solid?: boolean; className?: string;
}) {
  return (
    <Link href={href} className={`card flex flex-col gap-1.5 !p-4 transition hover:shadow-md ${solid ? "border-blue-600 bg-blue-600 text-white hover:bg-blue-700" : "hover:border-blue-300"} ${className}`}>
      {/* A fixed height, so a title that wraps doesn't push its number down.
          Cards are narrowest on phones, where a title can need three lines. */}
      <span className="flex h-15 items-center justify-between gap-2 sm:h-10">
        <span className={`text-sm leading-5 font-medium ${solid ? "text-white" : "text-slate-600"}`}>{title}</span>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${solid ? "bg-white/20 text-white" : iconTones[tone]}`}>
          <Icon name={icon} />
        </span>
      </span>
      <span className="text-2xl font-semibold tracking-tight tabular-nums">{value}</span>
      <span className="flex flex-col gap-0.5 text-xs">
        <span className={`flex items-center gap-1.5 font-medium ${solid ? "text-white" : "text-slate-700"}`}>
          <span aria-hidden className={`h-2 w-2 rounded-full ${solid ? "bg-white" : dots[tone]}`} />
          {status}
        </span>
        <span className={solid ? "text-white/90" : "text-slate-500"}>{note}</span>
      </span>
    </Link>
  );
}
