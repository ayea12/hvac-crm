"use server";

import { refresh } from "next/cache";
import type { FormState } from "@/components/action-form";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const failed = (previous: FormState, error: string): FormState => ({ error, saved: previous.saved });
const done = (previous: FormState): FormState => ({ error: "", saved: previous.saved + 1 });

export async function saveVisit(id: string, previous: FormState, formData: FormData): Promise<FormState> {
  await requireRole(["admin", "office"]);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("visits")
    .update({
      scheduled_date: String(formData.get("scheduled_date")),
      technician_id: String(formData.get("technician_id") ?? "") || null,
      status: String(formData.get("status")),
      notes: String(formData.get("notes") ?? "").trim() || null,
    })
    .eq("id", id)
    .select("id");
  if (error?.code === "23514") return failed(previous, "Assign a technician before marking it completed.");
  if (error || !data.length) return failed(previous, "Could not save the visit.");
  refresh();
  return done(previous);
}

export async function tickAsStaff(itemId: string, isDone: boolean, previous: FormState): Promise<FormState> {
  await requireRole(["admin", "office"]);
  const supabase = await createClient();
  const { data, error } = await supabase.from("visit_checklist_items").update({ done: isDone }).eq("id", itemId).select("id");
  if (error || !data.length) return failed(previous, "Could not save.");
  refresh();
  return done(previous);
}
