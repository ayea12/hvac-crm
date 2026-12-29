import Link from "next/link";
import { WeeklyVisits } from "@/components/weekly-visits";
import { Badge } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { money, shownVisitStatus, today, type VisitStatus } from "@/lib/contracts";
import { daysUntil, loadRenewals } from "@/lib/renewals";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

type Visit = {
  id: string;
  scheduled_date: string;
  status: VisitStatus;
  technician_id: string | null;
  profiles: { full_name: string } | null;
  properties: { label: string; customers: { name: string } };
};

function Card({ title, value, note, href }: { title: string; value: string | number; note: string; href: string }) {
  return (
    <Link href={href} className="card flex flex-col gap-1 hover:border-blue-300">
      <span className="muted">{title}</span>
      <span className="text-2xl font-semibold">{value}</span>
      <span className="text-xs text-slate-500">{note}</span>
    </Link>
  );
}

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

  const technicians = staffResult.data!.map((t) => ({
    ...t,
    done: visits.filter((v) => v.status === "completed" && v.technician_id === t.id).length,
  }));
  const most = Math.max(1, ...technicians.map((t) => t.done));

  return (
    <div className="page">
      <h1 className="page-title">Dashboard</h1>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-5">
        <Card title="Overdue renewals" value={due.filter((c) => c.days < 0).length} note="Ended, not renewed or lost" href="/renewals" />
        <Card title="Renewals due in 30 days" value={due.filter((c) => c.days >= 0 && c.days <= 30).length} note={`Due within 7 days: ${due.filter((c) => c.days >= 0 && c.days <= 7).length}`} href="/renewals" />
        <Card title="Upcoming visits" value={upcoming.length} note={`Next 30 days · ${overdueVisits} overdue`} href="/schedule" />
        <Card title="Missed visits" value={missed} note="All time" href="/schedule?view=missed" />
        <Card title="Active contract value" value={money(value)} note="Contracts running today" href="/contracts?status=active" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <section className="card xl:col-span-2">
          <h2 className="section-title">Visits per week</h2>
          <WeeklyVisits visits={visits} />
        </section>

        <section className="card flex flex-col gap-4">
          <div>
            <h2 className="section-title">Technicians</h2>
            <p className="muted">Completed visits, all time</p>
          </div>
          {technicians.length === 0 && <p className="muted">No technicians yet.</p>}
          {technicians.map((t) => (
            <div key={t.id} className="flex flex-col gap-1">
              <div className="flex justify-between text-sm">
                <span>{t.full_name}</span>
                <span className="font-semibold">{t.done}</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100">
                <div className="h-2 rounded-full bg-[#257de0]" style={{ width: `${(t.done / most) * 100}%` }} />
              </div>
            </div>
          ))}
        </section>
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2 className="section-title">Upcoming visits</h2>
          <Link href="/schedule" className="link text-sm">View schedule</Link>
        </div>
        <div className="table-card">
          <table className="table">
            <thead>
              <tr><th>Date</th><th>Customer</th><th className="hidden sm:table-cell">Property</th><th className="hidden sm:table-cell">Technician</th><th>Status</th></tr>
            </thead>
            <tbody>
              {upcoming.slice(0, 8).map((v) => (
                <tr key={v.id}>
                  <td className="whitespace-nowrap"><Link href={`/schedule/${v.id}`} className="link">{formatDate(v.scheduled_date)}</Link></td>
                  <td>{v.properties.customers.name}</td>
                  <td className="hidden sm:table-cell">{v.properties.label}</td>
                  <td className="hidden sm:table-cell">{v.profiles?.full_name ?? <span className="muted">Nobody yet</span>}</td>
                  <td><Badge status={shownVisitStatus(v.status, v.scheduled_date)} /></td>
                </tr>
              ))}
              {upcoming.length === 0 && (
                <tr><td colSpan={5}>No visits in the next 30 days.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
