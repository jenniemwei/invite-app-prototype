import { test, expect } from "@playwright/test";

test("minimal mobile guest flow keeps sharing and manual sent status separate", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async () => {
        throw new DOMException("Cancelled", "AbortError");
      },
    });
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async () => {} },
    });
  });
  await page.goto("/demo/send");
  await page
    .getByRole("button", { name: /^(Create event|Save invitation)$/ })
    .click();
  await page
    .getByRole("button", { name: /^(Create event|Save invitation)$/ })
    .click();
  await page
    .getByRole("main")
    .getByRole("button", { name: "Preview", exact: true })
    .click();
  await page.getByRole("button", { name: "Continue to guests" }).click();
  await page.screenshot({ path: "/tmp/ps-guests/guests.png" });
  await page.getByRole("button", { name: "Add a guest" }).click();
  await page.getByLabel("Guest name").fill("Riley");
  await page.getByRole("button", { name: "Add guest", exact: true }).click();
  await page.getByRole("button", { name: /^Sam Ready/ }).click();
  await page.getByRole("button", { name: "Add a block", exact: true }).click();
  await page.getByRole("button", { name: "Add a note", exact: true }).click();
  await page
    .getByLabel("P.S. to Sam", { exact: true })
    .fill("Come early and pick the first record.");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.screenshot({ path: "/tmp/ps-guests/personal.png" });
  await page.getByRole("button", { name: "Preview Sam’s invitation" }).click();
  await page.getByRole("button", { name: "Create Sam’s link" }).click();
  await page.getByRole("button", { name: "Share", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Mark sent", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Copy link", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Link copied.");
  await expect(
    page.getByRole("button", { name: "Mark sent", exact: true }),
  ).toBeVisible();
  await page
    .locator("img")
    .evaluateAll((images) =>
      Promise.all(
        images.map((i) => (i as HTMLImageElement).decode().catch(() => {})),
      ),
    );
  await page.screenshot({ path: "/tmp/ps-guests/share.png" });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Mark sent", exact: true }).click();
  await expect(page.getByText("Marked sent", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Back to guests" }).click();
  await expect(
    page.getByRole("button", { name: "Sam Sent", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Sam Sent", exact: true }),
  ).toBeVisible();
});
