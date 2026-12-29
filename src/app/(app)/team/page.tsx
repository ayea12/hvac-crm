import { Avatar, PageHeader } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export default async function TeamPage() {
  await requireRole(["admin"]);

  const supabase = await createClient();
  const { data: staff, error } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .order("role");
  if (error) throw new Error(`Could not load staff: ${error.message}`);

  return (
    <div className="page">
      <PageHeader title="Team" description={`${staff.length} staff members. Roles are changed in the Supabase dashboard.`} />
      <div className="table-card">
        <table className="table table-stack">
          <thead>
            <tr><th>Name</th><th>Role</th></tr>
          </thead>
          <tbody>
            {staff.map((person) => (
              <tr key={person.id}>
                <td>
                  <span className="flex items-center gap-3 font-medium"><Avatar name={person.full_name} />{person.full_name}</span>
                </td>
                <td data-label="Role" className="capitalize">{person.role}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
