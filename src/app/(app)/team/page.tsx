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
      <h1 className="page-title">Team</h1>
      <div className="table-card">
        <table className="table">
          <thead>
            <tr><th>Name</th><th>Role</th></tr>
          </thead>
          <tbody>
            {staff.map((person) => (
              <tr key={person.id}>
                <td className="font-medium">{person.full_name}</td>
                <td className="capitalize">{person.role}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">Roles are changed in the Supabase dashboard.</p>
    </div>
  );
}
