import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Avatar, Disclosure, EmptyState, PageHeader, Pagination, SearchBar } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { paginate, param, withParams } from "@/lib/list";
import { createClient } from "@/lib/supabase/server";
import { createCustomer } from "./actions";
import { CustomerFields } from "./fields";

export default async function CustomersPage({ searchParams }: PageProps<"/customers">) {
  await requireRole(["admin", "office"]);
  const params = await searchParams;
  const search = param(params.q);
  const type = ["home", "business"].includes(param(params.type)) ? param(params.type) : "";

  const supabase = await createClient();
  let query = supabase.from("customers").select("id, name, type, email, phone").order("name");
  // % and _ are wildcards in searches, so treat typed ones as normal letters.
  if (search) query = query.ilike("name", `%${search.replace(/[\\%_]/g, "\\$&")}%`);
  if (type) query = query.eq("type", type);
  const { data: customers, error } = await query;
  if (error) throw new Error(`Could not load customers: ${error.message}`);
  const list = paginate(customers, params.page);
  const filtered = Boolean(search || type);

  return (
    <div className="page">
      <PageHeader title="Customers" description={`${list.total} ${list.total === 1 ? "customer" : "customers"}${filtered ? " found" : ""}`} />

      <div>
        <Disclosure title="Add a customer">
          <ActionForm action={createCustomer} submitLabel="Add customer">
            <CustomerFields />
          </ActionForm>
        </Disclosure>
      </div>

      <div className="table-card">
        <SearchBar search={search} placeholder="Search by name" clear={filtered ? "/customers" : undefined}>
          <select key={type} name="type" defaultValue={type} aria-label="Customer type">
            <option value="">All types</option>
            <option value="home">Home</option>
            <option value="business">Business</option>
          </select>
        </SearchBar>
        {list.total === 0 ? (
          <EmptyState icon="customers" title="No customers found" hint={filtered ? "Try a different search." : "Add your first customer above."} />
        ) : (
          <table className="table table-stack">
            <thead>
              <tr><th>Name</th><th>Type</th><th>Phone</th><th>Email</th></tr>
            </thead>
            <tbody>
              {list.rows.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link href={`/customers/${c.id}`} className="flex items-center gap-3 font-medium hover:text-blue-700">
                      <Avatar name={c.name} />
                      {c.name}
                    </Link>
                  </td>
                  <td data-label="Type" className="capitalize">{c.type}</td>
                  <td data-label="Phone" className="whitespace-nowrap">{c.phone ?? "—"}</td>
                  <td data-label="Email" className="break-all text-slate-600">{c.email ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <Pagination {...list} shown={list.rows.length} link={(page) => withParams("/customers", { q: search, type, page })} />
      </div>
    </div>
  );
}
