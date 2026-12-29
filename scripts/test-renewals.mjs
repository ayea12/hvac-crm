// Direct data requests for renewals. Creates temporary "ZZ renewal test"
// records and removes them.
import { createClient } from "@supabase/supabase-js";
import { accounts, check, finish, key, url } from "./helpers.mjs";

const newClient = () => createClient(url, key, { auth: { persistSession: false } });
const NO_PERMISSION = "42501";
const WRONG_STATE = "55000";
const MARK = "ZZ renewal test";
const nobody = "00000000-0000-0000-0000-000000000000";
const code = (result) => result.error?.code ?? "allowed";
const refused = (name, result, expected = NO_PERMISSION) => check(name, result.error?.code === expected, code(result));

const users = {};
for (const [role, account] of Object.entries(accounts)) {
  const client = newClient();
  const { data, error } = await client.auth.signInWithPassword(account);
  check(`${role} can log in`, !error, error?.message);
  if (error) finish();
  users[role] = { client, id: data.user.id };
}
const admin = users.admin.client;

async function insert(table, row) {
  const { data, error } = await admin.from(table).insert(row).select().single();
  if (error) throw new Error(`could not add to ${table}: ${error.message}`);
  return data;
}
const renew = (client, c) => client.rpc("renew_contract", { p_contract_id: c.id });
const lose = (client, c, reason = "moved away") => client.rpc("mark_contract_lost", { p_contract_id: c.id, p_reason: reason });
const load = async (id) => (await admin.from("contracts").select("*, contract_properties (property_id)").eq("id", id).single()).data;
const renewalsOf = async (c) => (await admin.from("contracts").select("id, status").eq("previous_contract_id", c.id)).data;

