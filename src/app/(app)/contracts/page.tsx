import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { money, shownStatus, type ContractStatus } from "@/lib/contracts";
import { createClient } from "@/lib/supabase/server";

const filters = ["all", "draft", "active", "expired", "cancelled"];

export default async function ContractsPage({ searchParams }: PageProps<"/contracts">) {
  await requireRole(["admin", "office"]);
  const { status } = await searchParams;
  const filter = typeof status === "string" && filters.includes(status) ? status : "all";

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contracts")
    .select("id, start_date, end_date, price, status, customers (name)")
    .order("end_date");
  if (error) throw new Error(`Could not load contracts: ${error.message}`);
  const contracts = data
    .map((c) => ({ ...c, shown: shownStatus(c.status as ContractStatus, c.end_date) }))
    .filter((c) => filter === "all" || c.shown === filter);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Contracts</h1>
      <Link href="/contracts/new" className="underline">New contract</Link>
      <nav className="flex gap-3">
        {filters.map((f) => (
          <Link key={f} href={f === "all" ? "/contracts" : `/contracts?status=${f}`} className={f === filter ? "font-bold" : "underline"}>
            {f}
          </Link>
        ))}
      </nav>
      {contracts.length === 0 ? (
        <p>No contracts found.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {contracts.map((c) => (
            <li key={c.id}>
              <Link href={`/contracts/${c.id}`} className="underline">
                {(c.customers as unknown as { name: string }).name}
              </Link>
              <span className="opacity-70"> · {c.shown} · {c.start_date} to {c.end_date} · {money(c.price)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
