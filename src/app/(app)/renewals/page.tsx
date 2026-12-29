import Link from "next/link";
import { RenewalButtons } from "@/components/renewal-buttons";
import { Badge, EmptyState, PageHeader, SearchBar } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { money } from "@/lib/contracts";
import { formatDate } from "@/lib/format";
import { matches, param } from "@/lib/list";
import { groups, loadRenewals } from "@/lib/renewals";

function daysText(days: number) {
  if (days === 0) return "Ends today";
  const amount = `${Math.abs(days)} ${Math.abs(days) === 1 ? "day" : "days"}`;
  return days < 0 ? `${amount} ago` : `In ${amount}`;
}

export default async function RenewalsPage({ searchParams }: PageProps<"/renewals">) {
  await requireRole(["admin", "office"]);
  const search = param((await searchParams).q);
  const all = await loadRenewals();
  const due = all.due.filter((c) => matches(search, c.customers.name));
  const lost = all.lost.filter((c) => matches(search, c.customers.name));

  return (
    <div className="page">
      <PageHeader title="Renewals" description="Contracts that have ended or are ending soon" />
      <div className="table-card [&_.toolbar]:border-b-0">
        <SearchBar search={search} placeholder="Search by customer" clear={search ? "/renewals" : undefined} />
      </div>

      {groups.map((group) => {
        const rows = due.filter((c) => c.days >= group.from && c.days <= group.to);
        return (
          <section key={group.title} className="table-card">
            <h2 className="section-title flex items-center gap-2 border-b px-4 py-3">
              <span aria-hidden className={`h-2 w-2 rounded-full ${group.to < 0 ? "bg-red-600" : group.to <= 30 ? "bg-amber-500" : "bg-blue-500"}`} />
              {group.title} ({rows.length})
            </h2>
            {rows.length === 0 ? (
              <p className="muted px-4 py-4">Nothing in this group.</p>
            ) : (
              <table className="table table-stack sm:table-fixed">
                <thead>
                  <tr><th className="w-[30%]">Customer</th><th className="w-[18%]">Ends</th><th className="w-[14%]">Price</th><th className="w-[38%]">Actions</th></tr>
                </thead>
                <tbody>
                  {rows.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <Link href={`/contracts/${c.id}`} className="link">{c.customers.name}</Link>
                        {c.state === "draft started" && <span className="ml-2"><Badge status="draft started" /></span>}
                      </td>
                      <td data-label="Ends" className="whitespace-nowrap">
                        <div>
                          {formatDate(c.end_date)}
                          <span className="block text-xs text-slate-500">{daysText(c.days)}</span>
                        </div>
                      </td>
                      <td data-label="Price" className="tabular-nums">{money(c.price)}</td>
                      <td><RenewalButtons id={c.id} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        );
      })}

      <section className="table-card">
        <h2 className="section-title border-b px-4 py-3">Lost ({lost.length})</h2>
        {lost.length === 0 ? (
          <EmptyState icon="renewals" title="No lost renewals" />
        ) : (
          <table className="table table-stack">
            <thead>
              <tr><th>Customer</th><th>Lost on</th><th>Reason</th></tr>
            </thead>
            <tbody>
              {lost.map((c) => (
                <tr key={c.id}>
                  <td><Link href={`/contracts/${c.id}`} className="link">{c.customers.name}</Link></td>
                  <td data-label="Lost on" className="whitespace-nowrap">{c.lost_on && formatDate(c.lost_on)}</td>
                  <td data-label="Reason">{c.lost_reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
