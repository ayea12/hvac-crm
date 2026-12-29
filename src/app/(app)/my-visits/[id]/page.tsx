import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Checklist, type ChecklistItem } from "@/components/checklist";
import { Icon } from "@/components/icons";
import { Badge, EmptyState, PageHeader } from "@/components/ui";
import { requireRole } from "@/lib/auth";
import { isId, shownVisitStatus, type VisitStatus } from "@/lib/contracts";
import { formatDate, statusLabel } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { saveMyVisit, tickMine } from "../actions";

export default async function MyVisitPage({ params }: PageProps<"/my-visits/[id]">) {
  await requireRole(["technician"]);
  const { id } = await params;
  if (!isId(id)) notFound();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("visits")
    .select("id, scheduled_date, status, notes, properties (label, address, customers (name, phone), equipment (id, type, brand, model, serial_number)), visit_checklist_items (id, description, done)")
    .eq("id", id)
    .order("position", { referencedTable: "visit_checklist_items" })
    .maybeSingle();
  if (error) throw new Error(`Could not load the visit: ${error.message}`);
  // Someone else's visit looks exactly like one that does not exist.
  if (!data) notFound();
  const visit = data as unknown as {
    id: string;
    scheduled_date: string;
    status: VisitStatus;
    notes: string | null;
    properties: {
      label: string;
      address: string;
      customers: { name: string; phone: string | null };
      equipment: { id: string; type: string; brand: string | null; model: string | null; serial_number: string | null }[];
    };
    visit_checklist_items: ChecklistItem[];
  };
  const { properties } = visit;

  return (
    <div className="page">
      <PageHeader title={properties.customers.name} description={`${properties.label} · ${properties.address}`} back={{ href: "/my-visits", label: "Back to My Visits" }} />

      {/* One column on a phone, two on a wide screen. */}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <section className="card flex flex-col gap-3">
            <p className="flex items-center justify-between gap-2">
              <strong>{formatDate(visit.scheduled_date)}</strong>
              <Badge status={shownVisitStatus(visit.status, visit.scheduled_date)} />
            </p>
            {properties.customers.phone && (
              <p className="flex items-center gap-2 border-t pt-3 text-sm">
                <Icon name="phone" className="h-4 w-4 text-slate-400" />
                <span>Phone: <a href={`tel:${properties.customers.phone}`} className="link">{properties.customers.phone}</a></span>
              </p>
            )}
          </section>
          <section className="card flex flex-col gap-2">
            <h2 className="section-title">Equipment</h2>
            {properties.equipment.length === 0 && <EmptyState icon="equipment" title="No equipment recorded" />}
            <ul className="divide-y">
              {properties.equipment.map((e) => (
                <li key={e.id} className="flex items-start gap-2 py-2.5 text-sm">
                  <Icon name="equipment" className="mt-0.5 h-4 w-4 text-slate-400" />
                  {[e.type, e.brand, e.model, e.serial_number].filter(Boolean).join(" · ")}
                </li>
              ))}
            </ul>
          </section>
        </div>
        <div className="flex flex-col gap-4">
          <section className="card flex flex-col gap-3">
            <h2 className="section-title">Checklist</h2>
            <Checklist items={visit.visit_checklist_items} tick={(itemId, done) => tickMine.bind(null, itemId, done)} />
          </section>
          <section className="card flex flex-col gap-3">
            <h2 className="section-title">Update visit</h2>
            <ActionForm key={[visit.status, visit.notes].join()} action={saveMyVisit.bind(null, visit.id)} submitLabel="Save">
              <label className="field">
                Status
                <select name="status" defaultValue={visit.status}>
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
        </div>
      </div>
    </div>
  );
}
