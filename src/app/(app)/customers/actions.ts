"use server";

// These run on the server. Anyone can send a request to a server action, so
// each one checks the role first. The database rules check again.
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/components/action-form";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

type Table = "customers" | "properties" | "equipment";

const columns: Record<Table, string[]> = {
  customers: ["name", "type", "email", "phone", "notes"],
  properties: ["label", "address"],
  equipment: ["type", "brand", "model", "serial_number"],
};

// Take only the fields we expect. Empty boxes are stored as "no value".
function read(table: Table, formData: FormData) {
  return Object.fromEntries(
    columns[table].map((name) => [name, String(formData.get(name) ?? "").trim() || null]),
  );
}

const failed = (previous: FormState, error: string): FormState => ({ error, saved: previous.saved });

export async function createCustomer(previous: FormState, formData: FormData): Promise<FormState> {
  await requireRole(["admin", "office"]);
  const supabase = await createClient();
  const { data, error } = await supabase.from("customers").insert(read("customers", formData)).select("id").single();
  if (error) return failed(previous, "Could not save the customer.");
  redirect(`/customers/${data.id}`);
}

// "link" says which customer or property the new row belongs to.
export async function addRecord(
  table: "properties" | "equipment",
  link: { customer_id: string } | { property_id: string },
  previous: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireRole(["admin", "office"]);
  const supabase = await createClient();
  const { error } = await supabase.from(table).insert({ ...read(table, formData), ...link });
  if (error) return failed(previous, "Could not save. Check the required fields.");
  refresh();
  return { error: "", saved: previous.saved + 1 };
}

export async function updateRecord(table: Table, id: string, previous: FormState, formData: FormData): Promise<FormState> {
  await requireRole(["admin", "office"]);
  const supabase = await createClient();
  // .select() returns the changed rows. None means the rules blocked it.
  const { data, error } = await supabase.from(table).update(read(table, formData)).eq("id", id).select("id");
  if (error || !data.length) return failed(previous, "Could not save your changes.");
  refresh();
  return { error: "", saved: previous.saved + 1 };
}

export async function deleteRecord(table: Table, id: string, previous: FormState): Promise<FormState> {
  await requireRole(["admin"]);
  const supabase = await createClient();
  const { data, error } = await supabase.from(table).delete().eq("id", id).select("id");
  // Something else still points at this row. The code depends on the
  // Postgres version.
  if (error?.code === "23503" || error?.code === "23001") return failed(previous, "Still in use. Remove its properties, equipment or contracts first.");
  if (error || !data.length) return failed(previous, "Could not delete.");
  if (table === "customers") redirect("/customers");
  refresh();
  return { error: "", saved: previous.saved + 1 };
}
