import Link from "next/link";
import { Badge, Tabs } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { shownVisitStatus, type VisitStatus } from "@/lib/contracts";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

const views = {
  open: ["planned", "scheduled"],
  unassigned: ["planned"],
  completed: ["completed"],
  missed: ["missed"],
};

export default async function SchedulePage({ searchParams }: PageProps<"/schedule">) {
  await requireRole(["admin", "office"]);
  const { view } = await searchParams;
  const current = typeof view === "string" && view in views ? (view as keyof typeof views) : "open";

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("visits")
    .select("id, scheduled_date, status, profiles (full_name), properties (label, customers (name))")
    .in("status", views[current])
    .order("scheduled_date", { ascending: current !== "completed" });
  if (error) throw new Error(`Could not load visits: ${error.message}`);
  const visits = data as unknown as {
    id: string;
    scheduled_date: string;
    status: VisitStatus;
    profiles: { full_name: string } | null;
    properties: { label: string; customers: { name: string } };
  }[];

  return (
    <div className="page">
      <h1 className="page-title">Schedule</h1>
      <Tabs items={Object.keys(views).map((v) => ({ label: v, href: `/schedule?view=${v}`, on: v === current }))} />
      {visits.length === 0 ? (
        <p className="card">No visits here.</p>
      ) : (
        <div className="table-card">
          <table className="table">
            <thead>
              <tr><th>Date</th><th>Customer</th><th className="hidden sm:table-cell">Property</th><th className="hidden sm:table-cell">Technician</th><th>Status</th></tr>
            </thead>
            <tbody>
              {visits.map((v) => (
                <tr key={v.id}>
                  <td className="whitespace-nowrap"><Link href={`/schedule/${v.id}`} className="link">{formatDate(v.scheduled_date)}</Link></td>
                  <td><Link href={`/schedule/${v.id}`} className="link">{v.properties.customers.name}</Link></td>
                  <td className="hidden sm:table-cell">{v.properties.label}</td>
                  <td className="hidden sm:table-cell">{v.profiles?.full_name ?? <span className="muted">Nobody assigned</span>}</td>
                  <td><Badge status={shownVisitStatus(v.status, v.scheduled_date)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
