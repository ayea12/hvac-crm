// Direct data requests against contracts and visits, including the database
// functions. Creates temporary "ZZ contract test" records and removes them.
import { createClient } from "@supabase/supabase-js";
import { accounts, check, finish, key, url } from "./helpers.mjs";

const newClient = () => createClient(url, key, { auth: { persistSession: false } });
const NO_PERMISSION = "42501";
const WRONG_STATE = "55000";
const MARK = "ZZ contract test";
const nobody = "00000000-0000-0000-0000-000000000000";
const code = (result) => result.error?.code ?? "allowed";
const refused = (name, result, expected = NO_PERMISSION) => check(name, result.error?.code === expected, code(result));

const users = {};
for (const [role, account] of Object.entries(accounts)) {
  const client = newClient();
  const { error } = await client.auth.signInWithPassword(account);
  check(`${role} can log in`, !error, error?.message);
  users[role] = client;
}
const { admin, office, technician } = users;

async function insert(client, table, row) {
  const { data, error } = await client.from(table).insert(row).select().single();
  if (error) throw new Error(`could not add to ${table}: ${error.message}`);
  return data;
}
const visitsOf = async (id) => (await admin.from("visits").select("*").eq("contract_id", id).order("scheduled_date")).data;
const statusOf = async (id) => (await admin.from("contracts").select("status").eq("id", id).single()).data?.status;

async function cleanUp() {
  const { data: customers } = await admin.from("customers").select("id").like("name", `${MARK}%`);
  for (const { id } of customers ?? []) {
    const { data: contracts } = await admin.from("contracts").select("id, status").eq("customer_id", id);
    for (const contract of contracts ?? []) {
      if (contract.status === "active") await admin.rpc("cancel_contract", { p_contract_id: contract.id });
      await admin.from("contracts").delete().eq("id", contract.id);
    }
    await admin.from("properties").delete().eq("customer_id", id);
    await admin.from("customers").delete().eq("id", id);
  }
  const left = await admin.from("customers").select("id").like("name", `${MARK}%`);
  check("test records removed", left.data?.length === 0, `${left.data?.length} left`);
}

