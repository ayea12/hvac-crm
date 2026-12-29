import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Badge } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { money, shownStatus, type ContractStatus } from "@/lib/contracts";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { addRecord, deleteRecord, updateRecord } from "../actions";
import { CustomerFields, EquipmentFields, PropertyFields, type Customer, type Property } from "../fields";

function Toggle({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details>
      <summary className="link text-sm">{title}</summary>
      <div className="mt-2 flex flex-col gap-3">{children}</div>
    </details>
  );
}

export default async function CustomerPage({ params }: PageProps<"/customers/[id]">) {
  const user = await requireRole(["admin", "office"]);
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound();

  const supabase = await createClient();
  // One request fetches the customer, their properties, and each one's equipment.
  const { data, error } = await supabase
    .from("customers")
    .select("id, name, type, email, phone, notes, properties (id, label, address, equipment (id, type, brand, model, serial_number))")
    .eq("id", id)
    .order("label", { referencedTable: "properties" })
    .maybeSingle();
  if (error) throw new Error(`Could not load the customer: ${error.message}`);
  if (!data) notFound();
  const customer = data as unknown as Customer & { properties: Property[] };
  const isAdmin = user.role === "admin";

  const { data: contracts, error: contractError } = await supabase
    .from("contracts")
    .select("id, start_date, end_date, price, status")
    .eq("customer_id", id)
    .order("start_date", { ascending: false });
  if (contractError) throw new Error(`Could not load contracts: ${contractError.message}`);

  return (
    <div className="page">
      <section className="card flex flex-col gap-2">
        <h1 className="page-title">{customer.name}</h1>
        <p className="opacity-70">{[customer.type, customer.email, customer.phone].filter(Boolean).join(" · ")}</p>
        {customer.notes && <p>{customer.notes}</p>}
        <Toggle title="Edit customer">
          <ActionForm action={updateRecord.bind(null, "customers", customer.id)} submitLabel="Save">
            <CustomerFields customer={customer} />
          </ActionForm>
          {isAdmin && (
            <ActionForm action={deleteRecord.bind(null, "customers", customer.id)} submitLabel="Delete customer" confirmMessage="Delete this customer?" danger />
          )}
        </Toggle>
      </section>

      <section className="card flex flex-col gap-2">
        <h2 className="section-title">Contracts</h2>
        <ul className="list-disc pl-5">
          {contracts.map((k) => (
            <li key={k.id}>
              <Link href={`/contracts/${k.id}`} className="link">
                {formatDate(k.start_date)} to {formatDate(k.end_date)}
              </Link>
              {" "}<Badge status={shownStatus(k.status as ContractStatus, k.end_date)} /> {money(k.price)}
            </li>
          ))}
        </ul>
        <Link href={`/contracts/new?customer=${customer.id}`} className="link">New contract</Link>
      </section>

      <h2 className="section-title">Properties</h2>
      {customer.properties.map((property) => (
        <section key={property.id} className="card flex flex-col gap-2">
          <h3 className="font-semibold">{property.label}</h3>
          <p>{property.address}</p>
          <ul className="list-disc pl-5">
            {property.equipment.map((item) => (
              <li key={item.id}>
                {[item.type, item.brand, item.model, item.serial_number].filter(Boolean).join(" · ")}
                <Toggle title="Edit equipment">
                  <ActionForm action={updateRecord.bind(null, "equipment", item.id)} submitLabel="Save">
                    <EquipmentFields equipment={item} />
                  </ActionForm>
                  {isAdmin && (
                    <ActionForm action={deleteRecord.bind(null, "equipment", item.id)} submitLabel="Delete equipment" confirmMessage="Delete this equipment?" danger />
                  )}
                </Toggle>
              </li>
            ))}
          </ul>
          <Toggle title="Add equipment">
            <ActionForm action={addRecord.bind(null, "equipment", { property_id: property.id })} submitLabel="Add equipment" clearOnSave>
              <EquipmentFields />
            </ActionForm>
          </Toggle>
          <Toggle title="Edit property">
            <ActionForm action={updateRecord.bind(null, "properties", property.id)} submitLabel="Save">
              <PropertyFields property={property} />
            </ActionForm>
            {isAdmin && (
              <ActionForm action={deleteRecord.bind(null, "properties", property.id)} submitLabel="Delete property" confirmMessage="Delete this property?" danger />
            )}
          </Toggle>
        </section>
      ))}
      {customer.properties.length === 0 && <p>No properties yet.</p>}

      <Toggle title="Add a property">
        <ActionForm action={addRecord.bind(null, "properties", { customer_id: customer.id })} submitLabel="Add property" clearOnSave>
          <PropertyFields />
        </ActionForm>
      </Toggle>
    </div>
  );
}
