import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Icon } from "@/components/icons";
import { Avatar, Badge, Disclosure, EmptyState, PageHeader } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { money, shownStatus, type ContractStatus } from "@/lib/contracts";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { addRecord, deleteRecord, updateRecord } from "../actions";
import { CustomerFields, EquipmentFields, PropertyFields, type Customer, type Property } from "../fields";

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
      <PageHeader title={customer.name} description={customer.type === "home" ? "Home customer" : "Business customer"} back={{ href: "/customers", label: "Customers" }} />

      <section className="card flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={customer.name} large />
          <dl className="grid flex-1 gap-3 text-sm sm:grid-cols-2">
            <div><dt className="muted">Email</dt><dd className="break-all font-medium">{customer.email ?? "—"}</dd></div>
            <div><dt className="muted">Phone</dt><dd className="font-medium">{customer.phone ?? "—"}</dd></div>
          </dl>
        </div>
        {customer.notes && <p className="rounded-lg bg-slate-50 p-3 text-sm">{customer.notes}</p>}
        <Disclosure title="Edit customer" icon="edit">
          <ActionForm action={updateRecord.bind(null, "customers", customer.id)} submitLabel="Save">
            <CustomerFields customer={customer} />
          </ActionForm>
          {isAdmin && (
            <ActionForm action={deleteRecord.bind(null, "customers", customer.id)} submitLabel="Delete customer" confirmMessage="Delete this customer?" danger />
          )}
        </Disclosure>
      </section>

      <section className="table-card">
        <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
          <h2 className="section-title">Contracts</h2>
          <Link href={`/contracts/new?customer=${customer.id}`} className="btn btn-primary btn-sm">
            <Icon name="plus" className="h-3.5 w-3.5" />
            New contract
          </Link>
        </div>
        {contracts.length === 0 ? (
          <EmptyState icon="contracts" title="No contracts yet" />
        ) : (
          <table className="table table-stack">
            <thead>
              <tr><th>Term</th><th>Status</th><th>Price</th></tr>
            </thead>
            <tbody>
              {contracts.map((k) => (
                <tr key={k.id}>
                  <td>
                    <Link href={`/contracts/${k.id}`} className="link">
                      {formatDate(k.start_date)} to {formatDate(k.end_date)}
                    </Link>
                  </td>
                  <td data-label="Status"><Badge status={shownStatus(k.status as ContractStatus, k.end_date)} /></td>
                  <td data-label="Price">{money(k.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <div className="flex flex-col gap-3">
        <h2 className="section-title">Properties ({customer.properties.length})</h2>
        {customer.properties.length === 0 && <div className="card"><EmptyState icon="my-visits" title="No properties yet" hint="Add the first address below." /></div>}
        <div className="grid items-start gap-4 lg:grid-cols-2">
          {customer.properties.map((property) => (
            <section key={property.id} className="card flex flex-col gap-4">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700"><Icon name="my-visits" /></span>
                <div>
                  <h3 className="font-semibold">{property.label}</h3>
                  <p className="muted">{property.address}</p>
                </div>
              </div>
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Equipment</h4>
                {property.equipment.length === 0 && <p className="muted mt-1">No equipment recorded.</p>}
                <ul className="divide-y">
                  {property.equipment.map((item) => (
                    <li key={item.id} className="flex flex-col gap-2 py-3">
                      <span className="flex items-start gap-2 text-sm">
                        <Icon name="equipment" className="mt-0.5 h-4 w-4 text-slate-400" />
                        {[item.type, item.brand, item.model, item.serial_number].filter(Boolean).join(" · ")}
                      </span>
                      <Disclosure title="Edit equipment" icon="edit">
                        <ActionForm action={updateRecord.bind(null, "equipment", item.id)} submitLabel="Save">
                          <EquipmentFields equipment={item} />
                        </ActionForm>
                        {isAdmin && (
                          <ActionForm action={deleteRecord.bind(null, "equipment", item.id)} submitLabel="Delete equipment" confirmMessage="Delete this equipment?" danger />
                        )}
                      </Disclosure>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-col gap-2 border-t pt-3">
                <Disclosure title="Add equipment">
                  <ActionForm action={addRecord.bind(null, "equipment", { property_id: property.id })} submitLabel="Add equipment" clearOnSave>
                    <EquipmentFields />
                  </ActionForm>
                </Disclosure>
                <Disclosure title="Edit property" icon="edit">
                  <ActionForm action={updateRecord.bind(null, "properties", property.id)} submitLabel="Save">
                    <PropertyFields property={property} />
                  </ActionForm>
                  {isAdmin && (
                    <ActionForm action={deleteRecord.bind(null, "properties", property.id)} submitLabel="Delete property" confirmMessage="Delete this property?" danger />
                  )}
                </Disclosure>
              </div>
            </section>
          ))}
        </div>
        <Disclosure title="Add a property">
          <ActionForm action={addRecord.bind(null, "properties", { customer_id: customer.id })} submitLabel="Add property" clearOnSave>
            <PropertyFields />
          </ActionForm>
        </Disclosure>
      </div>
    </div>
  );
}
