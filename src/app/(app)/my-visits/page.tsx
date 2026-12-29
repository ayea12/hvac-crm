import Link from "next/link";
import { Icon } from "@/components/icons";
import { Badge, EmptyState, PageHeader, Pagination } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { shownVisitStatus, type VisitStatus } from "@/lib/contracts";
import { formatDate, weekday } from "@/lib/format";
import { paginate, withParams } from "@/lib/list";
import { createClient } from "@/lib/supabase/server";

type Row = {
  id: string;
  scheduled_date: string;
  status: VisitStatus;
  properties: { address: string; customers: { name: string } };
};

function VisitCard({ visit }: { visit: Row }) {
  return (
    <Link href={`/my-visits/${visit.id}`} className="card flex flex-col gap-2 transition hover:border-blue-300 active:bg-blue-50">
      <span className="flex items-center justify-between gap-2">
        <span className="text-sm"><strong>{formatDate(visit.scheduled_date)}</strong> <span className="text-slate-500">{weekday(visit.scheduled_date)}</span></span>
        <Badge status={shownVisitStatus(visit.status, visit.scheduled_date)} />
      </span>
      <span className="font-semibold">{visit.properties.customers.name}</span>
      <span className="muted flex items-start gap-1.5"><Icon name="my-visits" className="mt-0.5 h-4 w-4" />{visit.properties.address}</span>
    </Link>
  );
}

export default async function MyVisitsPage({ searchParams }: PageProps<"/my-visits">) {
  await requireRole(["technician"]);
  const { page } = await searchParams;
  const supabase = await createClient();
  // No filter by technician here: the database only returns your own visits.
  const { data, error } = await supabase
    .from("visits")
    .select("id, scheduled_date, status, properties (address, customers (name))")
    .order("scheduled_date");
  if (error) throw new Error(`Could not load your visits: ${error.message}`);
  const visits = data as unknown as Row[];
  const todo = visits.filter((v) => v.status === "scheduled");
  const finished = paginate(visits.filter((v) => v.status !== "scheduled").reverse(), page);

  return (
    <div className="page">
      <PageHeader title="My Visits" description={`${todo.length} to do`} />
      <section className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
        <h2 className="section-title col-span-full">To do</h2>
        {todo.length === 0 && <div className="card col-span-full"><EmptyState icon="check" title="Nothing to do" hint="New visits appear here when the office assigns them." /></div>}
        {todo.map((v) => <VisitCard key={v.id} visit={v} />)}
      </section>
      <section className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
        <h2 className="section-title col-span-full">Finished ({finished.total})</h2>
        {finished.total === 0 && <p className="muted col-span-full">No finished visits yet.</p>}
        {finished.rows.map((v) => <VisitCard key={v.id} visit={v} />)}
        {finished.pages > 1 && (
          <div className="table-card col-span-full">
            <Pagination {...finished} shown={finished.rows.length} link={(to) => withParams("/my-visits", { page: to })} />
          </div>
        )}
      </section>
    </div>
  );
}
