import { test, expect, type Page } from "@playwright/test";

async function createEvent(page: Page) {
  await page
    .getByLabel("Event name", { exact: true })
    .fill("Jennie’s Housewarming");
  await page.getByLabel("Location", { exact: true }).fill("5500 Forbes Ave");
  await page
    .getByRole("button", { name: "Date and time", exact: true })
    .click();
  await page.getByLabel("Date", { exact: true }).fill("2027-01-16");
  await page.getByLabel("Time", { exact: true }).fill("19:00");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("button", { name: "Create event", exact: true }).click();
}
async function finishStyle(page: Page) {
  for (let i = 0; i < 3; i++)
    await page.getByRole("button", { name: "Next", exact: true }).click();
}

test("guided creation keeps shared extras and personal copies separate", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async () => {} },
    });
  });
  await page.goto("/demo/send");
  await createEvent(page);
  await finishStyle(page);
  await expect(
    page.getByRole("heading", { name: /Add more to your/ }),
  ).toBeVisible();
  await page
    .locator(".fc-envelope img")
    .first()
    .evaluate((img) => (img as HTMLImageElement).decode());
  await page.screenshot({ path: "/tmp/ps-guided/ready.png" });
  await page.getByRole("button", { name: "Add a block", exact: true }).click();
  await page.getByRole("button", { name: "Add a note", exact: true }).click();
  await page.getByLabel("Note for everyone").fill("Bring a record.");
  await page
    .getByRole("button", { name: "Add to invite", exact: true })
    .click();
  await expect(page.locator(".ps-block-card")).toContainText("Bring a record.");
  await page.screenshot({ path: "/tmp/ps-guided/envelope.png" });
  await page.getByRole("button", { name: "Save invite", exact: true }).click();
  await page.getByRole("button", { name: /^Sam Ready/ }).click();
  await expect(
    page.getByRole("button", { name: "Add a P.S. to Sam" }),
  ).toBeVisible();
  await page
    .locator(".ps-extra-tile img")
    .first()
    .evaluate((img) => (img as HTMLImageElement).decode());
  await page.screenshot({ path: "/tmp/ps-guided/personal.png" });
  await page.getByRole("button", { name: "Preview Sam’s invitation" }).click();
  await expect(page.getByText("An inside joke?")).toHaveCount(0);
  await page.getByRole("button", { name: "Create Sam’s link" }).click();
  await page.getByRole("button", { name: "Copy link", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Link copied.");
  await page.getByRole("button", { name: "Mark sent", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Sam’s copy is marked sent." }),
  ).toBeVisible();
  await page.screenshot({ path: "/tmp/ps-guided/sent.png" });
  await page.getByRole("button", { name: "Choose next guest" }).click();
  await page.getByRole("button", { name: /^Alex Ready/ }).click();
  await page.getByRole("button", { name: "Add a P.S. to Alex" }).click();
  await expect(page.getByLabel("P.S. to Alex", { exact: true })).toHaveValue(
    "",
  );
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByRole("button", { name: "Preview Alex’s invitation" }).click();
  await expect(page.locator(".ps-block-card")).toHaveCount(1);
  await expect(page.locator(".ps-block-card")).toContainText("Bring a record.");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("extras can be skipped without creating a blank note", async ({
  page,
}) => {
  await page.goto("/demo/send");
  await createEvent(page);
  await finishStyle(page);
  await page.getByRole("button", { name: "Save invite", exact: true }).click();
  await page.getByRole("button", { name: /^Sam Ready/ }).click();
  await page.getByRole("button", { name: "Preview Sam’s invitation" }).click();
  await expect(page.locator(".ps-block-card")).toHaveCount(0);
});

test("inline options preserve preview position and right-aligned layout reaches the guest", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo/send");
  await createEvent(page);
  const preview = page.locator(".fc-main-preview > .ps-block-event");
  const before = await preview.boundingBox();
  await page.getByRole("button", { name: "torn paper" }).click();
  const after = await preview.boundingBox();
  expect(after!.y).toBe(before!.y);
  expect(after!.height).toBe(before!.height);
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "handwritten type" }).click();
  await expect(preview).toHaveAttribute("data-typeface", "handwritten");
  await page.getByRole("button", { name: "right layout" }).click();
  await expect(page.getByLabel("Attach a photo")).toHaveCount(0);
  await expect(preview).toHaveCSS("text-align", "right");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.reload();
  await expect(page.locator(".fc-envelope .ps-block-event")).toHaveAttribute(
    "data-layout",
    "right",
  );
  await page.getByRole("button", { name: "Save invite" }).click();
  await page.getByRole("button", { name: /^Sam Ready/ }).click();
  await page.getByRole("button", { name: "Preview Sam’s invitation" }).click();
  await page.getByRole("button", { name: "Create Sam’s link" }).click();
  const href = await page
    .getByRole("link", { name: "Open as guest" })
    .getAttribute("href");
  await page.goto(href!);
  await page
    .getByRole("button", { name: "Open invitation", exact: true })
    .click();
  await expect(
    page.locator('.po-items .ps-block-event[data-layout="right"]'),
  ).toBeVisible();
});
