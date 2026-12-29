"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/action-form";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const failed = (previous: FormState, error: string): FormState => ({ error, saved: previous.saved });

export async function renewContract(id: string, previous: FormState): Promise<FormState> {
  await requireRole(["admin", "office"]);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("renew_contract", { p_contract_id: id });
  if (error) return failed(previous, "Could not renew this contract.");
  redirect(`/contracts/${data}`);
}

export async function markLost(id: string, previous: FormState, formData: FormData): Promise<FormState> {
  await requireRole(["admin", "office"]);
  const supabase = await createClient();
  const { error } = await supabase.rpc("mark_contract_lost", {
    p_contract_id: id,
    p_reason: String(formData.get("reason") ?? ""),
  });
  if (error?.code === "55006") return failed(previous, "A renewal draft exists. An admin must delete it first.");
  if (error?.code === "22023") return failed(previous, "Give a reason.");
  if (error) return failed(previous, "Could not mark it lost.");
  refresh();
  return { error: "", saved: previous.saved + 1 };
}
