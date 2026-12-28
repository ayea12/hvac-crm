"use server";

// Technicians change things only through two database functions, which check
// that the visit is assigned to them.
import { refresh } from "next/cache";
import type { FormState } from "@/components/action-form";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const failed = (previous: FormState, error: string): FormState => ({ error, saved: previous.saved });
const done = (previous: FormState): FormState => ({ error: "", saved: previous.saved + 1 });

export async function saveMyVisit(id: string, previous: FormState, formData: FormData): Promise<FormState> {
  await requireRole(["technician"]);
  const supabase = await createClient();
  const { error } = await supabase.rpc("update_my_visit", {
    p_visit_id: id,
    p_status: String(formData.get("status")),
    p_notes: String(formData.get("notes") ?? ""),
  });
  if (error) return failed(previous, "Could not save. The visit may have been reassigned.");
  refresh();
  return done(previous);
}

export async function tickMine(itemId: string, isDone: boolean, previous: FormState): Promise<FormState> {
  await requireRole(["technician"]);
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_checklist_item", { p_item_id: itemId, p_done: isDone });
  if (error) return failed(previous, "Could not save. The visit may have been reassigned.");
  refresh();
  return done(previous);
}
