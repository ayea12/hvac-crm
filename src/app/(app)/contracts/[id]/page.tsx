import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { RenewalButtons } from "@/components/renewal-buttons";
import { Badge } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { isId, money, shownStatus, shownVisitStatus, type ContractStatus, type VisitStatus } from "@/lib/contracts";
import { renewalOf } from "@/lib/renewals";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { activateContract, cancelContract, deleteContract, updateContract } from "../actions";
import { ContractFields, type PropertyChoice } from "../fields";

export default async function ContractPage({ params, searchParams }: PageProps<"/contracts/[id]">) {
  const user = await requireRole(["admin", "office"]);
  const { id } = await params;
  const { missing } = await searchParams;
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

  return (
    <div className="page">
      <section className="card flex flex-col gap-1">
        <h1 className="page-title">Contract for {customer.name}</h1>
        <Link href={`/customers/${contract.customer_id}`} className="link">View customer</Link>
        <p>Status: <Badge status={shownStatus(status, contract.end_date)} /></p>
        <p>{formatDate(contract.start_date)} to {formatDate(contract.end_date)}</p>
        <p>{contract.visits_per_year} visits per property per year · {money(contract.price)}</p>
        <p>Covers: {covered.map((p) => label.get(p)).join(", ") || "no properties yet"}</p>
        {missing && <p role="alert" className="text-red-600">The properties were not saved. Choose them below.</p>}
      </section>

      <section className="flex flex-col gap-2">
        {contract.previous_contract_id && (
          <Link href={`/contracts/${contract.previous_contract_id}`} className="link">This renews an earlier contract</Link>
        )}
        {next && (
          <Link href={`/contracts/${next.id}`} className="link">
            {next.status === "active" ? "Renewed: view the new contract" : "Renewal draft: view it"}
          </Link>
        )}
        {contract.lost_on && <p>Lost on {formatDate(contract.lost_on)}: {contract.lost_reason}</p>}
        {status === "active" && !next && <RenewalButtons id={id} lost={Boolean(contract.lost_on)} />}
      </section>

      {status === "draft" && (
        <>
          <ActionForm
            action={activateContract.bind(null, id)}
            submitLabel="Activate and create visits"
            confirmMessage="Activate the saved contract? It cannot be edited afterwards."
          />
          <details>
            <summary className="link">Edit draft</summary>
            <div className="mt-3">
              <ActionForm action={updateContract.bind(null, id, contract.customer_id)} submitLabel="Save">
                <ContractFields properties={customer.properties} covered={covered} contract={contract} />
              </ActionForm>
            </div>
          </details>
        </>
      )}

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

      <section className="card flex flex-col gap-2">
        <h2 className="section-title">Visits ({visits.length})</h2>
        {visits.length === 0 && <p>Visits are created when the contract is activated.</p>}
        <ul className="flex flex-col gap-1">
          {visits.map((v) => (
            <li key={v.id}>
              <Link href={`/schedule/${v.id}`} className="link">{formatDate(v.scheduled_date)}</Link> · {label.get(v.property_id)} · visit {v.visit_number} <Badge status={shownVisitStatus(v.status as VisitStatus, v.scheduled_date)} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
