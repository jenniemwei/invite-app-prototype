import { test, expect } from "@playwright/test";
test("host creates two personal invitations; phone responds; host sees the correct headcount", async ({
  page,
  browser,
}, testInfo) => {
  await page.goto("/host");
  await page
    .getByRole("link", { name: "Create invitation", exact: true })
    .click();
  await page.getByRole("button", { name: "Fill with sample details" }).click();
  await page.getByLabel("Event title").fill("Dinner at mine");
  await page.getByRole("button", { name: "Continue to customize" }).click();
  await page.getByRole("button", { name: "Garden", exact: true }).click();
  await page.getByRole("button", { name: "Envelope", exact: true }).click();
  await page.getByRole("button", { name: "Parchment", exact: true }).click();
  await page.getByRole("button", { name: "Stickers", exact: true }).click();
  await page.getByRole("button", { name: "Star", exact: true }).click();
  await page.getByRole("button", { name: "Continue to drawing" }).click();
  const drawing = page.getByLabel("Invitation drawing area");
  const bounds = (await drawing.boundingBox())!;
  await page.mouse.move(bounds.x + 30, bounds.y + 65);
  await page.mouse.down();
  await page.mouse.move(bounds.x + 75, bounds.y + 85, { steps: 5 });
  await page.mouse.up();
  await expect(drawing.locator(".stationery-marks path")).toHaveCount(1);
  await page.getByRole("button", { name: "Envelope", exact: true }).click();
  await page.getByRole("button", { name: "Heart", exact: true }).click();
  await page
    .getByRole("button", { name: "Place sticker", exact: true })
    .click();
  await expect(
    page.getByLabel("Envelope drawing area").locator('[data-sticker="heart"]'),
  ).toHaveCount(1);
  await page.getByRole("button", { name: "Create event", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Your guests" }),
  ).toBeVisible();
  const eventURL = page.url();
  await page.getByRole("button", { name: "Fill sample guest" }).click();
  await page.getByRole("button", { name: "Create guest invitation" }).click();
  await expect(
    page.getByRole("heading", { name: "A little note for Jamie." }),
  ).toBeVisible();
  const jamieLink = await page
    .getByRole("link", { name: "Open guest experience" })
    .getAttribute("href");
  await page.goto(eventURL);
  await page.getByLabel("Guest name", { exact: true }).fill("Sam");
  await page
    .getByLabel("A note just for them")
    .fill("Sam, bring your stories.");
  await page.getByRole("button", { name: "Create guest invitation" }).click();
  const samLink = await page
    .getByRole("link", { name: "Open guest experience" })
    .getAttribute("href");
  expect(samLink).not.toBe(jamieLink);
  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const guest = await phone.newPage();
  await guest.goto(`http://localhost:3101${jamieLink}`);
  const envelope = guest.getByRole("button", {
    name: "Open invitation envelope",
  });
  await expect(envelope).toBeVisible();
  await expect(envelope).toHaveAttribute("data-envelope", "parchment");
  await expect(envelope.locator('[data-sticker="heart"]')).toHaveCount(1);
  const target = await envelope.boundingBox();
  expect(target).not.toBeNull();
  await guest.mouse.move(
    target!.x + target!.width * 0.15,
    target!.y + target!.height * 0.55,
  );
  await guest.mouse.down();
  await guest.mouse.move(
    target!.x + target!.width * 0.75,
    target!.y + target!.height * 0.55,
    { steps: 8 },
  );
  await guest.mouse.up();
  await expect(guest.getByText("Invitation for Jamie")).toBeVisible();
  await expect(guest.locator(".invitation-card")).toHaveAttribute(
    "data-template",
    "garden",
  );
  await expect(
    guest.locator(".invitation-card .stationery-marks path"),
  ).toHaveCount(1);
  await expect(
    guest.locator('.invitation-card [data-sticker="star"]'),
  ).toHaveCount(1);
  await expect(
    guest.getByRole("button", { name: "Personal note" }),
  ).toBeVisible();
  await guest.screenshot({
    path: testInfo.outputPath("guest-mobile.png"),
    fullPage: true,
  });
  await guest.getByRole("button", { name: "RSVP", exact: true }).click();
  await guest.getByRole("radio", { name: "I need time" }).check();
  await guest
    .getByLabel("When can you get back to them?")
    .fill(new Date(Date.now() + 86400000).toISOString().slice(0, 16));
  await guest.getByRole("button", { name: "Confirm response" }).click();
  await expect(
    guest.getByRole("heading", { name: "A little breathing room." }),
  ).toBeVisible();
  await guest
    .getByRole("button", { name: "View invitation or change response" })
    .click();
  await guest.getByRole("radio", { name: "Yes, I’ll be there" }).check();
  await guest.getByRole("button", { name: "Confirm response" }).click();
  await expect(
    guest.getByRole("heading", { name: "There’s a place for you." }),
  ).toBeVisible();
  const downloadReady = guest.waitForEvent("download");
  await guest.getByRole("button", { name: "Download calendar file" }).click();
  expect((await downloadReady).suggestedFilename()).toBe("invitation.ics");
  await guest.reload();
  await expect(
    guest.getByRole("heading", { name: "There’s a place for you." }),
  ).toBeVisible();
  await page.goto(eventURL);
  await expect(page.locator(".stat-yes strong")).toHaveText("1");
  await expect(page.locator(".stat-unanswered strong")).toHaveText("1");
  await page.screenshot({
    path: testInfo.outputPath("host-overview.png"),
    fullPage: true,
  });
  await guest.goto(`http://localhost:3101${samLink}`);
  await guest.getByRole("button", { name: "Skip envelope" }).click();
  await guest.getByRole("button", { name: "Personal note" }).click();
  await expect(guest.getByText("Sam, bring your stories.")).toBeVisible();
  await expect(guest.getByText("Invitation for Jamie")).toHaveCount(0);
  await guest.getByRole("button", { name: "RSVP", exact: true }).click();
  await guest.getByRole("radio", { name: "I can’t attend" }).check();
  await guest.getByRole("button", { name: "Confirm response" }).click();
  await expect(
    guest.getByRole("heading", { name: "Thanks for letting them know." }),
  ).toBeVisible();
  await page.reload();
  await expect(page.locator(".stat-no strong")).toHaveText("1");
  await expect(page.locator(".stat-yes strong")).toHaveText("1");
  await guest.goto("http://localhost:3101/i/invalid");
  await expect(
    guest.getByRole("heading", { name: "We couldn’t open this invitation." }),
  ).toBeVisible();
  await expect(guest.locator(".error-notice")).toContainText("not valid");
  await phone.close();
});
