export type ContractStatus = "draft" | "active" | "cancelled";

// "Expired" is worked out from the end date, not stored, so it is never stale.
export function today() {
  return new Date().toISOString().slice(0, 10); // e.g. 2027-01-31
}

export function shownStatus(status: ContractStatus, endDate: string) {
  return status === "active" && endDate < today() ? "expired" : status;
}

export function money(amount: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
}

export function isId(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export type VisitStatus = "planned" | "scheduled" | "completed" | "missed" | "cancelled";

// A visit that should have happened by now but is still open.
export function shownVisitStatus(status: VisitStatus, date: string) {
  return (status === "planned" || status === "scheduled") && date < today() ? "overdue" : status;
}
