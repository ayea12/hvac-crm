"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/action-form";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

const failed = (previous: FormState, error: string): FormState => ({ error, saved: previous.saved });
const done = (previous: FormState): FormState => ({ error: "", saved: previous.saved + 1 });

function read(formData: FormData) {
  return {
    values: {
      start_date: String(formData.get("start_date")),
      visits_per_year: Number(formData.get("visits_per_year")),
      price: Number(formData.get("price")),
    },
    properties: formData.getAll("property").map(String),
  };
}

export async function createContract(customerId: string, previous: FormState, formData: FormData): Promise<FormState> {
  await requireRole(["admin", "office"]);
  const { values, properties } = read(formData);
  if (!properties.length) return failed(previous, "Choose at least one property.");

  const supabase = await createClient();
  const { data, error } = await supabase.from("contracts").insert({ ...values, customer_id: customerId }).select("id").single();
  if (error) return failed(previous, "Could not save the contract. Check the values.");

  const links = properties.map((property_id) => ({ contract_id: data.id, property_id, customer_id: customerId }));
  const { error: linkError } = await supabase.from("contract_properties").insert(links);
  // The draft exists even if this failed, so go to it and fix it there.
  redirect(`/contracts/${data.id}${linkError ? "?missing=1" : ""}`);
}

export async function updateContract(id: string, customerId: string, previous: FormState, formData: FormData): Promise<FormState> {
  await requireRole(["admin", "office"]);
  const { values, properties } = read(formData);
  if (!properties.length) return failed(previous, "Choose at least one property.");

  const supabase = await createClient();
  const { data, error } = await supabase.from("contracts").update(values).eq("id", id).select("id");
  if (error || !data.length) return failed(previous, "Could not save. Only drafts can be edited.");

  // Make the covered properties match the ticked boxes.
  const current = await supabase.from("contract_properties").select("property_id").eq("contract_id", id);
  if (current.error) return failed(previous, "Could not load the covered properties.");
  const had = current.data.map((row) => row.property_id as string);
  const remove = had.filter((p) => !properties.includes(p));
  const add = properties.filter((p) => !had.includes(p));

  if (add.length) {
    const result = await supabase.from("contract_properties").insert(add.map((property_id) => ({ contract_id: id, property_id, customer_id: customerId })));
    if (result.error) return failed(previous, "Could not add a property.");
  }
  if (remove.length) {
    const result = await supabase.from("contract_properties").delete().eq("contract_id", id).in("property_id", remove);
    if (result.error) return failed(previous, "Could not remove a property.");
  }
  refresh();
  return done(previous);
}

export async function activateContract(id: string, previous: FormState): Promise<FormState> {
  await requireRole(["admin", "office"]);
  const supabase = await createClient();
  // rpc = "run this database function".
  const { error } = await supabase.rpc("activate_contract", { p_contract_id: id });
  if (error?.code === "22023") return failed(previous, "Add at least one property first.");
  if (error?.code === "55000") return failed(previous, "This contract was already activated. Reload the page.");
  if (error) return failed(previous, "Could not activate the contract.");
  refresh();
  return done(previous);
}

export async function cancelContract(id: string, previous: FormState): Promise<FormState> {
  await requireRole(["admin", "office"]);
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_contract", { p_contract_id: id });
  if (error) return failed(previous, "Could not cancel the contract.");
  refresh();
  return done(previous);
}

export async function deleteContract(id: string, previous: FormState): Promise<FormState> {
  await requireRole(["admin"]);
  const supabase = await createClient();
  const { data, error } = await supabase.from("contracts").delete().eq("id", id).select("id");
  if (error || !data.length) return failed(previous, "Could not delete. Only drafts and cancelled contracts with no completed visits can be deleted.");
  redirect("/contracts");
}