await cleanUp(); // in case an earlier run was interrupted
try {
  const customer = await insert(admin, "customers", { name: MARK, type: "business" });
  const other = await insert(admin, "customers", { name: `${MARK} other`, type: "home" });
  const property = async (owner, label) => insert(admin, "properties", { customer_id: owner.id, label, address: "1 Test Street" });
  const [first, second] = [await property(customer, "A"), await property(customer, "B")];
  const foreign = await property(other, "C");

  const values = { customer_id: customer.id, start_date: "2030-01-15", visits_per_year: 4, price: 100 };
  const link = (contract, p) => ({ contract_id: contract.id, property_id: p.id, customer_id: customer.id });
  async function draft(client, properties = [first, second]) {
    const contract = await insert(client, "contracts", values);
    for (const p of properties) await insert(client, "contract_properties", link(contract, p));
    return contract;
  }
  const newVisit = (contract) => ({ contract_id: contract.id, property_id: first.id, visit_number: 99, scheduled_date: "2030-02-01" });

  console.log("\n-- logged out");
  const anon = newClient();
  for (const table of ["contracts", "contract_properties", "visits"]) {
    const column = table === "contracts" ? "id" : "contract_id";
    refused(`cannot read ${table}`, await anon.from(table).select("*"));
    refused(`cannot add ${table}`, await anon.from(table).insert({ [column]: nobody }));
    refused(`cannot change ${table}`, await anon.from(table).update({ [column]: nobody }).eq(column, nobody));
    refused(`cannot delete ${table}`, await anon.from(table).delete().eq(column, nobody));
  }
  for (const fn of ["activate_contract", "cancel_contract"]) {
    refused(`cannot call ${fn}`, await anon.rpc(fn, { p_contract_id: nobody }));
  }

  for (const [role, client] of [["admin", admin], ["office", office]]) {
    console.log(`\n-- ${role}`);
    const contract = await draft(client);
    check("can add a draft covering two properties", contract.status === "draft");
    check("end date is 12 months later", contract.end_date === "2031-01-14", contract.end_date);
    const edit = await client.from("contracts").update({ price: 150 }).eq("id", contract.id).select("id");
    check("can edit a draft", edit.data?.length === 1, edit.error?.message);
    refused("cannot set status by editing", await client.from("contracts").update({ status: "active" }).eq("id", contract.id));
    refused("cannot create a contract already active", await client.from("contracts").insert({ ...values, status: "active" }));
    refused("cannot cover another customer's property", await client.from("contract_properties").insert(link(contract, foreign)), "23503");

    const activated = await client.rpc("activate_contract", { p_contract_id: contract.id });
    check("can activate", activated.data === 8, activated.error?.message ?? activated.data);
    const visits = await visitsOf(contract.id);
    check("8 visits created (2 properties x 4)", visits.length === 8, visits.length);
    const dates = [...new Set(visits.map((v) => v.scheduled_date))].join();
    check("visits are 3 months apart", dates === "2030-01-15,2030-04-15,2030-07-15,2030-10-15", dates);

    refused("second activation is refused", await client.rpc("activate_contract", { p_contract_id: contract.id }), WRONG_STATE);
    check("still 8 visits", (await visitsOf(contract.id)).length === 8);

    const locked = await client.from("contracts").update({ price: 1 }).eq("id", contract.id).select("id");
    check("cannot edit an active contract", locked.data?.length === 0);
    const unlink = await client.from("contract_properties").delete().eq("contract_id", contract.id).select();
    check("cannot remove its properties", unlink.data?.length === 0);
    const gone = await client.from("contracts").delete().eq("id", contract.id).select("id");
    check("cannot delete an active contract", gone.data?.length === 0);
    refused("cannot add a visit directly", await client.from("visits").insert(newVisit(contract)));
    refused("cannot move visits to another contract", await client.from("visits").update({ contract_id: nobody }).eq("contract_id", contract.id));
    refused("cannot delete a visit directly", await client.from("visits").delete().eq("contract_id", contract.id));

    const cancelled = await client.rpc("cancel_contract", { p_contract_id: contract.id });
    check("can cancel", !cancelled.error && (await statusOf(contract.id)) === "cancelled", cancelled.error?.message);
    check("its visits are cancelled", (await visitsOf(contract.id)).every((v) => v.status === "cancelled"));
    refused("cannot cancel twice", await client.rpc("cancel_contract", { p_contract_id: contract.id }), WRONG_STATE);
    refused("cannot reactivate", await client.rpc("activate_contract", { p_contract_id: contract.id }), WRONG_STATE);

    const empty = await draft(client, []);
    refused("cannot activate without a property", await client.rpc("activate_contract", { p_contract_id: empty.id }), "22023");

    const raced = await draft(client);
    const both = await Promise.all([1, 2].map(() => client.rpc("activate_contract", { p_contract_id: raced.id })));
    check("two activations at once: one succeeds", both.filter((r) => !r.error).length === 1, both.map(code).join());
    check("two activations at once: still 8 visits", (await visitsOf(raced.id)).length === 8);

    if (role === "office") {
      const mistake = await draft(client);
      const del = await client.from("contracts").delete().eq("id", mistake.id).select("id");
      check("cannot delete a draft", del.data?.length === 0);
    }
  }

  console.log("\n-- technician");
  const hidden = await draft(admin);
  const running = await draft(admin);
  await admin.rpc("activate_contract", { p_contract_id: running.id });
  const unassigned = await technician.from("visits").select("id").eq("contract_id", running.id);
  check("sees none of the unassigned visits", unassigned.data?.length === 0);
  for (const table of ["contracts", "contract_properties"]) {
    const all = await technician.from(table).select("*");
    check(`sees no ${table}`, !all.error && all.data.length === 0, all.error?.message ?? `saw ${all.data?.length}`);
  }
  refused("cannot add a contract", await technician.from("contracts").insert(values));
  refused("cannot cover a property", await technician.from("contract_properties").insert(link(hidden, first)));
  refused("cannot add a visit", await technician.from("visits").insert(newVisit(running)));
  const poke = await technician.from("visits").update({ notes: "x" }).eq("contract_id", running.id).select("id");
  check("cannot change a visit", poke.data?.length === 0);
  const edit = await technician.from("contracts").update({ price: 1 }).eq("id", hidden.id).select("id");
  check("cannot edit a contract", edit.data?.length === 0);
  const unlink = await technician.from("contract_properties").delete().eq("contract_id", hidden.id).select();
  check("cannot remove a covered property", unlink.data?.length === 0);
  const del = await technician.from("contracts").delete().eq("id", hidden.id).select("id");
  check("cannot delete a contract", del.data?.length === 0);
  refused("cannot activate", await technician.rpc("activate_contract", { p_contract_id: hidden.id }));
  refused("cannot cancel", await technician.rpc("cancel_contract", { p_contract_id: running.id }));
  check("draft is still a draft, with no visits", (await statusOf(hidden.id)) === "draft" && (await visitsOf(hidden.id)).length === 0);
  check("active contract is still active", (await statusOf(running.id)) === "active");
} catch (error) {
  check("test ran to the end", false, error.message);
} finally {
  console.log("\n-- clean up");
  await cleanUp();
  for (const client of Object.values(users)) await client.auth.signOut({ scope: "local" });
}
finish();
