import { test, expect } from "@playwright/test";

test("demo hub shows two flows and the full app remains directly accessible", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("navigation", { name: "Core flows" }).getByRole("link"),
  ).toHaveCount(2);
  await page
    .getByRole("link", { name: "open an invitation", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Open invitation", exact: true })
    .click();
  await expect(page.locator('[data-step="contents"]')).toBeVisible();
  await page
    .getByRole("button", { name: "Mail your RSVP", exact: true })
    .click();
  await page.getByRole("button", { name: "No", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "No", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Skip", exact: true }).click();
  await page.getByRole("button", { name: "Send reply", exact: true }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Reply sent" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Restart", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Open invitation", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "All flows" }).click();
  await page
    .getByRole("link", { name: "send an invitation", exact: true })
    .click();
  await expect(page.getByLabel("Event name")).toHaveValue(
    "Maya’s housewarming",
  );
  await page
    .getByRole("button", { name: /^(Create event|Save invitation)$/ })
    .click();
  await page
    .getByRole("button", { name: /^(Create event|Save invitation)$/ })
    .click();
  await expect(
    page.getByRole("button", { name: /Choose (a template|an envelope)/ }),
  ).toHaveCount(0);
  await page
    .getByRole("main")
    .getByRole("button", { name: "Preview", exact: true })
    .click();
  await page.getByRole("button", { name: "Continue to guests" }).click();
  await page.getByRole("button", { name: /^Sam Ready to personalize/ }).click();
  await page.getByRole("button", { name: "Preview Sam’s invitation" }).click();
  await expect(page.locator(".ps-block-card")).toHaveCount(0);
  await page.getByRole("button", { name: "Create Sam’s link" }).click();
  await expect(
    page.getByRole("heading", { name: "Link ready for Sam" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "All flows" }).click();
  await expect(
    page.getByRole("link", { name: "full web app", exact: true }),
  ).toHaveCount(0);
  await page.goto("/host");
  await expect(
    page.getByRole("heading", { name: "Your events" }),
  ).toBeVisible();
});

test("demo pages fit mobile and desktop and load all Figma art", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const width of [375, 390, 768, 1440, 1728]) {
    await page.setViewportSize({ width, height: 1117 });
    for (const path of ["/", "/demo/open", "/demo/send"]) {
      await page.goto(path);
      if (path.startsWith("/demo/") && width <= 700)
        await expect(page.locator(".ps-brand")).toBeHidden();
      else await expect(page.locator(".ps-brand")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      await expect
        .poll(() =>
          page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        )
        .toBe(true);
      await expect
        .poll(() =>
          page
            .locator(".ps-site img")
            .evaluateAll((images) =>
              images
                .filter((image) => image.getBoundingClientRect().width > 0)
                .every(
                  (image) =>
                    (image as HTMLImageElement).complete &&
                    (image as HTMLImageElement).naturalWidth > 0,
                ),
            ),
        )
        .toBe(true);
    }
  }
  expect(errors).toEqual([]);
});

test("event color and size are editable, survive reload, and match the preview", async ({
  page,
}) => {
  await page.goto("/demo/send");
  await page.getByLabel("Event name").fill("A different housewarming");
  await page
    .getByRole("button", { name: /^(Create event|Save invitation)$/ })
    .click();
  await page.getByRole("button", { name: "Open paper options" }).click();
  const colors = page.getByRole("group", { name: "Block color" });
  for (const name of [
    "Neutral",
    "Peach",
    "Yellow",
    "Green",
    "Blue",
    "Violet",
  ]) {
    await colors.getByRole("button", { name, exact: true }).click();
    await expect(page.locator(".ps-block-event")).toHaveAttribute(
      "data-color",
      name.toLowerCase(),
    );
  }
  await page.getByRole("button", { name: "Open layout options" }).click();
  await page.getByRole("button", { name: "Expanded", exact: true }).click();
  await page
    .getByRole("button", { name: /^(Create event|Save invitation)$/ })
    .click();
  await page.reload();
  const card = page.getByRole("button", { name: "Edit event details" });
  await expect(card).toHaveAttribute("data-color", "violet");
  await expect(card).toHaveAttribute("data-size", "expanded");
  await card.click();
  await page.getByRole("button", { name: "Open paper options" }).click();
  await colors.getByRole("button", { name: "Blue", exact: true }).click();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(card).toBeFocused();
  await expect(card).toHaveAttribute("data-color", "violet");
  await card.click();
  await page.getByRole("button", { name: "Open paper options" }).click();
  await colors.getByRole("button", { name: "Green", exact: true }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page
    .getByRole("main")
    .getByRole("button", { name: "Preview", exact: true })
    .click();
  await expect(page.getByLabel("Invitation preview")).toContainText(
    "A different housewarming",
  );
  await expect(
    page.getByLabel("Invitation preview").locator(".ps-block-event"),
  ).toHaveAttribute("data-color", "green");
});

test("guest chooses an answer, draws a reply, and keeps it after sending", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/demo/open");
  await page
    .getByRole("button", { name: "Open invitation", exact: true })
    .click();
  await page.getByRole("button", { name: "Reply", exact: true }).click();
  await page.getByRole("button", { name: "Yes", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Yes", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page
    .getByRole("button", { name: "Add a drawing", exact: true })
    .last()
    .click();
  await page
    .getByRole("button", { name: "Drawing sheet 2", exact: true })
    .click();
  const board = page.getByLabel("Draw a reply for Maya");
  const r = (await board.boundingBox())!;
  await page.mouse.move(r.x + 40, r.y + 40);
  await page.mouse.down();
  await page.mouse.move(r.x + 110, r.y + 120, { steps: 12 });
  await page.mouse.up();
  await expect(board.locator("path")).toHaveCount(1);
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(board.locator("path")).toHaveCount(0);
  await page.getByRole("button", { name: "Add house", exact: true }).click();
  await expect(board.locator(".reply-scan")).toBeVisible();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await expect(page.locator(".reply-mail-answer")).toHaveText("Going");
  await expect(page.locator(".reply-mail-drawing .reply-scan")).toBeVisible();
  await page.getByRole("button", { name: "Send reply", exact: true }).click();
  await expect(page.getByRole("status")).toHaveText("Reply sent");
  await page
    .getByRole("button", {
      name: "Add yourself to the guest list",
      exact: true,
    })
    .click();
  await page.getByRole("button", { name: "School", exact: true }).click();
  await expect(page.getByRole("status")).toContainText(
    "Added to the guest list",
  );
  await page
    .getByRole("button", { name: "Keep invitation", exact: true })
    .click();
  await expect(page.getByRole("status")).toHaveText("Saved to your keepsakes");
  expect(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem("ps-demo-keepsake")!),
    ),
  ).toMatchObject({
    answer: "Going",
    relationship: "School",
    drawing: { stamp: true },
  });
});

test("host drawing studio keeps colored pencil marks and erases on the invitation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo/send");
  await page.getByRole("button", { name: "Create event", exact: true }).click();
  await page
    .getByRole("button", { name: "Save invitation", exact: true })
    .click();
  await page.getByRole("button", { name: "Add a block" }).click();
  await page
    .getByRole("button", { name: "Add a drawing", exact: true })
    .click();
  await expect(
    page.getByRole("group", { name: "Ink colors" }).getByRole("button"),
  ).toHaveCount(6);
  await page.getByRole("button", { name: "Blue", exact: true }).click();
  const board = page.getByLabel("Invitation drawing area");
  await board.scrollIntoViewIfNeeded();
  let rect = (await board.boundingBox())!;
  await page.mouse.move(rect.x + 60, rect.y + 60);
  await page.mouse.down();
  await page.mouse.move(rect.x + 100, rect.y + 100, { steps: 10 });
  await page.mouse.up();
  await expect(board.locator("path")).toHaveAttribute("stroke", "#85b6ff");
  await expect(board.locator("path")).toHaveAttribute("stroke-width", "1.4");
  await expect(
    page.getByRole("group", { name: "Drawing surface" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Erase", exact: true }).click();
  await board.scrollIntoViewIfNeeded();
  rect = (await board.boundingBox())!;
  await page.mouse.click(rect.x + 80, rect.y + 80);
  await expect(board.locator("path")).toHaveCount(0);
  await page.getByRole("button", { name: "Erase", exact: true }).click();
  await board.scrollIntoViewIfNeeded();
  rect = (await board.boundingBox())!;
  await page.mouse.move(rect.x + 50, rect.y + 50);
  await page.mouse.down();
  await page.mouse.move(rect.x + 110, rect.y + 100, { steps: 10 });
  await page.mouse.up();
  await expect(board.locator("path")).toHaveAttribute("stroke-width", "1.4");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page
    .getByRole("main")
    .getByRole("button", { name: "Preview", exact: true })
    .click();
  await expect(page.locator(".ps-block-preview-stack path")).toHaveAttribute(
    "stroke",
    "#85b6ff",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("guest links carry a snapshot and keep one guest’s P.S. private from the others", async ({
  page,
  browser,
}) => {
  await page.goto("/demo/send");
  await page.getByRole("button", { name: "Create event", exact: true }).click();
  await page
    .getByRole("button", { name: "Save invitation", exact: true })
    .click();
  await page.getByRole("button", { name: "Add a block" }).click();
  await page.getByRole("button", { name: "Add a note" }).click();
  await page.getByLabel("Note for everyone").fill("Bring a record.");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page
    .getByRole("main")
    .getByRole("button", { name: "Preview", exact: true })
    .click();
  await page.getByRole("button", { name: "Continue to guests" }).click();
  await page.getByRole("button", { name: /^Jo Ready/ }).click();
  await page.getByRole("button", { name: "Add a block" }).click();
  await page.getByRole("button", { name: "Add a note" }).click();
  await page.getByLabel("P.S. to Jo", { exact: true }).fill("Jo, come early.");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("button", { name: "Preview Jo’s invitation" }).click();
  await page.getByRole("button", { name: "Create Jo’s link" }).click();
  const joLink = await page.getByLabel("Invitation link").inputValue();
  await page
    .getByRole("button", { name: "Back to guests", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: /^Jo Link ready/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: /^Jo Link ready/ }).click();
  await page.getByRole("button", { name: "Preview Jo’s invitation" }).click();
  await page.getByRole("button", { name: "View invitation link" }).click();
  await page.getByRole("button", { name: "Mark sent" }).click();
  await page
    .getByRole("button", { name: "Back to guests", exact: true })
    .click();
  await page.getByRole("button", { name: "Edit shared invitation" }).click();
  await page.getByRole("button", { name: "Edit note" }).click();
  await page.getByLabel("Note for everyone").fill("Bring a book.");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page
    .getByRole("main")
    .getByRole("button", { name: "Back", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: /^Jo Sent · edits to share/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: /^Sam Ready/ }).click();
  await page.getByRole("button", { name: "Preview Sam’s invitation" }).click();
  await expect(page.getByText("Bring a book.")).toBeVisible();
  await expect(page.getByText("Jo, come early.")).toHaveCount(0);
  await page.getByRole("button", { name: "Create Sam’s link" }).click();
  const samLink = await page.getByLabel("Invitation link").inputValue();

  const recipient = await browser.newPage({ reducedMotion: "reduce" });
  try {
    await recipient.goto(joLink);
    await recipient
      .getByRole("button", { name: "Open invitation", exact: true })
      .click();
    await expect(recipient.getByText("Bring a record.")).toBeVisible();
    await expect(recipient.getByText("Jo, come early.")).toBeVisible();
    await recipient.goto("about:blank");
    await recipient.goto(samLink);
    await recipient
      .getByRole("button", { name: "Open invitation", exact: true })
      .click();
    await expect(recipient.getByText("Bring a book.")).toBeVisible();
    await expect(recipient.getByText("Jo, come early.")).toHaveCount(0);
  } finally {
    await recipient.close();
  }
});

test("personal attachments and drawings stay with their guest when the host returns", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo/send");
  await page.getByRole("button", { name: "Create event", exact: true }).click();
  await page
    .getByRole("button", { name: "Save invitation", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Choose guests", exact: true })
    .click();
  await page.getByRole("button", { name: /^Jo Ready/ }).click();
  await page.getByRole("button", { name: "Add a block" }).click();
  await page.getByRole("button", { name: "Add a drawing" }).click();
  const board = page.getByLabel("Invitation drawing area");
  await board.scrollIntoViewIfNeeded();
  const bounds = (await board.boundingBox())!;
  await page.mouse.click(bounds.x + 40, bounds.y + 40);
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Edit drawing" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Add a block" }).click();
  await page.getByRole("button", { name: "Add a photo" }).click();
  await page
    .getByLabel("Attach a photo", { exact: true })
    .setInputFiles("public/till-then/envelope-style/photo.png");
  await expect(
    page.getByRole("img", { name: "Photo attached for Jo" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("button", { name: "Add a block" }).click();
  await page.getByRole("button", { name: "Stickers & cards" }).click();
  await page.getByRole("button", { name: "Heart", exact: true }).click();
  await page
    .getByRole("button", { name: "A little thank you", exact: true })
    .click();
  await page
    .getByLabel("Card message for Jo (optional)")
    .fill("Thanks for helping me move.");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("button", { name: "Guests", exact: true }).click();
  await page.getByRole("link", { name: "Save & leave" }).click();
  await page
    .getByRole("link", { name: "send an invitation", exact: true })
    .click();
  await expect(
    page.locator(".ps-guest-nav").getByText("Guests", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: /^Jo P.S. draft/ }).click();
  await page.getByRole("button", { name: "Preview Jo’s invitation" }).click();
  const attachments = page.getByLabel("Attachments for Jo", { exact: true });
  await expect(
    page.getByRole("img", { name: "Photo attached for Jo" }),
  ).toBeVisible();
  await expect(
    attachments.getByRole("img", { name: "Heart", exact: true }),
  ).toBeVisible();
  await expect(attachments).toContainText("Thanks for helping me move.");
  await page.getByRole("button", { name: "Back to personalization" }).click();
  await page.getByRole("button", { name: "Guests", exact: true }).click();
  await page.getByRole("button", { name: /^Sam Ready/ }).click();
  await expect(
    page.getByRole("img", { name: "Hand-drawn keepsake for Sam" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Preview Sam’s invitation" }).click();
  await expect(page.locator(".ps-block-card")).toHaveCount(0);
});

test("guest lifts the flap and browses the paper keepsakes", async ({
  page,
}) => {
  await page.goto("/demo/open");
  const envelope = page.getByRole("button", {
    name: "Open invitation from Maya",
    exact: true,
  });
  const bounds = (await envelope.boundingBox())!;
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + 70);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y - 20, {
    steps: 8,
  });
  await page.mouse.up();
  await expect(
    page.locator('[data-step="opening"] .po-envelope-letter'),
  ).toBeVisible();
  await expect(page.locator('[data-step="contents"]')).toBeVisible();
  const allKeepsakes = page.getByRole("button", { name: "All keepsakes" });
  await expect(allKeepsakes).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "View invitation" }).click();
  await expect(allKeepsakes).toHaveAttribute("aria-pressed", "false");
  const invitation = page.locator(".po-item.po-active");
  await expect(invitation).toContainText("Maya’s housewarming");
  await invitation.scrollIntoViewIfNeeded();
  const paper = (await invitation.boundingBox())!;
  await page.mouse.move(paper.x + paper.width / 2, paper.y + paper.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    paper.x + paper.width / 2 - 110,
    paper.y + paper.height / 2,
    {
      steps: 8,
    },
  );
  await page.mouse.up();
  await expect(
    invitation.getByRole("img", { name: "Photo attached for everyone" }),
  ).toBeVisible();

  await allKeepsakes.click();
  await expect(allKeepsakes).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("button", { name: "View invitation" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "View note" }).click();
  await expect(allKeepsakes).toHaveAttribute("aria-pressed", "false");
  await expect(invitation).toContainText("P.S. can’t wait to see you.");
  await expect(
    page.getByRole("button", { name: "Reply", exact: true }),
  ).toBeVisible();
});
