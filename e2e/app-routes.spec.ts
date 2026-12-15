import { test, expect } from "@playwright/test";
test("home exposes only the current P.S. flows and obsolete apps are removed", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("navigation", { name: "Core flows" }).getByRole("link"),
  ).toHaveCount(2);
  await expect(
    page.getByRole("link", { name: "send an invitation" }),
  ).toHaveAttribute("href", "/demo/send");
  await expect(
    page.getByRole("link", { name: "open an invitation" }),
  ).toHaveAttribute("href", "/demo/open");
  for (const route of [
    "/host",
    "/login",
    "/i/old-token",
    "/prototype",
    "/effects",
    "/envelope",
    "/api/events",
  ]) {
    const response = await request.get(route);
    expect(response.status(), route).toBe(404);
  }
});
