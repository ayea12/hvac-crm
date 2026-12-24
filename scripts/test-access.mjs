// Direct data requests to Supabase, bypassing the app's screens.
import { createClient } from "@supabase/supabase-js";
import { accounts, check, finish, key, url } from "./helpers.mjs";

const newClient = () => createClient(url, key, { auth: { persistSession: false } });
const NO_PERMISSION = "42501"; // Postgres code for "permission denied"
const denied = (name, { error }) =>
  check(name, error?.code === NO_PERMISSION, error ? `${error.code} ${error.message}` : "request was allowed");
const nobody = "00000000-0000-0000-0000-000000000000";

const settings = await (await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })).json();
check("public sign-up is off", settings.disable_signup === true, "turn it off in Supabase");

console.log("\n-- logged out");
const anon = newClient();
denied("cannot read profiles", await anon.from("profiles").select("*"));
denied("cannot add a profile", await anon.from("profiles").insert({ id: nobody, full_name: "x", role: "admin" }));
denied("cannot change profiles", await anon.from("profiles").update({ role: "admin" }).neq("id", nobody));

const users = {};
for (const [role, account] of Object.entries(accounts)) {
  const client = newClient();
  const { data, error } = await client.auth.signInWithPassword(account);
  check(`${role} can log in`, !error, error?.message);
  if (!error) users[role] = { client, id: data.user.id };
}
if (Object.keys(users).length < 3) finish();

for (const [role, { client, id }] of Object.entries(users)) {
  console.log(`\n-- ${role}`);
  const { data: rows, error } = await client.from("profiles").select("id, role");
  check("can read profiles", !error, error?.message);
  const own = rows?.find((r) => r.id === id);
  check(`has the ${role} role`, own?.role === role, `got ${own?.role}`);

  const ids = new Set(rows?.map((r) => r.id));
  if (role === "admin") {
    check("sees all three demo staff", Object.values(users).every((u) => ids.has(u.id)));
  } else if (role === "office") {
    check("sees only self and technicians", rows?.every((r) => r.id === id || r.role === "technician"));
    check("sees the technician", ids.has(users.technician.id));
    const other = await client.from("profiles").select("id").eq("id", users.admin.id);
    check("asking for the admin by id returns nothing", other.data?.length === 0);
  } else {
    check("sees only own row", rows?.length === 1 && ids.has(id), `saw ${rows?.length}`);
    for (const target of ["admin", "office"]) {
      const other = await client.from("profiles").select("id").eq("id", users[target].id);
      check(`asking for ${target} by id returns nothing`, other.data?.length === 0);
    }
  }

  denied("cannot change own role", await client.from("profiles").update({ role: role === "admin" ? "office" : "admin" }).eq("id", id));
  denied("cannot change own name", await client.from("profiles").update({ full_name: "Changed" }).eq("id", id));
  denied("cannot change others", await client.from("profiles").update({ role: "technician" }).neq("id", id));
  denied("cannot add a profile", await client.from("profiles").insert({ id: nobody, full_name: "x", role: "admin" }));
  denied("cannot delete profiles", await client.from("profiles").delete().eq("id", id));

  const helper = await client.rpc("current_user_role");
  check("cannot call the private helper", Boolean(helper.error));

  const after = await client.from("profiles").select("role").eq("id", id).single();
  check("role is unchanged afterwards", after.data?.role === role);
  await client.auth.signOut({ scope: "local" });
}
finish();
