import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

export function newFixtures() {
  const run = randomUUID().slice(0, 8);
  return { run, silver: `Test silver S3 ${run}`, pendant: `Silver pendant S3 ${run}`,
    copy: `Pendant variation S3 ${run}`, customer: `Test customer S3 ${run}`,
    newCustomer: `New customer S3 ${run}`, customOrder: `Pendant with rose quartz S3 ${run}`,
    secondOrder: `Silver pendant order S3 ${run}`, stone: `Test rose quartz ${run}` };
}

export async function connect() {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  const { data, error } = await db.auth.signInWithPassword({ email: process.env.ARC_TEST_EMAIL, password: process.env.ARC_TEST_PASSWORD });
  if (error || !data.user) throw new Error("Unable to sign in to the dedicated test account.");
  return { db, userId: data.user.id };
}

export async function prepare({ db, userId }, f) {
  const mat = await db.from("materials").insert({ user_id: userId, name: f.silver, category: "Metal", unit: "gram", unit_cost: 2 }).select("id").single().throwOnError();
  f.materialId = mat.data.id;
  const cust = await db.from("customers").insert({ user_id: userId, name: f.customer, email: "workshop@example.test" }).select("id").single().throwOnError();
  f.customerId = cust.data.id;
}

export async function reprice({ db, userId }, f) {
  const { data } = await db.from("calculations").select("id,recommended_price").eq("user_id", userId).eq("piece_name", f.pendant).single().throwOnError();
  assert.equal(Number(data.recommended_price), 19.2);
  f.calculationId = data.id;
  await db.from("materials").update({ unit_cost: 3 }).eq("id", f.materialId).eq("user_id", userId).throwOnError();
}

export async function ageSecondOrder({ db, userId }, f) {
  const { data } = await db.from("quotations")
    .update({ issue_date: "2025-01-01", expiry_date: "2025-01-31" })
    .eq("user_id", userId)
    .eq("jewellery_description", f.secondOrder)
    .select("id")
    .single()
    .throwOnError();
  f.secondQuotationId = data.id;
}

export async function verifyCopy({ db, userId }, f) {
  const {data} = await db.from("calculations").select("id,recommended_price").eq("user_id", userId).eq("piece_name", f.copy).single().throwOnError();
  assert.notEqual(data.id, f.calculationId);
  assert.equal(Number(data.recommended_price), 33.6);
}

export async function verifyQuote({ db, userId }, f) {
  const order = await db.from("quotations").select("customer_id,total").eq("user_id", userId).eq("jewellery_description", f.customOrder).single().throwOnError();
  assert.equal(order.data.customer_id, f.customerId);
  assert.equal(Number(order.data.total), 24.2);
  const people = await db.from("customers").select("id").eq("user_id", userId).eq("name", f.customer).throwOnError();
  assert.equal(people.data.length, 1);
  const materials = await db.from("materials").select("id").eq("user_id", userId).eq("name", f.stone).throwOnError();
  assert.deepEqual(materials.data, []);
  const original = await db.from("calculations").select("recommended_price").eq("id", f.calculationId).eq("user_id", userId).single().throwOnError();
  assert.equal(Number(original.data.recommended_price), 19.2);
}

export async function cleanup({ db, userId }, f) {
  for (const [table, column, values] of [
    ["quotations", "jewellery_description", [f.customOrder, f.secondOrder]],
    ["calculations", "piece_name", [f.pendant, f.copy]],
    ["customers", "name", [f.customer, f.newCustomer]],
    ["materials", "name", [f.silver]],
  ]) await db.from(table).delete().eq("user_id", userId).in(column, values).throwOnError();
  await db.auth.signOut();
}
