import { today, type ContractStatus } from "@/lib/contracts";
import { createClient } from "@/lib/supabase/server";

export type RenewalState = "open" | "draft started" | "renewed" | "lost";

export type ContractRow = {
  id: string;
  end_date: string;
  price: number;
  status: ContractStatus;
  previous_contract_id: string | null;
  lost_on: string | null;
  lost_reason: string | null;
  customers: { name: string };
};

export function daysUntil(date: string) {
  return Math.round((Date.parse(date) - Date.parse(today())) / 86_400_000);
}

// The contract that replaces this one, if any.
export function renewalOf(id: string, all: { id: string; previous_contract_id: string | null; status: ContractStatus }[]) {
  return all.find((c) => c.previous_contract_id === id && c.status !== "cancelled");
}

// "Renewed" only counts once the replacement is active.
export function renewalState(contract: ContractRow, all: ContractRow[]): RenewalState {
  const next = renewalOf(contract.id, all);
  if (next?.status === "active") return "renewed";
  if (contract.lost_on) return "lost";
  return next ? "draft started" : "open";
}

export const groups = [
  { title: "Overdue (already ended)", from: -Infinity, to: -1 },
  { title: "Due within 7 days", from: 0, to: 7 },
  { title: "Due in 8 to 30 days", from: 8, to: 30 },
  { title: "Due in 31 to 60 days", from: 31, to: 60 },
];

export async function loadRenewals() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contracts")
    .select("id, end_date, price, status, previous_contract_id, lost_on, lost_reason, customers (name)")
    .order("end_date");
  if (error) throw new Error(`Could not load contracts: ${error.message}`);
  const all = data as unknown as ContractRow[];

  const due = all
    .filter((c) => c.status === "active")
    .map((c) => ({ ...c, state: renewalState(c, all), days: daysUntil(c.end_date) }))
    .filter((c) => c.days <= 60 && (c.state === "open" || c.state === "draft started"));
  const lost = all.filter((c) => c.status === "active" && renewalState(c, all) === "lost");
  return { all, due, lost };
}
