import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { RenewalButtons } from "@/components/renewal-buttons";
import { Badge, Disclosure, EmptyState, PageHeader, Pagination } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { isId, money, shownStatus, shownVisitStatus, type ContractStatus, type VisitStatus } from "@/lib/contracts";
import { paginate, withParams } from "@/lib/list";
import { renewalOf } from "@/lib/renewals";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { activateContract, cancelContract, deleteContract, updateContract } from "../actions";
import { ContractFields, type PropertyChoice } from "../fields";

export default async function ContractPage({ params, searchParams }: PageProps<"/contracts/[id]">) {
  const user = await requireRole(["admin", "office"]);
  const { id } = await params;
  const { missing, page } = await searchParams;
  if (!isId(id)) notFound();

  const supabase = await createClient();
  const { data: contract, error } = await supabase
    .from("contracts")
    .select("id, customer_id, start_date, end_date, visits_per_year, price, status, previous_contract_id, lost_on, lost_reason, customers (name, properties (id, label, address)), contract_properties (property_id)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Could not load the contract: ${error.message}`);
  if (!contract) notFound();

  const { data: visits, error: visitError } = await supabase
    .from("visits")
    .select("id, property_id, visit_number, scheduled_date, status")
    .eq("contract_id", id)
    .order("scheduled_date");
  if (visitError) throw new Error(`Could not load visits: ${visitError.message}`);

  // The customer's other contracts, to find this one's renewal.
  const { data: others, error: otherError } = await supabase
    .from("contracts")
    .select("id, status, previous_contract_id")
    .eq("customer_id", contract.customer_id);
  if (otherError) throw new Error(`Could not load renewals: ${otherError.message}`);
  const next = renewalOf(id, others as { id: string; status: ContractStatus; previous_contract_id: string | null }[]);

  const customer = contract.customers as unknown as { name: string; properties: PropertyChoice[] };
  const covered = contract.contract_properties.map((row) => row.property_id as string);
  const label = new Map(customer.properties.map((p) => [p.id, p.label]));
  const status = contract.status as ContractStatus;
  const canDelete = user.role === "admin" && (status === "draft" || (status === "cancelled" && !visits.some((v) => v.status === "completed")));

  const list = paginate(visits, page);

  return (
    <div className="page">
      <PageHeader title={`Contract for ${customer.name}`} back={{ href: "/contracts", label: "Contracts" }}>
        <Badge status={shownStatus(status, contract.end_date)} />
      </PageHeader>

      {missing && <p role="alert" className="alert">The properties were not saved. Choose them below.</p>}

      <section className="card flex flex-col gap-4">
        <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div><dt className="muted">Term</dt><dd className="font-medium">{formatDate(contract.start_date)} to {formatDate(contract.end_date)}</dd></div>
          <div><dt className="muted">Visits</dt><dd className="font-medium">{contract.visits_per_year} per property per year</dd></div>
          <div><dt className="muted">Price</dt><dd className="font-medium">{money(contract.price)}</dd></div>
          <div><dt className="muted">Covers</dt><dd className="font-medium">{covered.map((p) => label.get(p)).join(", ") || "No properties yet"}</dd></div>
        </dl>
        <div className="flex flex-wrap gap-x-5 gap-y-2 border-t pt-3 text-sm">
          <Link href={`/customers/${contract.customer_id}`} className="link">View customer</Link>
          {contract.previous_contract_id && (
            <Link href={`/contracts/${contract.previous_contract_id}`} className="link">This renews an earlier contract</Link>
          )}
          {next && (
            <Link href={`/contracts/${next.id}`} className="link">
              {next.status === "active" ? "Renewed: view the new contract" : "Renewal draft: view it"}
            </Link>
          )}
        </div>
      </section>

      {contract.lost_on && (
        <p className="alert">Lost on {formatDate(contract.lost_on)}: {contract.lost_reason}</p>
      )}

      {status === "active" && !next && (
        <section className="card flex flex-col gap-3">
          <h2 className="section-title">Renewal</h2>
          <RenewalButtons id={id} lost={Boolean(contract.lost_on)} />
        </section>
      )}

      {status === "draft" && (
        <section className="card flex flex-col gap-4">
          <div>
            <h2 className="section-title">Draft</h2>
            <p className="muted">Check the details, then activate to create the visits.</p>
          </div>
          <ActionForm
            action={activateContract.bind(null, id)}
            submitLabel="Activate and create visits"
            confirmMessage="Activate the saved contract? It cannot be edited afterwards."
          />
          <Disclosure title="Edit draft" icon="edit">
            <ActionForm action={updateContract.bind(null, id, contract.customer_id)} submitLabel="Save">
              <ContractFields properties={customer.properties} covered={covered} contract={contract} />
            </ActionForm>
          </Disclosure>
        </section>
      )}

      <section className="table-card">
        <h2 className="section-title border-b px-4 py-3">Visits ({visits.length})</h2>
        {visits.length === 0 ? (
          <EmptyState icon="schedule" title="No visits yet" hint="Visits are created when the contract is activated." />
        ) : (
          <table className="table table-stack">
            <thead>
              <tr><th>Date</th><th>Property</th><th>Visit</th><th>Status</th></tr>
            </thead>
            <tbody>
              {list.rows.map((v) => (
                <tr key={v.id}>
                  <td><Link href={`/schedule/${v.id}`} className="link">{formatDate(v.scheduled_date)}</Link></td>
                  <td data-label="Property">{label.get(v.property_id)}</td>
                  <td data-label="Visit">{v.visit_number}</td>
                  <td data-label="Status"><Badge status={shownVisitStatus(v.status as VisitStatus, v.scheduled_date)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <Pagination {...list} shown={list.rows.length} link={(to) => withParams(`/contracts/${id}`, { page: to })} />
      </section>

      {(status === "active" || canDelete) && (
        <section className="card flex flex-wrap items-center justify-between gap-3 border-red-200">
          <div>
            <h2 className="section-title">{status === "active" ? "Cancel this contract" : "Delete this contract"}</h2>
            <p className="muted">{status === "active" ? "Upcoming visits are cancelled too." : "For mistakes only."}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {status === "active" && (
              <ActionForm
                action={cancelContract.bind(null, id)}
                submitLabel="Cancel contract"
                confirmMessage="Cancel this contract and its upcoming visits? This cannot be undone."
                danger
              />
            )}
            {canDelete && (
              <ActionForm action={deleteContract.bind(null, id)} submitLabel="Delete contract" confirmMessage="Delete this contract and its visits?" danger />
            )}
          </div>
        </section>
      )}
    </div>
  );
}
