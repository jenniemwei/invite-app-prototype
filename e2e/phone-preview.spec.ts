import { test, expect } from "@playwright/test";

test("responsive invitation app preserves the draft across viewport sizes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/host/events/new");
  await page.getByLabel("Event title").fill("Keep this draft");
  const dialog = page.getByRole("dialog", { name: "Create invitation" });
  await expect(dialog).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Phone", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Desktop", exact: true }),
  ).toHaveCount(0);

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByLabel("Event title")).toHaveValue("Keep this draft");
  const bounds = (await dialog.boundingBox())!;
  expect(bounds.x).toBeGreaterThan(0);
  expect(bounds.x + bounds.width).toBeLessThan(390);
  await page.getByRole("button", { name: "Fill with sample details" }).click();
  await page.getByRole("button", { name: "Continue to customize" }).click();
  await expect(
    dialog.getByRole("heading", { level: 1, name: "Customize" }),
  ).toBeFocused();
  await expect(dialog.getByRole("heading")).toHaveCount(1);
  await expect(
    dialog.getByRole("button", { name: "Parchment", exact: true }),
  ).toHaveCount(0);
  await dialog.getByRole("button", { name: "Envelope", exact: true }).click();
  await expect(
    dialog.getByRole("button", { name: "Parchment", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Continue to drawing" }).click();
  await page.getByRole("button", { name: "Create event", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Your guests" }),
  ).toBeVisible();
  const workspace = page.locator(".workspace-grid");
  const columns = () =>
    workspace.evaluate(
      (el) => getComputedStyle(el).gridTemplateColumns.split(" ").length,
    );
  await expect.poll(columns).toBe(1);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(columns).toBe(2);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Your guests" }),
  ).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/i/invalid");
  await expect(
    page.getByRole("heading", { name: "We couldn’t open this invitation." }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Envelope playground" }),
  ).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
