import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
});
test("paste, inspect source, edit, copy and reset without transmitting input", async ({
  page,
}) => {
  const requests = [];
  page.on("request", (request) => requests.push(request.url()));
  const source = "Build a website. Add booking. Maybe include a map later.";
  await page.getByLabel("Client request").fill(source);
  await page.getByText("Analyse request").click();
  await page.locator(".quote").filter({ hasText: "Add booking" }).click();
  await expect(page.locator("mark")).toHaveText("Add booking");
  await page.getByLabel("Edit Add booking").click();
  await page.getByLabel("Status").selectOption("Unclear");
  await page.getByLabel("Client question").fill("Is booking needed at launch?");
  await page.getByText("Save changes").click();
  await page.getByRole("button", { name: /^Checklist/ }).click();
  await expect(page.getByRole("checkbox")).toHaveCount(1);
  await page.getByRole("checkbox").check();
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
  await page.getByText("Copy checklist").click();
  await expect.poll(clipboard).toBe("[x] Build a website");
  await page.getByRole("button", { name: /^Questions/ }).click();
  await page.getByText("Copy questions").click();
  await expect.poll(clipboard).toContain("Is booking needed at launch?");
  await page.getByRole("button", { name: "Brief", exact: true }).click();
  await page.getByText("Copy full brief").click();
  await expect.poll(clipboard).toContain(source);
  await page.getByText("New request").click();
  await page.getByRole("button", { name: "Start over" }).click();
  await expect(page.getByLabel("Client request")).toHaveValue("");
  expect(requests.filter((u) => !u.match(/\.(woff2?|svg)$/))).toEqual([]);
});
test("manual clipboard fallback, validation and safe rendering", async ({
  page,
}) => {
  await page.getByText("Analyse request").click();
  await expect(page.getByRole("alert")).toBeVisible();
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined }),
  );
  await page
    .getByLabel("Client request")
    .fill("Design a logo. <img src=x onerror=alert(1)>");
  await page.getByText("Analyse request").click();
  await expect(page.locator(".original img")).toHaveCount(0);
  await page.getByText("Copy full brief").click();
  await expect(page.getByLabel("Text to copy")).toHaveValue(/Design a logo/);
});
test("mobile sample, add and delete a task, return to input", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.getByText("Café website").click();
  await page.getByText("Analyse request").click();
  await page.getByRole("button", { name: /^Checklist/ }).click();
  await page.getByText("Add item").click();
  await page.getByLabel("Brief entry").fill("Develop news page");
  await page.getByText("Save changes").click();
  await page.getByLabel("Edit Develop news page").click();
  await page.getByText("Remove", { exact: true }).click();
  await page.getByRole("button", { name: "Remove item" }).click();
  await expect(page.getByText("Develop news page")).toHaveCount(0);
  expect(
    await page.evaluate(() => document.body.scrollWidth <= window.innerWidth),
  ).toBe(true);
  await page.getByText("Edit request").click();
  await page.getByRole("dialog").getByText("Edit request").click();
  await expect(page.getByLabel("Client request")).toHaveValue(/café/);
});

for (const tab of ["Brief", "Checklist", "Questions"]) {
  test(`creates a grouped message from ${tab} and copies edited wording`, async ({
    page,
  }) => {
    await page
      .getByLabel("Client request")
      .fill("Build a website. Add booking. Budget is flexible.");
    await page.getByText("Analyse request").click();
    await expect(page.locator(".analysis-note").first()).toContainText(
      "The request explicitly identifies",
    );
    if (tab === "Brief")
      await page.screenshot({ path: "test-results/brief-desktop.png" });
    await page.getByRole("button", { name: new RegExp("^" + tab) }).click();
    await page
      .getByRole("button", { name: "Create a question", exact: true })
      .click();
    const field = page.getByLabel("Client message");
    await expect(field).toHaveValue(/Budget and costs\n/);
    await expect(field).toHaveValue(/Support and maintenance\n/);
    await expect(field).toHaveValue(/How many users/);
    await field.fill(
      "Hi, please confirm the budget and expected user count. Thank you.",
    );
    await page
      .getByRole("button", { name: "Copy message", exact: true })
      .click();
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toBe(
        "Hi, please confirm the budget and expected user count. Thank you.",
      );
    await expect(page.getByRole("status")).toHaveText(
      "Message copied. Ready to paste and send.",
    );
    await field.fill("Updated draft");
    await expect(
      page.getByRole("button", { name: "Copy message", exact: true }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("button", { name: "Create a question", exact: true }),
    ).toBeFocused();
  });
}

test("regenerates the message after editing and resolving a finding", async ({
  page,
}) => {
  await page.getByLabel("Client request").fill("Build a website. Add booking.");
  await page.getByText("Analyse request").click();
  await page.getByLabel("Edit Add booking", { exact: true }).click();
  await page.getByLabel("Status").selectOption("Unclear");
  await page
    .getByLabel("Client question")
    .fill("Should booking be included at launch?");
  await page.getByText("Save changes").click();
  await page
    .getByRole("button", { name: "Create a question", exact: true })
    .click();
  await expect(page.getByLabel("Client message")).toHaveValue(
    /Should booking be included at launch\?/,
  );
  await page.keyboard.press("Escape");
  await page.getByLabel("Edit Add booking", { exact: true }).click();
  await page.getByLabel("Status").selectOption("Confirmed");
  await page.getByText("Save changes").click();
  await page
    .getByRole("button", { name: "Create a question", exact: true })
    .click();
  await expect(page.getByLabel("Client message")).not.toHaveValue(
    /Should booking be included at launch\?/,
  );
});

test("mobile message selects text for manual copying and stays within the screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.getByText("Café website").click();
  await page.getByText("Analyse request").click();
  expect(
    await page.evaluate(() => document.body.scrollWidth <= innerWidth),
  ).toBe(true);
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", { value: undefined }),
  );
  await page
    .getByRole("button", { name: "Create a question", exact: true })
    .click();
  await page.getByRole("button", { name: "Copy message", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("The text is selected");
  const selection = await page
    .getByLabel("Client message")
    .evaluate((field) => ({
      start: field.selectionStart,
      end: field.selectionEnd,
      length: field.value.length,
    }));
  expect(selection.start).toBe(0);
  expect(selection.end).toBe(selection.length);
  await page.screenshot({ path: "test-results/questions-mobile.png" });
  expect(
    await page
      .getByRole("dialog")
      .evaluate((dialog) => dialog.scrollWidth <= dialog.clientWidth),
  ).toBe(true);
});
