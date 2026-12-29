import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Checklist, type ChecklistItem } from "@/components/checklist";
import { Badge, EmptyState, PageHeader } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { isId, shownVisitStatus, type VisitStatus } from "@/lib/contracts";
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
      <PageHeader
        title={`Visit for ${visit.properties.customers.name}`}
        description={`${visit.properties.label} · ${visit.properties.address}`}
        back={{ href: "/schedule", label: "Schedule" }}
      >
        <div className="flex items-center gap-3">
          <Badge status={shownVisitStatus(visit.status, visit.scheduled_date)} />
          <Link href={`/contracts/${visit.contract_id}`} className="btn btn-secondary btn-sm">View contract</Link>
        </div>
      </PageHeader>

      {visit.status === "cancelled" ? (
        <div className="card"><EmptyState icon="missed" title="This visit was cancelled and cannot be changed." /></div>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <section className="card flex flex-col gap-4">
          <h2 className="section-title">Visit details</h2>
          <ActionForm
            // A new key after saving, so the boxes show the saved values.
            key={[visit.scheduled_date, visit.technician_id, visit.status, visit.notes].join()}
            action={saveVisit.bind(null, visit.id)}
            submitLabel="Save visit"
          >
            <label className="field">
              Date
              <input type="date" name="scheduled_date" required defaultValue={visit.scheduled_date} />
            </label>
            <label className="field">
              Technician
              <select name="technician_id" defaultValue={visit.technician_id ?? ""}>
                <option value="">Nobody yet</option>
                {technicians.map((t) => (
                  <option key={t.id} value={t.id}>{t.full_name}</option>
                ))}
              </select>
            </label>
            <label className="field">
              Status
              <select name="status" defaultValue={visit.status}>
                <option value="planned">{statusLabel("planned")}</option>
                <option value="scheduled">{statusLabel("scheduled")}</option>
                <option value="completed">{statusLabel("completed")}</option>
                <option value="missed">{statusLabel("missed")}</option>
              </select>
            </label>
            <label className="field">
              Notes
              <textarea name="notes" maxLength={2000} defaultValue={visit.notes ?? ""} />
            </label>
          </ActionForm>
          </section>
          <section className="card flex flex-col gap-3">
            <h2 className="section-title">Checklist</h2>
            <Checklist items={visit.visit_checklist_items} tick={(itemId, done) => tickAsStaff.bind(null, itemId, done)} />
          </section>
        </div>
      )}
    </div>
  );
}
