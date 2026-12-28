import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { shownVisitStatus, type VisitStatus } from "@/lib/contracts";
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
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Schedule</h1>
      <nav className="flex gap-3">
        {Object.keys(views).map((v) => (
          <Link key={v} href={`/schedule?view=${v}`} className={v === current ? "font-bold" : "underline"}>{v}</Link>
        ))}
      </nav>
      {visits.length === 0 ? (
        <p>No visits here.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {visits.map((v) => (
            <li key={v.id}>
              <Link href={`/schedule/${v.id}`} className="underline">
                {v.scheduled_date} · {v.properties.customers.name} · {v.properties.label}
              </Link>
              <span className="opacity-70">
                {" "}· {shownVisitStatus(v.status, v.scheduled_date)} · {v.profiles?.full_name ?? "nobody assigned"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
