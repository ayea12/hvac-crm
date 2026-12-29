import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { EmptyState, PageHeader } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { isId } from "@/lib/contracts";
import { createClient } from "@/lib/supabase/server";
import { createContract } from "../actions";
import { ContractFields } from "../fields";

// Step 1: choose a customer. Step 2: fill in the contract.
export default async function NewContractPage({ searchParams }: PageProps<"/contracts/new">) {
  await requireRole(["admin", "office"]);
  const { customer } = await searchParams;
  const customerId = typeof customer === "string" && isId(customer) ? customer : "";

  const supabase = await createClient();
  const { data: customers, error } = await supabase.from("customers").select("id, name").order("name");
  if (error) throw new Error(`Could not load customers: ${error.message}`);

  const { data: properties, error: propertyError } = customerId
    ? await supabase.from("properties").select("id, label, address").eq("customer_id", customerId).order("label")
    : { data: [], error: null };
  if (propertyError) throw new Error(`Could not load properties: ${propertyError.message}`);

  return (
    <div className="page">
      <PageHeader title="New contract" description="Saved as a draft. Activating it creates the visits." back={{ href: "/contracts", label: "Contracts" }} />

      <div className="grid items-start gap-4 xl:grid-cols-3">
      <section className="card flex flex-col gap-3">
        <h2 className="section-title">1. Choose the customer</h2>
        <form className="flex flex-col gap-2 sm:flex-row">
          <select key={customerId} name="customer" required defaultValue={customerId} aria-label="Customer" className="sm:flex-1">
            <option value="">Choose a customer</option>
            {customers.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <button className="btn btn-secondary">Next</button>
        </form>
      </section>

      {customerId && properties.length === 0 && (
        <div className="card xl:col-span-2">
          <EmptyState icon="my-visits" title="This customer has no properties">
            <Link href={`/customers/${customerId}`} className="link text-sm">Add one first</Link>
          </EmptyState>
        </div>
      )}
      {properties.length > 0 && (
        <section className="card flex flex-col gap-4 xl:col-span-2">
          <h2 className="section-title">2. Contract details</h2>
          <ActionForm key={customerId} action={createContract.bind(null, customerId)} submitLabel="Save as draft">
            <ContractFields properties={properties} covered={properties.map((p) => p.id)} />
          </ActionForm>
        </section>
      )}
      </div>
    </div>
  );
}
