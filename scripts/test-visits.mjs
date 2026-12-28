// Direct data requests for scheduling and technician access, using two
// technicians. Creates temporary "ZZ visit test" records and removes them.
import { createClient } from "@supabase/supabase-js";
import { accounts, check, finish, key, secondTechnician, url } from "./helpers.mjs";

const newClient = () => createClient(url, key, { auth: { persistSession: false } });
const NO_PERMISSION = "42501";
const MARK = "ZZ visit test";
const code = (result) => result.error?.code ?? "allowed";
const refused = (name, result, expected = NO_PERMISSION) => check(name, result.error?.code === expected, code(result));
// Allowed to ask, but the rules match no rows.
const untouched = (name, result) => check(name, !result.error && result.data.length === 0, result.error?.message ?? `${result.data?.length} rows`);

const users = {};
for (const [role, account] of Object.entries({ ...accounts, technician2: secondTechnician() })) {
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
const visit = async (id) => (await admin.from("visits").select("*").eq("id", id).single()).data;
const item = async (id) => (await admin.from("visit_checklist_items").select("done").eq("id", id).single()).data;

async function cleanUp() {
  const { data: customers } = await admin.from("customers").select("id").like("name", `${MARK}%`);
  for (const { id } of customers ?? []) {
    const { data: contracts } = await admin.from("contracts").select("id, status").eq("customer_id", id);
    for (const contract of contracts ?? []) {
      // A contract with completed visits cannot be deleted, so reopen them.
      await admin.from("visits").update({ status: "scheduled" }).eq("contract_id", contract.id).eq("status", "completed");
      if (contract.status === "active") await admin.rpc("cancel_contract", { p_contract_id: contract.id });
      await admin.from("contracts").delete().eq("id", contract.id);
    }
    const { data: properties } = await admin.from("properties").select("id").eq("customer_id", id);
    for (const property of properties ?? []) await admin.from("equipment").delete().eq("property_id", property.id);
    await admin.from("properties").delete().eq("customer_id", id);
    await admin.from("customers").delete().eq("id", id);
  }
  const left = await admin.from("customers").select("id").like("name", `${MARK}%`);
  check("test records removed", left.data?.length === 0, `${left.data?.length} left`);
}

// One customer, property, unit and active contract with two visits.
async function world(label) {
  const customer = await insert("customers", { name: `${MARK} ${label}`, type: "home" });
  const property = await insert("properties", { customer_id: customer.id, label, address: "1 Test Street" });
  const equipment = await insert("equipment", { property_id: property.id, type: "Boiler" });
  const { data: contract } = await admin.from("contracts").insert({ customer_id: customer.id, start_date: "2030-01-15", visits_per_year: 2, price: 999 }).select().single();
  await insert("contract_properties", { contract_id: contract.id, property_id: property.id, customer_id: customer.id });
  const activated = await admin.rpc("activate_contract", { p_contract_id: contract.id });
  if (activated.error) throw new Error(activated.error.message);
  const { data: visits } = await admin.from("visits").select("*, visit_checklist_items (id)").eq("contract_id", contract.id).order("visit_number");
  return { customer, property, equipment, contract, visits, visit: visits[0], item: visits[0].visit_checklist_items[0] };
}

const update = (client, v, status = "completed", notes = "test note") =>
  client.rpc("update_my_visit", { p_visit_id: v.id, p_status: status, p_notes: notes });
const tick = (client, i, done = true) => client.rpc("set_checklist_item", { p_item_id: i.id, p_done: done });

await cleanUp();
try {
  const one = await world("one"); // for the first technician
  const two = await world("two"); // for the second technician
  check("each visit gets a 6 item checklist", one.visits[0].visit_checklist_items.length === 6);

  console.log("\n-- logged out");
  const anon = newClient();
  refused("cannot read checklists", await anon.from("visit_checklist_items").select("*"));
  refused("cannot tick directly", await anon.from("visit_checklist_items").update({ done: true }).eq("id", one.item.id));
  refused("cannot change visits", await anon.from("visits").update({ notes: "x" }).eq("id", one.visit.id));
  refused("cannot call update_my_visit", await update(anon, one.visit));
  refused("cannot call set_checklist_item", await tick(anon, one.item));

  for (const role of ["admin", "office"]) {
    console.log(`\n-- ${role}`);
    const { client } = users[role];
    const change = (values) => client.from("visits").update(values).eq("id", one.visit.id).select();
    const assigned = await change({ technician_id: users.technician.id, scheduled_date: "2030-02-01" });
    check("can assign and reschedule", assigned.data?.[0]?.status === "scheduled", assigned.error?.message);
    const cleared = await change({ technician_id: null });
    check("removing the technician makes it planned", cleared.data?.[0]?.status === "planned");
    refused("cannot assign a non-technician", await change({ technician_id: users.office.id }), "23514");
    refused("cannot complete without a technician", await change({ status: "completed" }), "23514");
    refused("cannot mark cancelled directly", await change({ status: "cancelled" }));
    refused("cannot move a visit to another property", await change({ property_id: two.property.id }));
    refused("cannot add a visit", await client.from("visits").insert({ contract_id: one.contract.id, property_id: one.property.id, visit_number: 9, scheduled_date: "2030-03-01" }));
    refused("cannot delete a visit", await client.from("visits").delete().eq("id", one.visit.id));
    const ticked = await client.from("visit_checklist_items").update({ done: true }).eq("id", one.item.id).select();
    check("can tick a checklist item", ticked.data?.length === 1, ticked.error?.message);
    await client.from("visit_checklist_items").update({ done: false }).eq("id", one.item.id);
    refused("cannot reword a checklist item", await client.from("visit_checklist_items").update({ description: "x" }).eq("id", one.item.id));
    refused("cannot call the technician update", await update(client, one.visit));
    refused("cannot call the technician tick", await tick(client, one.item));
  }

  await admin.from("visits").update({ technician_id: users.technician.id }).eq("id", one.visit.id);
  await admin.from("visits").update({ technician_id: users.technician2.id }).eq("id", two.visit.id);

  for (const [role, mine, theirs] of [["technician", one, two], ["technician2", two, one]]) {
    console.log(`\n-- ${role}`);
    const { client, id } = users[role];
    const seen = async (table, rowId) => (await client.from(table).select("id").eq("id", rowId)).data?.length;

    const visits = (await client.from("visits").select("id, technician_id, property_id")).data ?? [];
    check("sees only visits assigned to them", visits.length > 0 && visits.every((v) => v.technician_id === id));
    for (const [table, own, other] of [
      ["visits", mine.visit, theirs.visit],
      ["customers", mine.customer, theirs.customer],
      ["properties", mine.property, theirs.property],
      ["equipment", mine.equipment, theirs.equipment],
      ["visit_checklist_items", mine.item, theirs.item],
    ]) {
      check(`sees own ${table}`, (await seen(table, own.id)) === 1);
      check(`cannot see the other technician's ${table}`, (await seen(table, other.id)) === 0);
    }
    check("cannot see the unassigned visit on the same property", (await seen("visits", mine.visits[1].id)) === 0);

    const linked = new Set(visits.map((v) => v.property_id));
    const properties = (await client.from("properties").select("id, customer_id")).data ?? [];
    check("every visible property has one of their visits", properties.every((p) => linked.has(p.id)));
    const owners = new Set(properties.map((p) => p.customer_id));
    const customers = (await client.from("customers").select("id")).data ?? [];
    check("every visible customer has one of their visits", customers.every((c) => owners.has(c.id)));

    untouched("sees no contracts or prices", await client.from("contracts").select("*"));
    untouched("sees no covered-property list", await client.from("contract_properties").select("*"));
    const nested = await client.from("customers").select("id, contracts (price)").eq("id", mine.customer.id);
    check("cannot reach prices through the customer", nested.data?.[0]?.contracts.length === 0, nested.error?.message);
    const staff = await client.from("profiles").select("id");
    check("sees only own staff profile", staff.data?.length === 1);

    untouched("direct visit change does nothing", await client.from("visits").update({ notes: "hacked", scheduled_date: "2031-01-01" }).eq("id", mine.visit.id).select());
    untouched("cannot reassign a visit", await client.from("visits").update({ technician_id: id }).eq("id", theirs.visit.id).select());
    untouched("direct tick does nothing", await client.from("visit_checklist_items").update({ done: true }).eq("id", mine.item.id).select());
    untouched("cannot edit the customer", await client.from("customers").update({ name: "hacked" }).eq("id", mine.customer.id).select());

    const before = await visit(theirs.visit.id);
    const wasDone = (await item(theirs.item.id)).done;
    refused("cannot update the other technician's visit", await update(client, theirs.visit));
    refused("cannot tick the other technician's checklist", await tick(client, theirs.item, !wasDone));
    refused("cannot update an unassigned visit", await update(client, mine.visits[1]));
    refused("cannot tick an unassigned visit", await tick(client, mine.visits[1].visit_checklist_items[0]));
    const after = await visit(theirs.visit.id);
    check("the other visit is unchanged", after.status === before.status && after.notes === before.notes && (await item(theirs.item.id)).done === wasDone);

    refused("cannot cancel a visit", await update(client, mine.visit, "cancelled"), "22023");
    const saved = await update(client, mine.visit, "completed", `note from ${role}`);
    const now = await visit(mine.visit.id);
    check("can complete own visit and add notes", !saved.error && now.status === "completed" && now.notes === `note from ${role}` && Boolean(now.completed_at), saved.error?.message);
    check("nothing else changed", now.technician_id === id && now.scheduled_date === (mine === one ? "2030-02-01" : mine.visit.scheduled_date), now.scheduled_date);
    const done = await tick(client, mine.item);
    check("can tick own checklist", !done.error && (await item(mine.item.id)).done === true, done.error?.message);
  }

  console.log("\n-- access follows the assignment");
  const first = users.technician.client;
  await admin.from("visits").update({ technician_id: users.technician2.id }).eq("id", one.visit.id);
  check("after reassigning, the visit is gone", (await first.from("visits").select("id").eq("id", one.visit.id)).data?.length === 0);
  check("and so is the customer", (await first.from("customers").select("id").eq("id", one.customer.id)).data?.length === 0);
  refused("cannot update it any more", await update(first, one.visit));
  refused("cannot tick it any more", await tick(first, one.item, false));

  await admin.from("visits").update({ status: "scheduled" }).eq("id", two.visit.id);
  await admin.rpc("cancel_contract", { p_contract_id: two.contract.id });
  const second = users.technician2.client;
  check("a cancelled visit disappears", (await second.from("visits").select("id").eq("id", two.visit.id)).data?.length === 0);
  refused("cannot update a cancelled visit", await update(second, two.visit));
  refused("cannot tick a cancelled visit", await tick(second, two.item));
} catch (error) {
  check("test ran to the end", false, error.message);
} finally {
  console.log("\n-- clean up");
  await cleanUp();
  for (const { client } of Object.values(users)) await client.auth.signOut({ scope: "local" });
}
finish();
