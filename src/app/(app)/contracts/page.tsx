import Link from "next/link";
import { Icon } from "@/components/icons";
import { Avatar, Badge, EmptyState, PageHeader, Pagination, SearchBar, Tabs } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { money, shownStatus, type ContractStatus } from "@/lib/contracts";
import { formatDate } from "@/lib/format";
import { matches, paginate, param, withParams } from "@/lib/list";
import { createClient } from "@/lib/supabase/server";

const filters = ["all", "draft", "active", "expired", "cancelled"];

export default async function ContractsPage({ searchParams }: PageProps<"/contracts">) {
  await requireRole(["admin", "office"]);
  const params = await searchParams;
  const search = param(params.q);
  const filter = filters.includes(param(params.status)) ? param(params.status) : "all";
  const status = filter === "all" ? "" : filter;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contracts")
    .select("id, start_date, end_date, price, status, customers (name)")
    .order("end_date");
  if (error) throw new Error(`Could not load contracts: ${error.message}`);
  const found = data
    .map((c) => ({ ...c, name: (c.customers as unknown as { name: string }).name, shown: shownStatus(c.status as ContractStatus, c.end_date) }))
    .filter((c) => matches(search, c.name));
  const list = paginate(found.filter((c) => !status || c.shown === status), params.page);

  return (
    <div className="page">
      <PageHeader title="Contracts" description="Maintenance agreements and their terms">
        <Link href="/contracts/new" className="btn btn-primary">
          <Icon name="plus" className="h-4 w-4" />
          New contract
        </Link>
      </PageHeader>
      <Tabs items={filters.map((f) => ({
        label: f,
        href: withParams("/contracts", { status: f === "all" ? "" : f, q: search }),
        on: f === filter,
        count: found.filter((c) => f === "all" || c.shown === f).length,
      }))} />
      <div className="table-card">
        <SearchBar search={search} placeholder="Search by customer" keep={{ status }} clear={search ? withParams("/contracts", { status }) : undefined} />
        {list.total === 0 ? (
          <EmptyState icon="contracts" title="No contracts found" hint={search ? "Try a different search." : undefined} />
        ) : (
          <table className="table table-stack">
            <thead>
              <tr><th>Customer</th><th>Status</th><th>Term</th><th>Price</th></tr>
            </thead>
            <tbody>
              {list.rows.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link href={`/contracts/${c.id}`} className="flex items-center gap-3 font-medium hover:text-blue-700">
                      <Avatar name={c.name} />
                      {c.name}
                    </Link>
                  </td>
                  <td data-label="Status"><Badge status={c.shown} /></td>
                  <td data-label="Term" className="whitespace-nowrap">{formatDate(c.start_date)} to {formatDate(c.end_date)}</td>
                  <td data-label="Price" className="tabular-nums">{money(c.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <Pagination {...list} shown={list.rows.length} link={(page) => withParams("/contracts", { status, q: search, page })} />
      </div>
    </div>
  );
}
