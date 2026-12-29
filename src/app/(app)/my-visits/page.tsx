import Link from "next/link";
import { Badge } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { shownVisitStatus, type VisitStatus } from "@/lib/contracts";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

type Row = {
  id: string;
  scheduled_date: string;
  status: VisitStatus;
  properties: { address: string; customers: { name: string } };
};

function List({ title, visits }: { title: string; visits: Row[] }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="section-title">{title}</h2>
      {visits.length === 0 && <p className="muted">None.</p>}
      {visits.map((v) => (
        <Link key={v.id} href={`/my-visits/${v.id}`} className="card flex flex-col gap-1 active:bg-blue-50">
          <span className="flex items-center justify-between gap-2">
            <strong>{formatDate(v.scheduled_date)}</strong>
            <Badge status={shownVisitStatus(v.status, v.scheduled_date)} />
          </span>
          <span className="font-medium">{v.properties.customers.name}</span>
          <span className="muted">{v.properties.address}</span>
        </Link>
      ))}
    </section>
  );
}

export default async function MyVisitsPage() {
  await requireRole(["technician"]);
  const supabase = await createClient();
  // No filter by technician here: the database only returns your own visits.
  const { data, error } = await supabase
    .from("visits")
    .select("id, scheduled_date, status, properties (address, customers (name))")
    .order("scheduled_date");
  if (error) throw new Error(`Could not load your visits: ${error.message}`);
  const visits = data as unknown as Row[];

  return (
    <div className="page max-w-md">
      <h1 className="page-title">My Visits</h1>
      <List title="To do" visits={visits.filter((v) => v.status === "scheduled")} />
      <List title="Finished" visits={visits.filter((v) => v.status !== "scheduled").reverse()} />
    </div>
  );
}
