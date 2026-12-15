import { test, expect } from "@playwright/test";

test("invitation viewing modals open from the list, survive reload, and close to their parent", async ({
  page,
}) => {
  await page.goto("/host/events/new");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Fill with sample details" }).click();
  await page.getByLabel("Event title").fill("Modal viewing check");
  await page.getByRole("button", { name: "Continue to customize" }).click();
  await page.getByRole("button", { name: "Continue to drawing" }).click();
  await page.getByRole("button", { name: "Create event", exact: true }).click();
  const eventDialog = page.getByRole("dialog", {
    name: "Modal viewing check",
    exact: true,
  });
  await expect(eventDialog).toBeVisible();
  const eventPath = new URL(page.url()).pathname;
  await page
    .getByRole("button", { name: "Close invitation", exact: true })
    .click();
  await expect(page).toHaveURL("/host");
  await expect(page.locator(`a[href="${eventPath}"]`)).toBeFocused();
  await page.locator(`a[href="${eventPath}"]`).click();
  await expect(eventDialog).toBeVisible();
  await page.reload();
  await expect(eventDialog).toBeVisible();
  expect(
    await page
      .locator("#app-viewport")
      .evaluate((el) => (el as HTMLElement).inert),
  ).toBe(true);
  const bounds = (await eventDialog.boundingBox())!;
  expect(bounds.x).toBeGreaterThan(0);
  expect(bounds.x + bounds.width).toBeLessThan(390);
  expect(bounds.y + bounds.height).toBeLessThan(844);
  expect(
    await page
      .locator(".route-modal-body")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
  await page.getByRole("button", { name: "Fill sample guest" }).click();
  await page.getByRole("button", { name: "Create guest invitation" }).click();
  const preview = page.getByRole("dialog", {
    name: "A little note for Jamie.",
  });
  await expect(preview).toBeVisible();
  const previewBounds = (await preview.boundingBox())!;
  expect(previewBounds.y).toBeGreaterThan(0);
  expect(previewBounds.y + previewBounds.height).toBeLessThan(844);

  await expect(page.getByRole("dialog")).toHaveCount(1);
  await expect(
    page.getByRole("link", { name: "Open guest experience" }),
  ).toBeVisible();
  await page.reload();
  await expect(preview).toBeVisible();
  await page.getByRole("button", { name: "Close invitation preview" }).click();
  await expect(eventDialog).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(eventDialog).toBeVisible();
  await eventDialog.focus();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL("/host");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(
    await page
      .locator("#app-viewport")
      .evaluate((el) => (el as HTMLElement).inert),
  ).toBe(false);
});
