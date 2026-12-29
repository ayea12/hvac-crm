// Logs in as each role and requests every screen. Needs "npm run dev" running.
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { accounts, check, finish, key, secondTechnician, url } from "./helpers.mjs";

const app = process.env.APP_URL ?? "http://localhost:3000";
const allowed = {
  admin: ["dashboard", "customers", "contracts", "schedule", "renewals", "team"],
  office: ["dashboard", "customers", "contracts", "schedule", "renewals"],
  technician: ["my-visits"],
};
const all = [...allowed.admin, "my-visits"];

async function get(path, cookie = "") {
  const res = await fetch(app + path, { headers: { cookie }, redirect: "manual" });
  const location = res.headers.get("location");
  return { status: res.status, to: location && new URL(location, app).pathname, html: await res.text() };
}

// Log in the same way the app does, keeping the cookies in memory.
async function cookieFor(account) {
  const jar = new Map();
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (list) => list.forEach(({ name, value }) => jar.set(name, value)),
    },
  });
  const { error } = await supabase.auth.signInWithPassword(account);
  if (error) return null;
  await new Promise((resolve) => setTimeout(resolve, 100)); // let cookies be saved
  return [...jar].map(([name, value]) => `${name}=${value}`).join("; ");
}

console.log("-- logged out");
for (const path of ["/", ...all.map((s) => `/${s}`)]) {
  const res = await get(path);
  check(`${path} sends you to login`, res.status === 307 && res.to === "/login", `${res.status} ${res.to}`);
}

for (const [role, account] of Object.entries(accounts)) {
  console.log(`\n-- ${role}`);
  const cookie = await cookieFor(account);
  check(`${role} can log in`, Boolean(cookie));
  if (!cookie) continue;
  const home = `/${allowed[role][0]}`;
  for (const section of all) {
    const res = await get(`/${section}`, cookie);
    if (allowed[role].includes(section)) {
      check(`can open /${section}`, res.status === 200, `${res.status} ${res.to}`);
    } else {
      check(`blocked from /${section}`, res.status === 307 && res.to === home, `${res.status} ${res.to}`);
    }
  }
  // A single customer's page, using a demo customer.
  const page = await get("/customers/c0000000-0000-4000-8000-000000000001", cookie);
  if (role === "technician") {
    check("blocked from a customer page", page.status === 307 && page.to === home, `${page.status} ${page.to}`);
    check("customer name is not sent", !page.html.includes("Jordan Rivera"));
  } else {
    check("can open a customer page", page.status === 200 && page.html.includes("Jordan Rivera"), `${page.status}`);
    check(`delete button ${role === "admin" ? "shown" : "hidden"}`, page.html.includes("Delete customer") === (role === "admin"));
  }
  // Contract pages, using a demo contract.
  for (const path of ["/contracts/new", "/contracts/d0000000-0000-4000-8000-000000000001"]) {
    const res = await get(path, cookie);
    if (role === "technician") {
      check(`blocked from ${path}`, res.status === 307 && res.to === home, `${res.status} ${res.to}`);
      check("no contract details are sent", !res.html.includes("Jordan Rivera"));
    } else {
      check(`can open ${path}`, res.status === 200 && res.html.includes("Jordan Rivera"), `${res.status}`);
    }
  }
  // Renewals and dashboard must not leak anything to technicians.
  for (const path of ["/renewals", "/dashboard"]) {
    const res = await get(path, cookie);
    const hasRenewals = res.html.includes("Due within 7 days");
    check(`${path} ${role === "technician" ? "sends no renewal data" : "shows renewal groups"}`, hasRenewals === (role !== "technician"), `${res.status}`);
  }
  const { html } = await get(home, cookie);
  const menu = all.filter((s) => html.includes(`href="/${s}"`));
  check("menu shows only this role's sections", menu.join() === allowed[role].join(), menu.join());
}
console.log("\n-- technician visit pages");
const second = secondTechnician();
const logins = [accounts.technician, second, accounts.office];
const visitIds = [];
for (const account of logins.slice(0, 2)) {
  const client = createClient(url, key, { auth: { persistSession: false } });
  await client.auth.signInWithPassword(account);
  const { data } = await client.from("visits").select("id").eq("status", "scheduled").limit(1);
  visitIds.push(data?.[0]?.id);
  await client.auth.signOut({ scope: "local" });
}
check("both technicians have an upcoming visit", visitIds.every(Boolean), "assign one to each");
const [mine, theirs] = visitIds;
const [first, other, office] = await Promise.all(logins.map(cookieFor));
if (mine && theirs) {
  for (const [name, cookie, own, notOwn] of [["technician", first, mine, theirs], ["technician2", other, theirs, mine]]) {
    check(`${name} can open own visit`, (await get(`/my-visits/${own}`, cookie)).status === 200);
    const blocked = await get(`/my-visits/${notOwn}`, cookie);
    check(`${name} cannot open the other's visit`, !blocked.html.includes("Checklist") && !blocked.html.includes("Phone:"), `${blocked.status}`);
    const staffPage = await get(`/schedule/${own}`, cookie);
    check(`${name} blocked from the staff visit page`, staffPage.status === 307, `${staffPage.status}`);
  }
  check("office can open a visit", (await get(`/schedule/${mine}`, office)).status === 200);
  const wrong = await get(`/my-visits/${mine}`, office);
  check("office is sent away from My Visits", wrong.status === 307, `${wrong.status}`);
}
finish();
