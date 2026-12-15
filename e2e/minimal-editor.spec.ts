import { test, expect } from "@playwright/test";

test("mobile paper and type edits save, cancel, reload and reach guest links", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo/send");
  await page
    .getByRole("button", { name: /^(Create event|Save invitation)$/ })
    .click();
  await page
    .getByRole("button", { name: /^(Create event|Save invitation)$/ })
    .click();
  await page.getByRole("button", { name: "Add a block", exact: true }).click();
  await page.getByRole("button", { name: "Add a note", exact: true }).click();
  await page.getByLabel("Note for everyone").fill("Bring a record to play.");
  await page.getByRole("button", { name: "Open paper options" }).click();
  await page.getByRole("button", { name: "lined paper", exact: true }).click();
  await expect(page.locator(".ps-block-note-input")).toHaveAttribute(
    "data-paper",
    "lined",
  );
  const paper = await page.locator(".ps-block-note-input").boundingBox();
  const sheet = await page.locator(".ps-context-sheet").boundingBox();
  expect(paper!.y + paper!.height).toBeLessThanOrEqual(sheet!.y);
  await page.getByRole("button", { name: "Close options" }).click();
  await page.getByRole("button", { name: "Open type options" }).click();
  await page.getByRole("button", { name: "handwritten type" }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.reload();
  const note = page.locator('.ps-block-card[data-kind="note"]');
  await expect(note).toHaveAttribute("data-typeface", "handwritten");
  await expect(note).toHaveAttribute("data-paper", "lined");
  await page.getByRole("button", { name: "Edit note", exact: true }).click();
  await page.getByLabel("Note for everyone").fill("Discard this edit");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(note).toContainText("Bring a record to play.");
  await page
    .getByRole("main")
    .getByRole("button", { name: "Preview", exact: true })
    .click();
  await page.getByRole("button", { name: "Continue to guests" }).click();
  await page.getByRole("button", { name: /^Sam Ready to personalize/ }).click();
  await page.getByRole("button", { name: "Preview Sam’s invitation" }).click();
  await page.getByRole("button", { name: "Create Sam’s link" }).click();
  const link = await page
    .getByRole("link", { name: "Open as guest" })
    .getAttribute("href");
  await page.goto(link!);
  await page
    .getByRole("button", { name: "Open invitation", exact: true })
    .click();
  await expect(
    page.locator('.ps-block-card[data-kind="note"]'),
  ).toHaveAttribute("data-typeface", "handwritten");
  await expect(
    page.locator('.ps-block-card[data-kind="note"]'),
  ).toHaveAttribute("data-paper", "lined");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
