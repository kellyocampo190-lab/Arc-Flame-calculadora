import assert from "node:assert/strict";

const visible = locator => locator.waitFor({ state: "visible", timeout: 20_000 });
const byText = (ui, text) => ui.getByText(text, { exact: true });
const valueOf = locator => locator.evaluate(element => element.value);
const choose = (ui, name, value) => ui.getByRole("combobox", { name }).selectOption(value);
const button = (ui, name) => ui.getByRole("button", { name, exact: true }).click();

export async function login({ ui, go }, email, password) {
  await go("/login");
  await ui.getByRole("textbox", { name: /Email address/i }).fill(email);
  await ui.getByRole("textbox", { name: /Password/i }).fill(password);
  await button(ui, "Sign in");
  await visible(ui.getByRole("heading", { name: "Dashboard" }));
}

export async function saveBase({ ui, go }, { pendant, materialId }) {
  await go("/calculations/new");
  await ui.getByRole("textbox", { name: "Piece name" }).fill(pendant);
  await choose(ui, /Material 1/, materialId);
  await ui.getByRole("spinbutton", { name: /Quantity/ }).fill("2");
  await ui.getByRole("spinbutton", { name: "Hours worked" }).fill("1");
  await ui.getByRole("spinbutton", { name: /Hourly rate/ }).fill("12");
  await ui.getByRole("spinbutton", { name: /Profit margin/ }).fill("20");
  await button(ui, "Save calculation");
  await visible(byText(ui, "Calculation saved successfully."));
}

export async function duplicateCalculation({ ui, go, capture }, { calculationId, pendant, copy }) {
  await go("/calculations/" + calculationId);
  await ui.getByRole("link", { name: "Duplicate calculation" }).click();
  await visible(ui.getByRole("heading", { name: "Duplicate calculation" }));
  const name = ui.getByRole("textbox", { name: "Piece name" });
  assert.equal(await valueOf(name), "Copy of " + pendant);
  const material = ui.getByRole("combobox", { name: /Material 1/ });
  assert.match(await material.evaluate(el => el.selectedOptions[0].textContent), /£2.00/);
  await visible(ui.getByRole("complementary").getByText("£19.20", { exact: true }));
  await name.fill(copy);
  await ui.getByRole("spinbutton", { name: "Hours worked" }).fill("2");
  await visible(ui.getByRole("complementary").getByText("£33.60", { exact: true }));
  await button(ui, "Save calculation");
  await visible(byText(ui, "Calculation saved successfully."));
  await go("/calculations");
  await ui.getByRole("link", { name: new RegExp(copy) }).click();
  await visible(ui.getByRole("link", { name: "Duplicate calculation" }));
  await visible(ui.getByRole("heading", { name: copy, exact: true }));
  await visible(byText(ui, "£33.60").first());
  await capture("calculation-copy");
  await go("/calculations/" + calculationId);
  await visible(ui.getByRole("heading", { name: pendant, exact: true }));
  await visible(byText(ui, "£19.20").first());
}

export async function quoteForSavedCustomer({ ui, go, capture }, f) {
  await go("/quotations/new");
  await choose(ui, "Calculation", f.calculationId);
  await choose(ui, "Saved customer", f.customerId);
  assert.equal(await valueOf(ui.getByRole("textbox", { name: "Customer name" })), f.customer);
  await capture("saved-customer");
  await ui.getByRole("textbox", { name: "Jewellery description" }).fill(f.customOrder);
  await button(ui, "+ Add cost");
  await ui.getByRole("textbox", { name: "Description", exact: true }).fill(f.stone);
  await ui.getByRole("spinbutton", { name: "Cost to add (£)" }).fill("5");
  await button(ui, "Create quotation");
  await visible(ui.getByRole("heading", { name: "Quotation", exact: true }));
  await visible(byText(ui, "£24.20").first());
  await visible(ui.getByRole("link", { name: "Download PDF" }));
  await capture("custom-quotation");
}

export async function saveSecondOrder({ ui, go }, f) {
  await go("/quotations/new");
  await choose(ui, "Calculation", f.calculationId);
  await ui.getByRole("textbox", { name: "Customer name" }).fill(f.newCustomer);
  await ui.getByRole("textbox", { name: "Jewellery description" }).fill(f.secondOrder);
  await button(ui, "Create quotation");
  await visible(ui.getByRole("heading", { name: "Quotation", exact: true }));
}

export async function trackQuotation({ ui, go, reload, capture, waitForSearch }, f) {
  await go("/quotations/" + f.secondQuotationId);
  await visible(ui.getByText(/Draft · Past expiry date/));
  const number = (await ui.getByText(/^AF-[0-9]{8}-[0-9A-F]{6}$/).innerText()).trim();
  await choose(ui, "Quotation status", "accepted");
  await button(ui, "Save status");
  await visible(byText(ui, "Status saved."));
  await reload();
  const status = ui.getByRole("combobox", { name: "Quotation status" });
  await visible(status);
  assert.equal(await valueOf(status), "accepted");
  await go("/quotations");
  const search = ui.getByRole("searchbox", { name: /Search by quotation number or customer/ });
  for (const term of [f.newCustomer.toLowerCase(), number.toLowerCase()]) {
    await search.fill(term);
    await button(ui, "Search");
    await waitForSearch(term);
    await visible(ui.getByRole("link", { name: "Clear search" }));
    const match = ui.getByRole("link", { name: new RegExp(number) });
    await visible(match);
    const summary = await match.innerText();
    assert.ok(summary.includes(f.newCustomer));
    assert.ok(summary.includes("Accepted"));
  }
  await capture("quotation-search");
  await search.fill("No matches for " + f.newCustomer);
  await button(ui, "Search");
  await visible(ui.getByRole("heading", { name: "No matching quotations" }));
  return number;
}
