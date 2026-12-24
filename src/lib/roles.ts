export type Role = "admin" | "office" | "technician";

export type Section = {
  slug: string;
  label: string;
  roles: Role[];
};

// One list drives both the menu and the page permission checks.
export const sections: Section[] = [
  { slug: "dashboard", label: "Dashboard", roles: ["admin", "office"] },
  { slug: "customers", label: "Customers", roles: ["admin", "office"] },
  { slug: "contracts", label: "Contracts", roles: ["admin", "office"] },
  { slug: "schedule", label: "Schedule", roles: ["admin", "office"] },
  { slug: "renewals", label: "Renewals", roles: ["admin", "office"] },
  { slug: "team", label: "Team", roles: ["admin"] },
  { slug: "my-visits", label: "My Visits", roles: ["technician"] },
];

export function sectionsFor(role: Role) {
  return sections.filter((section) => section.roles.includes(role));
}

export function homeFor(role: Role) {
  return `/${sectionsFor(role)[0].slug}`;
}
