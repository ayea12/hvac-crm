import Link from "next/link";
import { Badge, Tabs } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { money, shownStatus, type ContractStatus } from "@/lib/contracts";
import { formatDate } from "@/lib/format";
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
    <div className="page">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Contracts</h1>
        <Link href="/contracts/new" className="btn btn-primary">New contract</Link>
      </div>
      <Tabs items={filters.map((f) => ({ label: f, href: f === "all" ? "/contracts" : `/contracts?status=${f}`, on: f === filter }))} />
      {contracts.length === 0 ? (
        <p className="card">No contracts found.</p>
      ) : (
        <div className="table-card">
          <table className="table">
            <thead>
              <tr><th>Customer</th><th>Status</th><th>Term</th><th>Price</th></tr>
            </thead>
            <tbody>
              {contracts.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link href={`/contracts/${c.id}`} className="link">
                      {(c.customers as unknown as { name: string }).name}
                    </Link>
                  </td>
                  <td><Badge status={c.shown} /></td>
                  <td className="whitespace-nowrap">{formatDate(c.start_date)} to {formatDate(c.end_date)}</td>
                  <td>{money(c.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
