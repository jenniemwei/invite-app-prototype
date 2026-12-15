import { test, expect, type Page } from "@playwright/test";

async function reply(page: Page, url = "/demo/open") {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(url);
  await page
    .getByRole("button", {
      name: url.includes("#invite=")
        ? "Open invitation for Sam"
        : "Open invitation from Jennie",
      exact: true,
    })
    .press("Enter");
  await expect(page.locator(".paper-opening")).toHaveAttribute(
    "data-phase",
    "contents",
  );
  await page.getByRole("button", { name: /^(RSVP|Change RSVP)$/, exact: true }).press("Enter");
  await expect(page.getByRole("heading", { name: "Your RSVP" })).toBeVisible();
  const badge = page.getByRole("button", { name: "Collapse issues badge" });
  if (await badge.isVisible()) await badge.click();
}
async function add(page: Page, kind: string) {
  await page
    .getByRole("button", { name: "Add to your reply", exact: true })
    .click();
  await page
    .getByRole("button", { name: `Add a ${kind}`, exact: true })
    .click();
}
async function send(page: Page) {
  await page.getByRole("button", { name: "Review reply", exact: true }).click();
  await page.getByRole("button", { name: /^(Send|Update) RSVP$/ }).click();
  await expect(
    page.getByRole("heading", { name: "RSVP sent", exact: true }),
  ).toBeVisible();
}
async function saved(page: Page) {
  return page.evaluate(() =>
    JSON.parse(
      Object.entries(localStorage).find(([key]) =>
        key.startsWith("ps-rsvp-v1-"),
      )![1],
    ),
  );
}
function wav() {
  const b = Buffer.alloc(16044);
  b.write("RIFF");
  b.writeUInt32LE(16036, 4);
  b.write("WAVEfmt ", 8);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24);
  b.writeUInt32LE(16000, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(16000, 40);
  return b;
}
test("notes cancel cleanly, restore drafts, and update only on submission", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await reply(page);
  await page.getByRole("button", { name: "Yes", exact: true }).click();
  await add(page, "note");
  await expect(
    page.getByRole("button", { name: "Add to reply", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("textbox", { name: "P.S. to your host", exact: true })
    .fill("Discard this");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  expect((await saved(page)).draft.extras).toHaveLength(0);
  await add(page, "note");
  await page
    .getByRole("textbox", { name: "P.S. to your host", exact: true })
    .fill("Bringing dessert!");
  await page.getByRole("button", { name: "Add to reply", exact: true }).click();
  await send(page);
  expect((await saved(page)).submitted.extras[0].text).toBe(
    "Bringing dessert!",
  );
  await page.getByRole("button", { name: "Change RSVP", exact: true }).click();
  await page.getByRole("button", { name: "No", exact: true }).click();
  expect((await saved(page)).submitted.answer).toBe("Going");
  await reply(page);
  await expect(
    page.getByRole("button", { name: "No", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "No", exact: true }).click();
  await expect(page.locator(".rsvp-collage")).toContainText(
    "Bringing dessert!",
  );
  await send(page);
  expect((await saved(page)).submitted.answer).toBe("Can’t make it");
  await page
    .getByRole("button", { name: "Keep invitation", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Invitation kept" }),
  ).toBeVisible();
  expect((await saved(page)).kept).toBe(true);
});
test("declined microphone offers a working audio upload", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("Denied", "NotAllowedError");
    };
  });
  await reply(page);
  await page.getByRole("button", { name: "Yes", exact: true }).click();
  await add(page, "voice note");
  await page.getByRole("button", { name: "Start recording" }).click();
  await expect(page.locator(".fc-error[role=alert]")).toContainText(
    "Microphone access was declined",
  );
  await page
    .getByLabel("Upload audio", { exact: true })
    .setInputFiles({ name: "hello.wav", mimeType: "audio/wav", buffer: wav() });
  await expect(page.getByLabel("Preview voice note")).toBeVisible();
  await page.getByRole("button", { name: "Add to reply", exact: true }).click();
  await send(page);
  expect((await saved(page)).submitted.extras[0]).toMatchObject({
    type: "voice",
    seconds: 1,
  });
});
test("recording stops on cancel and records a playable attachment", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["microphone"]);
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const audio = new AudioContext();
      await audio.resume();
      const oscillator = audio.createOscillator();
      const destination = audio.createMediaStreamDestination();
      oscillator.connect(destination);
      oscillator.start();
      const stream = destination.stream;
      (window as unknown as { audioTracks: MediaStreamTrack[] }).audioTracks =
        stream.getTracks();
      return stream;
    };
  });
  await reply(page);
  await page.getByRole("button", { name: "Yes", exact: true }).click();
  await add(page, "voice note");
  await page.getByRole("button", { name: "Start recording" }).click();
  await expect(
    page.getByRole("button", { name: "Stop recording" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  expect(
    await page.evaluate(() =>
      (
        window as unknown as { audioTracks: MediaStreamTrack[] }
      ).audioTracks.every((t) => t.readyState === "ended"),
    ),
  ).toBe(true);
  await add(page, "voice note");
  await page.getByRole("button", { name: "Start recording" }).click();
  await expect(page.locator(".rsvp-voice-editor [role=status]")).toContainText(
    "0:01",
  );
  await page.getByRole("button", { name: "Stop recording" }).click();
  await expect(page.getByLabel("Preview voice note")).toBeVisible();
  await page.getByRole("button", { name: "Add to reply", exact: true }).click();
  await send(page);
  expect((await saved(page)).submitted.extras[0].src).toMatch(/^data:audio\//);
});
test("storage failure stays on review and can be retried", async ({ page }) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (
        key.startsWith("ps-rsvp-v1-") &&
        sessionStorage.getItem("fail-rsvp") === "1"
      )
        throw new DOMException("Full", "QuotaExceededError");
      return original.call(this, key, value);
    };
  });
  await reply(page);
  await page.getByRole("button", { name: "No", exact: true }).click();
  await page.getByRole("button", { name: "Review reply", exact: true }).click();
  await page.evaluate(() => sessionStorage.setItem("fail-rsvp", "1"));
  await page.getByRole("button", { name: "Send RSVP", exact: true }).click();
  await expect(page.locator(".fc-error[role=alert]")).toContainText(
    "could not be saved",
  );
  expect((await saved(page)).submitted).toBeUndefined();
  await page.evaluate(() => sessionStorage.removeItem("fail-rsvp"));
  await page.getByRole("button", { name: "Send RSVP", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "RSVP sent", exact: true }),
  ).toBeVisible();
});
test("a submitted guest reply appears on the host guest screen", async ({
  page,
  context,
}) => {
  await page.goto("/demo/send");
  await page.getByLabel("Event name", { exact: true }).fill("Dinner");
  await page.getByLabel("Location", { exact: true }).fill("My place");
  await page
    .getByRole("button", { name: "Date and time", exact: true })
    .click();
  await page.getByLabel("Date", { exact: true }).fill("2027-01-16");
  await page.getByLabel("Time", { exact: true }).fill("19:00");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("button", { name: "Create event", exact: true }).click();
  for (let i = 0; i < 3; i++)
    await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByRole("button", { name: "Save invite", exact: true }).click();
  await page.getByRole("button", { name: /^Sam Ready/ }).click();
  await page.getByRole("button", { name: "Preview Sam’s invitation" }).click();
  await page.getByRole("button", { name: "Create Sam’s link" }).click();
  const url = await page
    .getByRole("link", { name: "Open as guest" })
    .getAttribute("href");
  const guest = await context.newPage();
  await reply(guest, url!);
  await guest.getByRole("button", { name: "Yes", exact: true }).click();
  await add(guest, "note");
  await guest
    .getByRole("textbox", { name: "P.S. to your host", exact: true })
    .fill("See you at dinner");
  await guest
    .getByRole("button", { name: "Add to reply", exact: true })
    .click();
  await send(guest);
  await guest
    .getByRole("button", { name: "Keep invitation", exact: true })
    .click();
  expect(JSON.parse((await saved(guest)).keptInvitation).event.title).toBe(
    "Dinner",
  );
  await page
    .getByRole("button", { name: "Back to guests", exact: true })
    .click();
  await page.getByRole("button", { name: /^Sam Going/ }).click();
  await page
    .getByRole("button", { name: "View RSVP · Going", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toContainText("See you at dinner");
});
for (const width of [320, 390, 1200])
  test(`RSVP fits ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 844 });
    await reply(page);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({ path: `/tmp/ps-rsvp-answer-${width}.png` });
    await page.getByRole("button", { name: "Yes", exact: true }).click();
    await add(page, "note");
    await expect(
      page.getByRole("textbox", { name: "P.S. to your host", exact: true }),
    ).toBeInViewport();
    await page.screenshot({ path: `/tmp/ps-rsvp-editor-${width}.png` });
  });
test("photo and drawing attachments submit and removed extras can be restored", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await reply(page);
  await page.getByRole("button", { name: "Yes", exact: true }).click();
  await add(page, "photo");
  await expect(
    page.getByRole("button", { name: "Add to reply", exact: true }),
  ).toBeDisabled();
  await page
    .getByLabel("Attach a photo")
    .setInputFiles({
      name: "memory.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j3c8AAAAASUVORK5CYII=",
        "base64",
      ),
    });
  await page.getByRole("button", { name: "Add to reply", exact: true }).click();
  await add(page, "drawing");
  await expect(
    page.getByRole("button", { name: "Add to reply", exact: true }),
  ).toBeDisabled();
  const area = await page
    .getByLabel("Invitation drawing area", { exact: true })
    .boundingBox();
  await page.mouse.move(area!.x + 30, area!.y + 50);
  await page.mouse.down();
  await page.mouse.move(area!.x + 150, area!.y + 110, { steps: 8 });
  await page.mouse.up();
  await page.getByRole("button", { name: "Add to reply", exact: true }).click();
  await page.getByRole("button", { name: "Edit drawing", exact: true }).click();
  await page.getByRole("button", { name: "Remove extra", exact: true }).click();
  expect((await saved(page)).draft.extras).toHaveLength(1);
  await page.getByRole("button", { name: "Undo remove", exact: true }).click();
  await send(page);
  const extras = (await saved(page)).submitted.extras;
  expect(extras.map((e: { type: string }) => e.type)).toEqual([
    "photo",
    "drawing",
  ]);
  expect(extras[1].marks.length).toBeGreaterThan(0);
});
