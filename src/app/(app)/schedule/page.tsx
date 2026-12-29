import Link from "next/link";
import { Avatar, Badge, EmptyState, PageHeader, Pagination, SearchBar, Tabs } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { shownVisitStatus, type VisitStatus } from "@/lib/contracts";
import { formatDate, weekday } from "@/lib/format";
import { matches, paginate, param, withParams } from "@/lib/list";
import { createClient } from "@/lib/supabase/server";

const views: Record<string, VisitStatus[]> = {
  open: ["planned", "scheduled"],
  unassigned: ["planned"],
  completed: ["completed"],
  missed: ["missed"],
};

export default async function SchedulePage({ searchParams }: PageProps<"/schedule">) {
  await requireRole(["admin", "office"]);
  const params = await searchParams;
  const current = param(params.view) in views ? param(params.view) : "open";
  const view = current === "open" ? "" : current;
  const search = param(params.q);

  const supabase = await createClient();
  const [visitResult, staffResult] = await Promise.all([
    supabase
      .from("visits")
      .select("id, scheduled_date, status, technician_id, profiles (full_name), properties (label, customers (name))")
      .neq("status", "cancelled")
      .order("scheduled_date", { ascending: current !== "completed" }),
    supabase.from("profiles").select("id, full_name").eq("role", "technician").order("full_name"),
  ]);
  const error = visitResult.error ?? staffResult.error;
  if (error) throw new Error(`Could not load the schedule: ${error.message}`);
  const technicians = staffResult.data!;
  const technician = technicians.some((t) => t.id === param(params.technician)) ? param(params.technician) : "";

  const found = (visitResult.data as unknown as {
    id: string;
    scheduled_date: string;
    status: VisitStatus;
    technician_id: string | null;
    profiles: { full_name: string } | null;
    properties: { label: string; customers: { name: string } };
  }[]).filter((v) => (!technician || v.technician_id === technician) && matches(search, v.properties.customers.name, v.properties.label));
  const list = paginate(found.filter((v) => views[current].includes(v.status)), params.page, 15);
  const filtered = Boolean(search || technician);

  return (
    <div className="page">
      <PageHeader title="Schedule" description="Maintenance visits and who is doing them" />
      <Tabs items={Object.keys(views).map((key) => ({
        label: key,
        href: withParams("/schedule", { view: key === "open" ? "" : key, q: search, technician }),
        on: key === current,
        count: found.filter((v) => views[key].includes(v.status)).length,
      }))} />
      <div className="table-card">
        <SearchBar search={search} placeholder="Search customer or property" keep={{ view }} clear={filtered ? withParams("/schedule", { view }) : undefined}>
          <select key={technician} name="technician" defaultValue={technician} aria-label="Technician">
            <option value="">All technicians</option>
            {technicians.map((t) => (
              <option key={t.id} value={t.id}>{t.full_name}</option>
            ))}
          </select>
        </SearchBar>
        {list.total === 0 ? (
          <EmptyState icon="schedule" title="No visits here" hint={filtered ? "Try a different search or technician." : undefined} />
        ) : (
          <table className="table table-stack">
            <thead>
              <tr><th>Date</th><th>Customer</th><th>Technician</th><th>Status</th></tr>
            </thead>
            <tbody>
              {list.rows.map((v) => (
                <tr key={v.id}>
                  <td className="whitespace-nowrap">
                    <Link href={`/schedule/${v.id}`} className="link">{formatDate(v.scheduled_date)}</Link>
                    <span className="block text-xs text-slate-500">{weekday(v.scheduled_date)}</span>
                  </td>
                  <td>
                    <span className="font-medium">{v.properties.customers.name}</span>
                    <span className="block text-xs text-slate-500">{v.properties.label}</span>
                  </td>
                  <td data-label="Technician">
                    {v.profiles ? (
                      <span className="flex items-center gap-2 whitespace-nowrap"><Avatar name={v.profiles.full_name} />{v.profiles.full_name}</span>
                    ) : (
                      <span className="muted">Nobody yet</span>
                    )}
                  </td>
                  <td data-label="Status"><Badge status={shownVisitStatus(v.status, v.scheduled_date)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <Pagination {...list} shown={list.rows.length} link={(page) => withParams("/schedule", { view, q: search, technician, page })} />
      </div>
    </div>
  );
}