async function cleanUp() {
  const { data: customers } = await admin.from("customers").select("id").like("name", `${MARK}%`);
  for (const { id } of customers ?? []) {
    // Newest first: a renewal must go before the contract it replaces.
    const { data: contracts } = await admin.from("contracts").select("id, status").eq("customer_id", id).order("created_at", { ascending: false });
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

await cleanUp();
try {
  const customer = await insert("customers", { name: MARK, type: "business" });
  const property = await insert("properties", { customer_id: customer.id, label: "Shop", address: "1 Test Street" });
  // A contract that ends about 20 days from now.
  const start = new Date(Date.now() - 345 * 86_400_000).toISOString().slice(0, 10);
  async function contract(activate = true) {
    const { data, error } = await admin.from("contracts").insert({ customer_id: customer.id, start_date: start, visits_per_year: 2, price: 500 }).select().single();
    if (error) throw new Error(error.message);
    await insert("contract_properties", { contract_id: data.id, property_id: property.id, customer_id: customer.id });
    if (activate) {
      const result = await admin.rpc("activate_contract", { p_contract_id: data.id });
      if (result.error) throw new Error(result.error.message);
    }
    return data;
  }

  console.log("\n-- logged out");
  const anon = newClient();
  refused("cannot renew", await renew(anon, { id: nobody }));
  refused("cannot mark lost", await lose(anon, { id: nobody }));
  refused("cannot read renewal details", await anon.from("contracts").select("price, previous_contract_id, lost_reason"));

  for (const role of ["admin", "office"]) {
    console.log(`\n-- ${role}`);
    const { client } = users[role];
    const old = await contract();
    const first = await renew(client, old);
    check("can renew", !first.error, first.error?.message);
    const draft = await load(first.data);
    const dayAfter = new Date(Date.parse(old.end_date) + 86_400_000).toISOString().slice(0, 10);
    check("renewal is a linked draft", draft.status === "draft" && draft.previous_contract_id === old.id);
    check("starts the day after the old one ends", draft.start_date === dayAfter, draft.start_date);
    check("copies price, visits and properties", draft.price === 500 && draft.visits_per_year === 2 && draft.contract_properties.length === 1);

    const again = await renew(client, old);
    check("renewing again returns the same draft", again.data === first.data, again.error?.message);
    check("only one renewal exists", (await renewalsOf(old)).length === 1);
    refused("cannot mark lost while a draft exists", await lose(client, old), "55006");

    const raced = await contract();
    const both = await Promise.all([renew(client, raced), renew(client, raced)]);
    check("two renewals at once give the same draft", !both[0].error && both[0].data === both[1].data, both.map(code).join());
    check("two renewals at once: only one exists", (await renewalsOf(raced)).length === 1);

    await client.rpc("activate_contract", { p_contract_id: first.data });
    const afterActive = await renew(client, old);
    check("after activation, renewing still adds nothing", afterActive.data === first.data && (await renewalsOf(old)).length === 1);
    refused("cannot mark a renewed contract lost", await lose(client, old), "55006");

    await client.rpc("cancel_contract", { p_contract_id: first.data });
    const replacement = await renew(client, old);
    check("a cancelled renewal can be replaced", !replacement.error && replacement.data !== first.data);

    const leaving = await contract();
    refused("a reason is required", await lose(client, leaving, "  "), "22023");
    const lost = await lose(client, leaving);
    const marked = await load(leaving.id);
    check("can mark lost", !lost.error && Boolean(marked.lost_on) && marked.lost_reason === "moved away", lost.error?.message);
    refused("cannot mark lost twice", await lose(client, leaving), WRONG_STATE);
    const back = await renew(client, leaving);
    check("renewing a lost contract clears the mark", !back.error && (await load(leaving.id)).lost_on === null);

    const unfinished = await contract(false);
    refused("cannot renew a draft", await renew(client, unfinished), WRONG_STATE);
    refused("cannot mark a draft lost", await lose(client, unfinished), WRONG_STATE);

    refused("cannot set lost fields directly", await client.from("contracts").update({ lost_reason: "x" }).eq("id", unfinished.id));
    refused("cannot link a renewal directly", await client.from("contracts").insert({ customer_id: customer.id, start_date: start, visits_per_year: 1, price: 1, previous_contract_id: old.id }));

    if (role === "office") {
      const del = await client.from("contracts").delete().eq("id", back.data).select("id");
      check("cannot delete a renewal draft", del.data?.length === 0);
    }
  }

  console.log("\n-- technician");
  const tech = users.technician.client;
  const target = await contract();
  // Give the technician a visit for this customer, the closest they can get.
  const { data: visits } = await admin.from("visits").select("id").eq("contract_id", target.id).limit(1);
  await admin.from("visits").update({ technician_id: users.technician.id }).eq("id", visits[0].id);
  check("can see the customer through their visit", (await tech.from("customers").select("id").eq("id", customer.id)).data?.length === 1);

  refused("cannot renew", await renew(tech, target));
  refused("cannot mark lost", await lose(tech, target));
  const all = await tech.from("contracts").select("*");
  check("sees no contracts, prices or renewals", !all.error && all.data.length === 0, all.error?.message);
  const nested = await tech.from("customers").select("contracts (price, lost_reason)").eq("id", customer.id);
  check("cannot reach them through the customer", nested.data?.[0]?.contracts.length === 0, nested.error?.message);
  const edit = await tech.from("contracts").update({ price: 1 }).eq("id", target.id).select("id");
  check("cannot change a contract", !edit.data?.length);
  refused("cannot set lost fields directly", await tech.from("contracts").update({ lost_reason: "x" }).eq("id", target.id));
  const untouched = await load(target.id);
  check("contract is unchanged, with no renewal", untouched.lost_on === null && untouched.price === 500 && (await renewalsOf(target)).length === 0);
} catch (error) {
  check("test ran to the end", false, error.message);
} finally {
  console.log("\n-- clean up");
  await cleanUp();
  for (const { client } of Object.values(users)) await client.auth.signOut({ scope: "local" });
}
finish();
