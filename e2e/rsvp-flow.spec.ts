import { test, expect, type Page } from "@playwright/test";

async function open(page: Page) {
  await page.goto('/demo/open');
  await page.getByRole('button', { name: 'Open invitation from Maya', exact: true }).click();
  await expect(page.locator('.paper-opening')).toHaveAttribute('data-phase', 'contents');
}
async function guests(page: Page) {
  await open(page);
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Next view', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Who’s going' })).toBeVisible();
}
async function reply(page: Page) {
  await guests(page);
  await page.getByRole('button', { name: 'RSVP', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your RSVP' })).toBeVisible();
}

for (const answer of ['Yes', 'No']) {
  test(`${answer} draws a circle and automatically opens the personal response`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await reply(page);
    await page.getByRole('button', { name: answer, exact: true }).click();
    await expect(page.locator('[data-drawing="true"]')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Make your RSVP extra special' })).toBeVisible();
    await expect(page.locator('.rsvp-envelope-answer .rsvp-answer[aria-pressed="true"]')).toHaveText(answer);
    await page.getByRole('button', { name: 'Next view', exact: true }).click();
    await page.getByRole('button', { name: 'Send RSVP', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'RSVP sent' })).toBeVisible();
    await page.getByRole('button', { name: 'View invitation', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Who’s going' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Change RSVP', exact: true })).toBeVisible();
    await expect(page.locator('.po-rsvp-status')).toHaveText(`Your RSVP: ${answer === 'Yes' ? 'Going' : 'Can’t make it'}`);
  });
}

test('held mouse drags and side clicks advance once; cancelled drags keep the page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await page.mouse.move(300, 650); await page.mouse.down();
  await page.mouse.move(90, 650, { steps: 8 }); await page.mouse.up();
  await expect(page.locator('.paper-opening')).toHaveAttribute('data-gallery', 'false');
  await expect(page.locator('.po-active')).toHaveAttribute('data-item', '0');
  await page.mouse.move(290, 300); await page.mouse.down();
  await page.mouse.move(110, 305, { steps: 8 }); await page.mouse.up();
  await expect(page.locator('.po-active')).toHaveAttribute('data-item', '1');
  await page.mouse.move(280, 310); await page.mouse.down();
  await page.mouse.move(120, 310, { steps: 6 });
  await page.locator('.po-canvas').dispatchEvent('pointercancel');
  await page.mouse.up();
  await expect(page.locator('.po-active')).toHaveAttribute('data-item', '1');
  await page.getByRole('button', { name: 'Previous view', exact: true }).click();
  await expect(page.locator('.po-active')).toHaveAttribute('data-item', '0');
  await expect(page.locator('.po-page-arrow')).toHaveCount(0);
});

test('note, answer changes, decide later and reduced motion preserve the reply', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await reply(page);
  await page.getByRole('button', { name: 'Decide later', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Who’s going' })).toBeVisible();
  await page.getByRole('button', { name: 'RSVP', exact: true }).click();
  await page.getByRole('button', { name: 'Yes', exact: true }).click();
  await page.getByRole('button', { name: 'Add to your reply', exact: true }).click();
  await page.getByRole('button', { name: 'Add a note', exact: true }).click();
  await page.getByRole('textbox', { name: 'P.S. to your host', exact: true }).fill('Bringing dessert!');
  await page.getByRole('button', { name: 'Add to reply', exact: true }).click();
  await page.getByRole('button', { name: 'Review reply', exact: true }).click();
  await page.getByRole('button', { name: 'Change RSVP answer', exact: true }).click();
  await page.getByRole('button', { name: 'No', exact: true }).click();
  await expect(page.locator('.rsvp-collage')).toContainText('Bringing dessert!');
  await page.getByRole('button', { name: 'Review reply', exact: true }).click();
  await page.getByRole('button', { name: 'Send RSVP', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'RSVP sent' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const saved = await page.evaluate(() => Object.entries(localStorage).find(([key]) => key.startsWith('ps-rsvp-v1-'))?.[1]);
  expect(JSON.parse(saved!).submitted).toMatchObject({ answer: 'Can’t make it', extras: [{ text: 'Bringing dessert!' }] });
});
