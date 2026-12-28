// Direct data requests against customers, properties and equipment.
// Creates temporary "ZZ access test" records and removes them at the end.
import { createClient } from "@supabase/supabase-js";
import { accounts, check, finish, key, url } from "./helpers.mjs";

const newClient = () => createClient(url, key, { auth: { persistSession: false } });
const NO_PERMISSION = "42501";
const MARK = "ZZ access test";

const tables = ["customers", "properties", "equipment"];
// For each table: a new row (given the parent ids), and a harmless change.
const sample = {
  customers: () => ({ name: MARK, type: "home" }),
  properties: (ids) => ({ customer_id: ids.customers, label: MARK, address: "1 Test Street" }),
  equipment: (ids) => ({ property_id: ids.properties, type: MARK }),
};
const column = { customers: "name", properties: "label", equipment: "type" };

const users = {};
for (const [role, account] of Object.entries(accounts)) {
  const client = newClient();
  const { error } = await client.auth.signInWithPassword(account);
  check(`${role} can log in`, !error, error?.message);
  users[role] = client;
}
const { admin, office, technician } = users;

const made = []; // [table, id], newest last
async function build(client, role) {
  const ids = {};
  for (const table of tables) {
    const { data, error } = await client.from(table).insert(sample[table](ids)).select("id").single();
    check(`${role} can add to ${table}`, !error, error?.message);
    if (error) return ids;
    ids[table] = data.id;
    made.push([table, data.id]);
  }
  return ids;
}

try {
  console.log("\n-- logged out");
  const anon = newClient();
  for (const table of tables) {
    const results = {
      read: await anon.from(table).select("id"),
      add: await anon.from(table).insert(sample[table]({})),
      change: await anon.from(table).update({ [column[table]]: "x" }).eq("id", crypto.randomUUID()),
      delete: await anon.from(table).delete().eq("id", crypto.randomUUID()),
    };
    for (const [action, { error }] of Object.entries(results)) {
      check(`cannot ${action} ${table}`, error?.code === NO_PERMISSION, error?.code ?? "allowed");
    }
  }

  for (const [role, client] of [["admin", admin], ["office", office]]) {
    console.log(`\n-- ${role}`);
    const ids = await build(client, role);
    for (const table of tables) {
      const read = await client.from(table).select("id").eq("id", ids[table]);
      check(`${role} can read ${table}`, read.data?.length === 1, read.error?.message);
      const edit = await client.from(table).update({ [column[table]]: `${MARK} edited` }).eq("id", ids[table]).select("id");
      check(`${role} can edit ${table}`, edit.data?.length === 1, edit.error?.message);
    }
    const move = await client.from("properties").update({ customer_id: ids.customers }).eq("id", ids.properties);
    check(`${role} cannot move a property to another customer`, move.error?.code === NO_PERMISSION, move.error?.code ?? "allowed");

    if (role === "office") {
      for (const table of [...tables].reverse()) {
        const gone = await client.from(table).delete().eq("id", ids[table]).select("id");
        const still = await admin.from(table).select("id").eq("id", ids[table]);
        check(`office cannot delete ${table}`, !gone.data?.length && still.data?.length === 1);
      }

      console.log("\n-- technician");
      for (const table of tables) {
        const all = await technician.from(table).select("*");
        check(`sees no ${table}`, !all.error && all.data.length === 0, all.error?.message ?? `saw ${all.data?.length}`);
        const one = await technician.from(table).select("id").eq("id", ids[table]);
        check(`asking for one of ${table} by id returns nothing`, one.data?.length === 0);
        const add = await technician.from(table).insert(sample[table](ids));
        check(`cannot add to ${table}`, add.error?.code === NO_PERMISSION, add.error?.code ?? "allowed");
        const edit = await technician.from(table).update({ [column[table]]: "hacked" }).eq("id", ids[table]).select("id");
        const del = await technician.from(table).delete().eq("id", ids[table]).select("id");
        const after = await admin.from(table).select(column[table]).eq("id", ids[table]).single();
        check(`cannot change ${table}`, !edit.data?.length && after.data?.[column[table]] === `${MARK} edited`);
        check(`cannot delete from ${table}`, !del.data?.length && Boolean(after.data));
      }
      const nested = await technician.from("customers").select("*, properties(*, equipment(*))");
      check("combined request returns nothing", nested.data?.length === 0);
    } else {
      const early = await admin.from("customers").delete().eq("id", ids.customers);
      check("cannot delete a customer that still has properties", ["23503", "23001"].includes(early.error?.code), early.error?.code ?? "allowed");
    }
  }
} finally {
  console.log("\n-- clean up (admin delete)");
  for (const [table, id] of made.reverse()) {
    const { data, error } = await admin.from(table).delete().eq("id", id).select("id");
    check(`admin can delete from ${table}`, data?.length === 1, error?.message);
  }
  for (const client of Object.values(users)) await client.auth.signOut({ scope: "local" });
}
finish();
