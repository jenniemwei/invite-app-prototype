import { test, expect } from "@playwright/test";

test("paper opening supports cancelled drags, keyboard opening and keepsake navigation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo/open");
  const progress = page.getByRole("progressbar", {
    name: "Invitation progress",
  });
  await expect(progress).toHaveAttribute("aria-valuetext", "Open, step 1 of 5");
  await page
    .locator(".po-closed img")
    .evaluate((img) => (img as HTMLImageElement).decode());
  await page.screenshot({ path: "/tmp/ps-guided/open-sealed.png" });
  const envelope = page.getByRole("button", {
    name: "Open invitation from Maya",
    exact: true,
  });
  const box = (await envelope.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 100);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + 80);
  await page.mouse.up();
  await expect(page.locator('[data-step="sealed"]')).toBeVisible();
  await envelope.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator(".po-reveal")).toBeVisible();
  await page.screenshot({ path: "/tmp/ps-guided/open-reveal.png" });
  await expect(page.locator('[data-step="contents"]')).toBeVisible();
  await expect(progress).toHaveAttribute(
    "aria-valuetext",
    "Overview, step 2 of 5",
  );
  await page
    .locator(".paper-opening img")
    .evaluateAll((imgs) =>
      Promise.all(imgs.map((img) => (img as HTMLImageElement).decode())),
    );
  await page.screenshot({ path: "/tmp/ps-guided/open-gallery.png" });
  await page
    .getByRole("button", { name: "View invitation", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "All keepsakes" }),
  ).toHaveAttribute("aria-pressed", "false");
  await expect(progress).toHaveAttribute(
    "aria-valuetext",
    "Details, step 3 of 5",
  );
  await page.screenshot({ path: "/tmp/ps-guided/open-card.png" });
  await page.keyboard.press("ArrowRight");
  await expect(
    page.locator('.po-active img[alt="Photo attached for everyone"]'),
  ).toBeVisible();
  await page.getByRole("button", { name: "All keepsakes" }).click();
  await page.getByRole("button", { name: "View note", exact: true }).click();
  await expect(page.locator(".po-active")).toContainText(
    "P.S. can’t wait to see you.",
  );
  await page
    .getByRole("button", { name: "Guest overview", exact: true })
    .click();
  await expect(progress).toHaveAttribute(
    "aria-valuetext",
    "Guests, step 4 of 5",
  );
  await page.getByRole("button", { name: "Reply", exact: true }).click();
  await expect(progress).toHaveAttribute("aria-valuetext", "RSVP, step 5 of 5");
  await expect(
    page.getByRole("button", { name: "Decide later", exact: true }),
  ).toBeVisible();
});

test("paper selection paints the invitation and note immediately", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo/send");
  await page.getByRole("button", { name: "Create event", exact: true }).click();
  await page.getByRole("button", { name: "Open paper options" }).click();
  const event = page.locator(".ps-block-start-card > .ps-block-event");
  for (const paper of ["punched", "lined", "torn"]) {
    await page
      .getByRole("button", { name: `${paper} paper`, exact: true })
      .click();
    await expect(event).toHaveCSS(
      "background-image",
      new RegExp(`/editor/${paper}\\.png`),
    );
    await expect(event).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  }
  await page.screenshot({ path: "/tmp/ps-guided/paper-edit-invite.png" });
  await page.getByRole("button", { name: "plain paper", exact: true }).click();
  await expect(event).toHaveCSS("background-image", "none");
  await page.getByRole("button", { name: "Save invitation" }).click();
  await page.getByRole("button", { name: "Add a note", exact: true }).click();
  await page.getByLabel("Note for everyone").fill("A note on real paper.");
  await page.getByRole("button", { name: "Open paper options" }).click();
  const note = page.locator("textarea.ps-block-note-input");
  for (const paper of ["lined", "torn", "punched"]) {
    await page
      .getByRole("button", { name: `${paper} paper`, exact: true })
      .click();
    await expect(note).toHaveCSS(
      "background-image",
      new RegExp(`/editor/${paper}\\.png`),
    );
    await expect(note).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  }
  await page.screenshot({ path: "/tmp/ps-guided/paper-edit-note.png" });
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.reload();
  await expect(page.locator(".ps-block-card")).toHaveCSS(
    "background-image",
    /\/editor\/punched\.png/,
  );
});

