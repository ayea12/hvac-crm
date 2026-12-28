import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { Checklist, type ChecklistItem } from "@/components/checklist";
import { requireRole } from "@/lib/auth";
import { isId, type VisitStatus } from "@/lib/contracts";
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
    <div className="flex max-w-md flex-col gap-6">
      <Link href="/my-visits" className="underline">Back to My Visits</Link>
      <section className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{properties.customers.name}</h1>
        <p>{visit.scheduled_date} · {visit.status}</p>
        <p>{properties.label} · {properties.address}</p>
        {properties.customers.phone && <p>Phone: {properties.customers.phone}</p>}
      </section>

      <section>
        <h2 className="text-xl font-semibold">Equipment</h2>
        <ul className="list-disc pl-5">
          {properties.equipment.map((e) => (
            <li key={e.id}>{[e.type, e.brand, e.model, e.serial_number].filter(Boolean).join(" · ")}</li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-semibold">Checklist</h2>
        <Checklist items={visit.visit_checklist_items} tick={(itemId, done) => tickMine.bind(null, itemId, done)} />
      </section>

      <ActionForm key={[visit.status, visit.notes].join()} action={saveMyVisit.bind(null, visit.id)} submitLabel="Save">
        <label className="flex flex-col gap-1">
          Status
          <select name="status" defaultValue={visit.status} className="rounded border bg-transparent px-2 py-1">
            <option value="scheduled">scheduled</option>
            <option value="completed">completed</option>
            <option value="missed">missed</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          Notes
          <textarea name="notes" maxLength={2000} defaultValue={visit.notes ?? ""} className="rounded border px-2 py-1" />
        </label>
      </ActionForm>
    </div>
  );
}
