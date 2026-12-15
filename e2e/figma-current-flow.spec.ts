import { expect, test, type Page } from "@playwright/test";

async function basic(page: Page) {
  await page.getByLabel("Event name", { exact: true }).fill("Dinner at mine");
  await page.getByLabel("Location", { exact: true }).fill("24 Garden Street");
  await page
    .getByRole("button", { name: "Date and time", exact: true })
    .click();
  await page.getByLabel("Date", { exact: true }).fill("2027-01-16");
  await page.getByLabel("Time", { exact: true }).fill("19:00");
  await page.getByRole("button", { name: "Save", exact: true }).click();
}
async function assetsReady(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((image) => { image.loading = "eager"; return image.decode(); }));
  });
}

test("optional details are transactional and survive navigation and reload", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo/send");
  await basic(page);
  await page.getByRole("button", { name: "Edit dress code" }).click();
  await page
    .getByRole("textbox", { name: "Dress code", exact: true })
    .fill("Something festive");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByRole("button", { name: "Edit dress code" }).click();
  await expect(
    page.getByRole("textbox", { name: "Dress code", exact: true }),
  ).toHaveValue("");
  await page
    .getByRole("textbox", { name: "Dress code", exact: true })
    .fill("Something festive");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("button", { name: "Edit requests" }).click();
  await page
    .getByRole("textbox", { name: "Requests", exact: true })
    .fill("Bring slippers");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("button", { name: "Edit requests" }).click();
  const badge = page.getByRole("button", { name: "Collapse issues badge" });
  if (await badge.isVisible()) await badge.click();
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await page.getByRole("button", { name: "Create event", exact: true }).click();
  await page.getByRole("button", { name: "torn paper" }).click();
  await page
    .getByRole("group", { name: "Paper color" })
    .getByRole("button", { name: "Blue", exact: true })
    .click();
  await page.reload();
  const preview = page.locator(".fc-main-preview .ps-block-event");
  await expect(preview).toHaveAttribute("data-paper", "torn");
  await expect(preview).toHaveAttribute("data-color", "blue");
  await expect(preview).toContainText("Something festive");
  await expect(preview).not.toContainText("Bring slippers");
  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByLabel("Event name", { exact: true })).toHaveValue(
    "Dinner at mine",
  );
});

for (const size of [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 1200, height: 1100 },
]) {
  test(`current Figma layout stays usable at ${size.width}×${size.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(size);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/demo/send");
    await basic(page);
    await page
      .getByRole("button", { name: "Create event", exact: true })
      .click();
    await assetsReady(page);
    const preview = page.locator(".fc-main-preview");
    const before = await preview.boundingBox();
    await page.getByRole("button", { name: "torn paper" }).click();
    await page
      .locator(".fc-options-scroll")
      .evaluate((el) => (el.scrollTop = el.scrollHeight));
    const after = await preview.boundingBox();
    expect(after!.y).toBe(before!.y);
    expect(after!.height).toBe(before!.height);
    await page.screenshot({ path: `/tmp/ps-paper-${size.width}.png` });
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page.getByRole("button", { name: "handwritten type" }).click();
    await page.getByRole("button", { name: "center layout" }).click();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page
      .getByRole("group", { name: "Envelope color" })
      .getByRole("button", { name: "Peach", exact: true })
      .click();
    await expect(page.locator(".fc-envelope")).toHaveAttribute(
      "data-envelope-color",
      "peach",
    );
    await assetsReady(page);
    await page.screenshot({ path: `/tmp/ps-envelope-${size.width}.png` });
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page
      .getByRole("button", { name: "Add a block", exact: true })
      .click();
    await page.getByRole("button", { name: "Add a note", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Add to invite", exact: true }),
    ).toBeDisabled();
    await page
      .getByLabel("Note for everyone", { exact: true })
      .fill("Bring a record.");
    await page.getByRole("button", { name: "torn paper" }).click();
    await expect(
      page.getByLabel("Note for everyone", { exact: true }),
    ).toHaveAttribute("data-paper", "torn");
    const dialog = page.getByRole("dialog");
    expect(
      await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    ).toBe(true);
    await assetsReady(page);
    await page.screenshot({ path: `/tmp/ps-note-${size.width}.png` });
    await page
      .getByRole("button", { name: "Add to invite", exact: true })
      .click();
    const devBadge = page.getByRole("button", {
      name: "Collapse issues badge",
    });
    if (await devBadge.isVisible()) await devBadge.click();
    await page.getByRole("button", { name: "Edit note", exact: true }).click();
    await page
      .getByRole("button", { name: "Remove block", exact: true })
      .click();
    await expect(page.locator(".fc-collage .ps-block-card")).toHaveCount(0);
    await page
      .getByRole("button", { name: "Undo remove", exact: true })
      .click();
    await expect(page.locator(".fc-collage .ps-block-card")).toContainText(
      "Bring a record.",
    );
    await assetsReady(page);
    await page.screenshot({ path: `/tmp/ps-extras-${size.width}.png` });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page
      .getByRole("button", { name: "Save invite", exact: true })
      .click();
    await page.getByRole("button", { name: /^Sam Ready/ }).click();
    await page
      .getByRole("button", { name: "Preview Sam’s invitation" })
      .click();
    await page.getByRole("button", { name: "Create Sam’s link" }).click();
    const href = await page
      .getByRole("link", { name: "Open as guest" })
      .getAttribute("href");
    await page.goto(href!);
    await expect(page.locator(".paper-opening")).toHaveAttribute(
      "data-envelope-color",
      "peach",
    );
  });
}