test("guest overview leads to minimal RSVP and deciding later keeps the invitation open", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/demo/open");
  await page
    .getByRole("button", { name: "Open invitation", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Guest overview", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Who’s going" }),
  ).toBeVisible();
  await expect(page.getByText("Sophia", { exact: true })).toBeVisible();
  await page
    .locator(".po-guests img")
    .evaluateAll((imgs) =>
      Promise.all(imgs.map((img) => (img as HTMLImageElement).decode())),
    );
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "/tmp/ps-guided/guests-opening-final.png" });
  await page.getByRole("button", { name: "RSVP", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Your RSVP", exact: true }),
  ).toBeVisible();
  await page
    .locator(".rsvp-flow img")
    .evaluateAll((imgs) =>
      Promise.all(imgs.map((img) => (img as HTMLImageElement).decode())),
    );
  await page.screenshot({ path: "/tmp/ps-guided/rsvp-opening-final.png" });
  await page.getByRole("button", { name: "Decide later", exact: true }).click();
  await expect(page.locator('[data-step="contents"]')).toBeVisible();
  await page.getByRole("button", { name: "Reply", exact: true }).click();
  await page.getByRole("button", { name: "No", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "No", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Skip", exact: true }).click();
  await expect(page.locator(".reply-mail-answer")).toHaveText("Can’t make it");
});

test("left and right taps navigate while RSVP circles a choice before continuing", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/demo/open");
  await page
    .getByRole("button", { name: "Open invitation", exact: true })
    .click();
  await page.getByRole("button", { name: "Next view", exact: true }).click();
  await expect(page.locator(".po-active")).toContainText("Maya’s housewarming");
  await page.mouse.click(290, 210);
  await expect(page.locator(".po-active")).toHaveAttribute("data-item", "1");
  await page.mouse.click(90, 210);
  await expect(page.locator(".po-active")).toHaveAttribute("data-item", "0");
  await page
    .getByRole("button", { name: "Previous view", exact: true })
    .click();
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "data-stage",
    "overview",
  );
  await page
    .getByRole("button", { name: "Guest overview", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Previous view", exact: true })
    .click();
  await expect(page.locator(".po-active")).toHaveAttribute("data-item", "3");
  await page.getByRole("button", { name: "Next view", exact: true }).click();
  await page.getByRole("button", { name: "Next view", exact: true }).click();
  const yes = page.getByRole("button", { name: "Yes", exact: true });
  const no = page.getByRole("button", { name: "No", exact: true });
  await yes.click();
  await expect(yes.locator(".reply-circle")).toBeVisible();
  await no.click();
  await expect(no.locator(".reply-circle")).toBeVisible();
  await expect(yes.locator(".reply-circle")).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Your RSVP", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Skip", exact: true }).click();
  await expect(page.locator(".reply-mail-answer")).toHaveText("Can’t make it");
});

test("opening and RSVP fill short and tall phone viewports", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [430, 932],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/demo/open");
    const screen = page.locator(".env-screen");
    await expect(screen).toHaveCSS("height", `${height}px`);
    await expect(page.locator(".paper-opening")).toHaveCSS(
      "height",
      `${height}px`,
    );
    await page
      .getByRole("button", { name: "Open invitation", exact: true })
      .click();
    await page.getByRole("button", { name: "Next view", exact: true }).click();
    const envelope = await page.locator(".po-empty-envelope").boundingBox();
    expect(envelope!.y + envelope!.height).toBeGreaterThanOrEqual(height);
    await page.getByRole("button", { name: "Reply", exact: true }).click();
    await page.getByRole("button", { name: "Yes", exact: true }).click();
    const next = await page
      .getByRole("button", { name: "Continue", exact: true })
      .boundingBox();
    const later = await page
      .getByRole("button", { name: "Decide later", exact: true })
      .boundingBox();
    expect(next!.y).toBeGreaterThan(later!.y + later!.height);
    expect(next!.y + next!.height).toBeLessThan(height);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({ path: `/tmp/ps-guided/rsvp-circle-${width}.png` });
  }
});
