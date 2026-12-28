import { ActionForm, type FormAction } from "@/components/action-form";

export type ChecklistItem = { id: string; description: string; done: boolean };

// One button per task. "tick" is a different function for staff and technicians.
export function Checklist({
  items,
  tick,
}: {
  items: ChecklistItem[];
  tick: (itemId: string, done: boolean) => FormAction;
}) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.id} className="flex items-center justify-between gap-3">
          <span>
            <span aria-hidden>{item.done ? "☑" : "☐"}</span> {item.description}
            <span className="sr-only">{item.done ? " (done)" : " (not done)"}</span>
          </span>
          <ActionForm key={String(item.done)} action={tick(item.id, !item.done)} submitLabel={item.done ? "Undo" : "Done"} />
        </li>
      ))}
    </ul>
  );
}
