import { test, expect } from "@playwright/test";

test("creator modal closes, contains focus, and fits the phone preview", async ({
  page,
}) => {
  await page.goto("/host");
  await page
    .getByRole("link", { name: "Create invitation", exact: true })
    .click();
  const dialog = page.getByRole("dialog", { name: "Create invitation" });
  await expect(dialog).toBeVisible();
  await expect(
    page.getByText("Start with a plan", { exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByText(
      "The details are shared. Each invitation gets a personal touch.",
    ),
  ).toHaveCount(0);
  expect(
    await page
      .locator("#app-viewport")
      .evaluate((el) => (el as HTMLElement).inert),
  ).toBe(true);
  await page.getByRole("button", { name: "Close invitation creator" }).focus();
  await page.keyboard.press("Shift+Tab");
  await expect(
    page.getByRole("button", { name: "Continue to customize", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Close invitation creator" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL("/host");
  await expect(dialog).toHaveCount(0);
  expect(
    await page
      .locator("#app-viewport")
      .evaluate((el) => (el as HTMLElement).inert),
  ).toBe(false);

  await page.setViewportSize({ width: 390, height: 844 });
  await page
    .getByRole("link", { name: "Create invitation", exact: true })
    .click();
  await expect(dialog).toBeVisible();
  await page.reload();
  await expect(dialog).toBeVisible();
  const bounds = (await dialog.boundingBox())!;
  expect(bounds.x).toBeGreaterThan(0);
  expect(bounds.y).toBeGreaterThan(0);
  expect(bounds.x + bounds.width).toBeLessThan(390);
  expect(bounds.y + bounds.height).toBeLessThan(844);
  expect(
    await page
      .locator(".route-modal-body")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBe(true);
  await page.getByRole("button", { name: "Close invitation creator" }).click();
  await expect(page).toHaveURL("/host");
  await expect(dialog).toHaveCount(0);
});
