import Link from "next/link";
import { ActionForm } from "@/components/action-form";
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
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">New contract</h1>
      <form className="flex gap-2">
        <select key={customerId} name="customer" required defaultValue={customerId} aria-label="Customer" className="rounded border bg-transparent px-2 py-1">
          <option value="">Choose a customer</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <button className="rounded border px-3 py-1">Next</button>
      </form>

      {customerId && properties.length === 0 && (
        <p>
          This customer has no properties. <Link href={`/customers/${customerId}`} className="underline">Add one first.</Link>
        </p>
      )}
      {properties.length > 0 && (
        <ActionForm key={customerId} action={createContract.bind(null, customerId)} submitLabel="Save as draft">
          <ContractFields properties={properties} covered={properties.map((p) => p.id)} />
        </ActionForm>
      )}
    </div>
  );
}
