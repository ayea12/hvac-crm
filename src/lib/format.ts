// How dates and status words are shown on screen. The stored values don't change.

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-12-29" → "29 Dec". Written by hand so it looks the same on every computer.
export function formatDay(date: string) {
  const [, month, day] = date.slice(0, 10).split("-").map(Number);
  return `${day} ${months[month - 1]}`;
}

// "2026-12-29" → "29 Dec 2026"
export function formatDate(date: string) {
  return `${formatDay(date)} ${date.slice(0, 4)}`;
}

// "2026-12-29" → "Tuesday"
export function weekday(date: string) {
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" }).format(new Date(date));
}

// The database calls a visit with no technician "planned"; people see "Unassigned".
export function statusLabel(status: string) {
  if (status === "planned") return "Unassigned";
  return status.charAt(0).toUpperCase() + status.slice(1);
}
