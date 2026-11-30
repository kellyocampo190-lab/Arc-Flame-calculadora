import { test } from "@playwright/test";
import { newFixtures, connect, prepare, reprice, verifyCopy, verifyQuote, ageSecondOrder, cleanup } from "./order-data.mjs";
import { login, saveBase, duplicateCalculation, quoteForSavedCustomer, saveSecondOrder, trackQuotation } from "./order-flows.mjs";

const f = newFixtures();
let database, session;

function browserActions(page, info) {
  return { ui: page, go: route => page.goto(route), reload: () => page.reload(),
    waitForSearch: term => page.waitForURL(url => url.searchParams.get("q") === term),
    capture: name => page.screenshot({ path: info.outputPath(name + ".png") }) };
}

test.beforeAll(async ({ browser, baseURL }) => {
  database = await connect();
  await prepare(database, f);
  const context = await browser.newContext({ baseURL });
  try {
    const actions = browserActions(await context.newPage());
    await login(actions, process.env.ARC_TEST_EMAIL, process.env.ARC_TEST_PASSWORD);
    session = await context.storageState();
    await saveBase(actions, f);
    await reprice(database, f);
  } finally {
    await context.close();
  }
});

test.use({ storageState: async ({}, provide) => { await provide(session); } });
test.afterAll(async () => { if (database) await cleanup(database, f); });

test("duplicates a calculation with its historical prices", async ({ page }, info) => {
  await duplicateCalculation(browserActions(page, info), f);
  await verifyCopy(database, f);
});

test("reuses a customer and adds a one-off cost without changing the original", async ({ page }, info) => {
  await quoteForSavedCustomer(browserActions(page, info), f);
  await verifyQuote(database, f);
});

test("searches by customer and number and persists the quotation status", async ({ page }, info) => {
  const actions = browserActions(page, info);
  await saveSecondOrder(actions, f);
  await ageSecondOrder(database, f);
  await trackQuotation(actions, f);
});
