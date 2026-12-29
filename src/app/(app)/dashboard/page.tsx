import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { today } from "@/lib/contracts";
import { daysUntil, groups, loadRenewals } from "@/lib/renewals";
import { createClient } from "@/lib/supabase/server";

type Visit = {
  id: string;
  scheduled_date: string;
  status: string;
  properties: { customers: { name: string } };
};

function Visits({ title, visits }: { title: string; visits: Visit[] }) {
  return (
    <section className="flex flex-col gap-1">
      <h2 className="text-xl font-semibold">{title} ({visits.length})</h2>
      {visits.map((v) => (
        <Link key={v.id} href={`/schedule/${v.id}`} className="underline">
          {v.scheduled_date} · {v.properties.customers.name}
          {v.status === "planned" && " · nobody assigned"}
        </Link>
      ))}
    </section>
  );
}

export default async function DashboardPage() {
  await requireRole(["admin", "office"]);
  const { due } = await loadRenewals();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("visits")
    .select("id, scheduled_date, status, properties (customers (name))")
    .in("status", ["planned", "scheduled", "missed"])
    .order("scheduled_date");
  if (error) throw new Error(`Could not load visits: ${error.message}`);
  const visits = data as unknown as Visit[];
  const open = visits.filter((v) => v.status !== "missed");

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-2xl font-semibold">Dashboard</h1>
      <section className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold">
          <Link href="/renewals" className="underline">Renewals due ({due.length})</Link>
        </h2>
        {groups.map((g) => (
          <p key={g.title}>{g.title}: {due.filter((c) => c.days >= g.from && c.days <= g.to).length}</p>
        ))}
      </section>
      <Visits title="Overdue visits" visits={open.filter((v) => v.scheduled_date < today())} />
      <Visits title="Visits in the next 7 days" visits={open.filter((v) => daysUntil(v.scheduled_date) >= 0 && daysUntil(v.scheduled_date) <= 7)} />
      <Visits title="Missed visits" visits={visits.filter((v) => v.status === "missed")} />
    </div>
  );
}
