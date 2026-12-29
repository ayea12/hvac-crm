import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createCustomer } from "./actions";
import { CustomerFields } from "./fields";

export default async function CustomersPage({ searchParams }: PageProps<"/customers">) {
  await requireRole(["admin", "office"]);
  const { q } = await searchParams;
  const search = typeof q === "string" ? q.trim() : "";

  const supabase = await createClient();
  let query = supabase.from("customers").select("id, name, type, phone").order("name");
  // % and _ are wildcards in searches, so treat typed ones as normal letters.
  if (search) query = query.ilike("name", `%${search.replace(/[\\%_]/g, "\\$&")}%`);
  const { data: customers, error } = await query;
  if (error) throw new Error(`Could not load customers: ${error.message}`);

  return (
    <div className="page">
      <h1 className="page-title">Customers</h1>

      <form className="flex flex-wrap gap-2">
        <input name="q" defaultValue={search} placeholder="Search by name" aria-label="Search by name" />
        <button className="btn btn-secondary">Search</button>
      </form>

      <details className="card">
        <summary className="link">Add a customer</summary>
        <div className="mt-3">
          <ActionForm action={createCustomer} submitLabel="Add customer">
            <CustomerFields />
          </ActionForm>
        </div>
      </details>

      {customers.length === 0 ? (
        <p className="card">No customers found.</p>
      ) : (
        <div className="table-card">
          <table className="table">
            <thead>
              <tr><th>Name</th><th>Type</th><th>Phone</th></tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id}>
                  <td><Link href={`/customers/${c.id}`} className="link">{c.name}</Link></td>
                  <td className="capitalize">{c.type}</td>
                  <td className="whitespace-nowrap">{c.phone}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
