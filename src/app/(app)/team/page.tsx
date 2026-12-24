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
    <>
      <h1 className="text-2xl font-semibold">Team</h1>
      <ul className="mt-4 flex flex-col gap-2">
        {staff.map((person) => (
          <li key={person.id}>
            {person.full_name} <span className="opacity-70">({person.role})</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm opacity-70">Roles are changed in the Supabase dashboard.</p>
    </>
  );
}
