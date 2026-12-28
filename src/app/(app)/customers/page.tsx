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
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Customers</h1>

      <form className="flex gap-2">
        <input name="q" defaultValue={search} placeholder="Search by name" aria-label="Search by name" className="rounded border px-2 py-1" />
        <button className="rounded border px-3 py-1">Search</button>
      </form>

      <details>
        <summary className="cursor-pointer underline">Add a customer</summary>
        <div className="mt-3">
          <ActionForm action={createCustomer} submitLabel="Add customer">
            <CustomerFields />
          </ActionForm>
        </div>
      </details>

      {customers.length === 0 ? (
        <p>No customers found.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {customers.map((c) => (
            <li key={c.id}>
              <Link href={`/customers/${c.id}`} className="underline">{c.name}</Link>
              <span className="opacity-70"> · {c.type}{c.phone && ` · ${c.phone}`}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
