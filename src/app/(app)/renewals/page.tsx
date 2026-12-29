import Link from "next/link";
import { RenewalButtons } from "@/components/renewal-buttons";
import { requireRole } from "@/lib/auth";
import { money } from "@/lib/contracts";
import { groups, loadRenewals } from "@/lib/renewals";

export default async function RenewalsPage() {
  await requireRole(["admin", "office"]);
  const { due, lost } = await loadRenewals();

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-2xl font-semibold">Renewals</h1>
      {groups.map((group) => {
        const rows = due.filter((c) => c.days >= group.from && c.days <= group.to);
        return (
          <section key={group.title} className="flex flex-col gap-2">
            <h2 className="text-xl font-semibold">{group.title} ({rows.length})</h2>
            {rows.map((c) => (
              <div key={c.id} className="flex flex-col gap-2 rounded border p-3">
                <p>
                  <Link href={`/contracts/${c.id}`} className="underline">{c.customers.name}</Link>
                  <span className="opacity-70"> · ends {c.end_date} · {money(c.price)}{c.state === "draft started" && " · draft started"}</span>
                </p>
                <RenewalButtons id={c.id} />
              </div>
            ))}
          </section>
        );
      })}
      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-semibold">Lost ({lost.length})</h2>
        {lost.map((c) => (
          <p key={c.id}>
            <Link href={`/contracts/${c.id}`} className="underline">{c.customers.name}</Link>
            <span className="opacity-70"> · {c.lost_on} · {c.lost_reason}</span>
          </p>
        ))}
      </section>
    </div>
  );
}
