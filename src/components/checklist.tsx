import { ActionForm, type FormAction } from "@/components/action-form";
import { Icon } from "@/components/icons";

export type ChecklistItem = { id: string; description: string; done: boolean };

// One button per task. "tick" is a different function for staff and technicians.
export function Checklist({
  items,
  tick,
}: {
  items: ChecklistItem[];
  tick: (itemId: string, done: boolean) => FormAction;
}) {
  const done = items.filter((item) => item.done).length;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <div aria-hidden className="h-1.5 flex-1 rounded-full bg-slate-100">
          <div className="h-1.5 rounded-full bg-emerald-600" style={{ width: `${items.length ? (done / items.length) * 100 : 0}%` }} />
        </div>
        <span className="muted whitespace-nowrap">{done} of {items.length} done</span>
      </div>
      <ul className="flex flex-col divide-y">
        {items.map((item) => (
          <li key={item.id} className="flex items-center gap-3 py-2.5">
            <span aria-hidden className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${item.done ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300"}`}>
              {item.done && <Icon name="check" className="h-3 w-3" />}
            </span>
            <span className={`flex-1 text-sm ${item.done ? "text-slate-500" : ""}`}>
              {item.description}
              <span className="sr-only">{item.done ? " (done)" : " (not done)"}</span>
            </span>
            <ActionForm key={String(item.done)} action={tick(item.id, !item.done)} submitLabel={item.done ? "Undo" : "Done"} secondary small />
          </li>
        ))}
      </ul>
    </div>
  );
}
