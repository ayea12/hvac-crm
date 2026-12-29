import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Checklist, type ChecklistItem } from "@/components/checklist";
import { requireRole } from "@/lib/auth";
import { isId, type VisitStatus } from "@/lib/contracts";
import { statusLabel } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { saveVisit, tickAsStaff } from "../actions";

export default async function StaffVisitPage({ params }: PageProps<"/schedule/[id]">) {
  await requireRole(["admin", "office"]);
  const { id } = await params;
  if (!isId(id)) notFound();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("visits")
    .select("id, contract_id, scheduled_date, status, technician_id, notes, properties (label, address, customers (name)), visit_checklist_items (id, description, done)")
    .eq("id", id)
    .order("position", { referencedTable: "visit_checklist_items" })
    .maybeSingle();
  if (error) throw new Error(`Could not load the visit: ${error.message}`);
  if (!data) notFound();
  const visit = data as unknown as {
    id: string;
    contract_id: string;
    scheduled_date: string;
    status: VisitStatus;
    technician_id: string | null;
    notes: string | null;
    properties: { label: string; address: string; customers: { name: string } };
    visit_checklist_items: ChecklistItem[];
  };

  const { data: technicians, error: staffError } = await supabase
    .from("profiles").select("id, full_name").eq("role", "technician").order("full_name");
  if (staffError) throw new Error(`Could not load technicians: ${staffError.message}`);

  return (
    <div className="page">
      <section className="card flex flex-col gap-1">
        <h1 className="page-title">Visit for {visit.properties.customers.name}</h1>
        <p>{visit.properties.label} · {visit.properties.address}</p>
        <Link href={`/contracts/${visit.contract_id}`} className="link">View contract</Link>
      </section>

      {visit.status === "cancelled" ? (
        <p>This visit was cancelled and cannot be changed.</p>
      ) : (
        <>
          <ActionForm
            // A new key after saving, so the boxes show the saved values.
            key={[visit.scheduled_date, visit.technician_id, visit.status, visit.notes].join()}
            action={saveVisit.bind(null, visit.id)}
            submitLabel="Save visit"
          >
            <label className="flex flex-col gap-1">
              Date
              <input type="date" name="scheduled_date" required defaultValue={visit.scheduled_date} />
            </label>
            <label className="flex flex-col gap-1">
              Technician
              <select name="technician_id" defaultValue={visit.technician_id ?? ""}>
                <option value="">Nobody yet</option>
                {technicians.map((t) => (
                  <option key={t.id} value={t.id}>{t.full_name}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              Status
              <select name="status" defaultValue={visit.status}>
                <option value="planned">{statusLabel("planned")}</option>
                <option value="scheduled">{statusLabel("scheduled")}</option>
                <option value="completed">{statusLabel("completed")}</option>
                <option value="missed">{statusLabel("missed")}</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              Notes
              <textarea name="notes" maxLength={2000} defaultValue={visit.notes ?? ""} />
            </label>
          </ActionForm>
          <section className="card flex max-w-md flex-col gap-3">
            <h2 className="section-title">Checklist</h2>
            <Checklist items={visit.visit_checklist_items} tick={(itemId, done) => tickAsStaff.bind(null, itemId, done)} />
          </section>
        </>
      )}
    </div>
  );
}
