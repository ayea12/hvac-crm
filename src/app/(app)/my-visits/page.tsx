import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { shownVisitStatus, type VisitStatus } from "@/lib/contracts";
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
      <h2 className="text-xl font-semibold">{title}</h2>
      {visits.length === 0 && <p>None.</p>}
      {visits.map((v) => (
        <Link key={v.id} href={`/my-visits/${v.id}`} className="rounded border p-3">
          <strong>{v.scheduled_date}</strong> · {shownVisitStatus(v.status, v.scheduled_date)}
          <br />
          {v.properties.customers.name}
          <br />
          <span className="opacity-70">{v.properties.address}</span>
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
    <div className="flex max-w-md flex-col gap-6">
      <h1 className="text-2xl font-semibold">My Visits</h1>
      <List title="To do" visits={visits.filter((v) => v.status === "scheduled")} />
      <List title="Finished" visits={visits.filter((v) => v.status !== "scheduled").reverse()} />
    </div>
  );
}
