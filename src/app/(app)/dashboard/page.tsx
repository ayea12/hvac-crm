import Link from "next/link";
import { WeeklyVisits } from "@/components/weekly-visits";
import { StatCard } from "@/components/stat-card";
import { Avatar, Badge, EmptyState } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { money, shownVisitStatus, today, type VisitStatus } from "@/lib/contracts";
import { daysUntil, loadRenewals } from "@/lib/renewals";
import { formatDate, weekday } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

type Visit = {
  id: string;
  scheduled_date: string;
  status: VisitStatus;
  technician_id: string | null;
  profiles: { full_name: string } | null;
  properties: { label: string; customers: { name: string } };
};

export default async function DashboardPage() {
  await requireRole(["admin", "office"]);
  const { due } = await loadRenewals();

  const supabase = await createClient();
  const [visitResult, staffResult, contractResult] = await Promise.all([
    supabase
      .from("visits")
      .select("id, scheduled_date, status, technician_id, profiles (full_name), properties (label, customers (name))")
      .neq("status", "cancelled")
      .order("scheduled_date"),
    supabase.from("profiles").select("id, full_name").eq("role", "technician").order("full_name"),
    supabase.from("contracts").select("price").eq("status", "active").lte("start_date", today()).gte("end_date", today()),
  ]);
  const error = visitResult.error ?? staffResult.error ?? contractResult.error;
  if (error) throw new Error(`Could not load the dashboard: ${error.message}`);
  const visits = visitResult.data as unknown as Visit[];

  const open = visits.filter((v) => v.status === "planned" || v.status === "scheduled");
  const upcoming = open.filter((v) => daysUntil(v.scheduled_date) >= 0 && daysUntil(v.scheduled_date) <= 30);
  const overdueVisits = open.filter((v) => v.scheduled_date < today()).length;
  const missed = visits.filter((v) => v.status === "missed").length;
  const value = contractResult.data!.reduce((sum, c) => sum + Number(c.price), 0);
  const active = contractResult.data!.length;
  const lateRenewals = due.filter((c) => c.days < 0).length;
  const soonRenewals = due.filter((c) => c.days >= 0 && c.days <= 30).length;
  const weekRenewals = due.filter((c) => c.days >= 0 && c.days <= 7).length;

  const technicians = staffResult.data!.map((t) => ({
    ...t,
    done: visits.filter((v) => v.status === "completed" && v.technician_id === t.id).length,
    upcoming: upcoming.filter((v) => v.technician_id === t.id).length,
  }));
  const most = Math.max(1, ...technicians.map((t) => t.done));

  return (
    <div className="page">
      <header>
        <h1 className="page-title">Dashboard</h1>
        <p className="muted">{weekday(today())}, {formatDate(today())}</p>
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <StatCard title="Overdue Renewals" value={lateRenewals} icon="alert" href="/renewals"
          tone={lateRenewals ? "bad" : "good"} status={lateRenewals ? "Needs attention" : "All clear"} note="Ended, not renewed or lost" />
        <StatCard title="Renewals Due in 30 Days" value={soonRenewals} icon="renewals" href="/renewals"
          tone={soonRenewals ? "warning" : "good"} status={soonRenewals ? "Follow up" : "Nothing due"} note={`Due within 7 days: ${weekRenewals}`} />
        <StatCard title="Upcoming Visits" value={upcoming.length} icon="schedule" href="/schedule"
          tone={overdueVisits ? "warning" : "good"} status={overdueVisits ? `${overdueVisits} overdue` : "On track"} note="Next 30 days" />
        <StatCard title="Missed Visits" value={missed} icon="missed" href="/schedule?view=missed"
          tone={missed ? "bad" : "good"} status={missed ? "Needs review" : "None missed"} note="All time" />
        <StatCard title="Active Contract Value" value={money(value)} icon="money" href="/contracts?status=active" className="col-span-2 xl:col-span-1"
          tone="neutral" status={`${active} active ${active === 1 ? "contract" : "contracts"}`} note="Contracts running today" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <section className="card flex flex-col gap-4 xl:col-span-2">
          <div>
            <h2 className="section-title">Visits Per Week</h2>
            <p className="muted">6 weeks back and 5 weeks ahead</p>
          </div>
          <WeeklyVisits visits={visits} />
        </section>

        <section className="card flex flex-col gap-4">
          <div>
            <h2 className="section-title">Technicians</h2>
            <p className="muted">Completed visits, all time</p>
          </div>
          {technicians.length === 0 && <EmptyState icon="team" title="No technicians yet" />}
          <ul className="flex flex-col divide-y">
            {technicians.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <Avatar name={t.full_name} />
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-sm font-medium">{t.full_name}</span>
                    <span className="text-sm"><strong>{t.done}</strong> <span className="text-slate-500">done</span></span>
                  </div>
                  <div aria-hidden className="h-1.5 rounded-full bg-slate-100">
                    <div className="h-1.5 rounded-full bg-sky-600" style={{ width: `${(t.done / most) * 100}%` }} />
                  </div>
                  <span className="text-xs text-slate-500">{t.upcoming} upcoming in the next 30 days</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="table-card">
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3 sm:px-5">
          <div>
            <h2 className="section-title">Upcoming Visits</h2>
            <p className="muted">
              {upcoming.length > 8 ? `Next 8 of ${upcoming.length}` : `${upcoming.length} in the next 30 days`}
            </p>
          </div>
          <Link href="/schedule" className="btn btn-secondary">View schedule</Link>
        </div>
        {upcoming.length === 0 ? (
          <EmptyState icon="schedule" title="No visits in the next 30 days" hint="Visits appear here once they have a date in that window." />
        ) : (
          <table className="table">
            <thead>
              <tr><th>Date</th><th>Customer</th><th className="hidden md:table-cell">Technician</th><th>Status</th></tr>
            </thead>
            <tbody>
              {upcoming.slice(0, 8).map((v) => (
                <tr key={v.id} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap">
                    <Link href={`/schedule/${v.id}`} className="link">{formatDate(v.scheduled_date)}</Link>
                    <span className="block text-xs text-slate-500">{weekday(v.scheduled_date)}</span>
                  </td>
                  <td>
                    <span className="font-medium">{v.properties.customers.name}</span>
                    <span className="block text-xs text-slate-500">{v.properties.label}</span>
                    <span className="block text-xs text-slate-500 md:hidden">{v.profiles?.full_name ?? "Nobody yet"}</span>
                  </td>
                  <td className="hidden md:table-cell">
                    {v.profiles ? (
                      <span className="flex items-center gap-2 whitespace-nowrap"><Avatar name={v.profiles.full_name} />{v.profiles.full_name}</span>
                    ) : (
                      <span className="muted">Nobody yet</span>
                    )}
                  </td>
                  <td><Badge status={shownVisitStatus(v.status, v.scheduled_date)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
