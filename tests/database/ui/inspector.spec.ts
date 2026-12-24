import { test, expect } from "@playwright/test";
import { capture, hold, pending } from "../../support/browser";
test("local database selection", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Database" }).click();
  await expect(page.getByText("Waitlist #2")).toBeVisible();
  await page.getByRole("combobox").selectOption("1");
  const resume = await hold(page, "**/database?event=1*");
  await page.getByRole("button", { name: "View rows" }).click();
  try {
    await pending(page, "Loading…");
  } finally {
    resume();
  }
  await expect(page.locator("tbody tr")).toHaveCount(9);
  await expect(page.locator("tbody")).not.toContainText("@");
  await capture(page, "database");
});
