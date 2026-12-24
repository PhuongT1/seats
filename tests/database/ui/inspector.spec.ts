import { test, expect } from "@playwright/test";
import { capture, hold, pending } from "../../support/browser";
test("local database selection", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Database" }).click();
  const menu = page.getByRole("navigation", { name: "Main" });
  await expect(menu.getByRole("link", { name: "Database" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  const more = page.getByRole("button", { name: "Load more" });
  await expect(page.locator("tbody tr")).toHaveCount(6);
  const release = await hold(page, "**/api/database/rows?*");
  await more.click();
  try {
    await pending(page, "Loading rows…");
  } finally {
    release();
  }
  await expect(page.getByText("Waitlist #2")).toBeVisible();
  await page.getByRole("combobox").selectOption("1");
  const resume = await hold(page, "**/database?event=1*");
  await page.getByRole("button", { name: "View rows" }).click();
  try {
    await pending(page, "Loading…");
  } finally {
    resume();
  }
  await expect(page.getByText("Event.id = 1", { exact: true })).toBeVisible();
  await page.route("**/api/database/rows?*", (route) => route.abort(), {
    times: 1,
  });
  await more.click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Couldn’t load rows" }),
  ).toBeVisible();
  await expect(page.locator("tbody tr")).toHaveCount(6);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(9);
  await expect(page.locator("tbody")).not.toContainText("@");
  await capture(page, "database");
  await menu.getByRole("link", { name: "Events", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: /Explore events/ }),
  ).toBeVisible();
});
