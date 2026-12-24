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
  await expect(page.locator("tbody tr")).toHaveCount(4);
  const release = await hold(page, "**/api/database/rows?*");
  await more.click();
  try {
    await pending(page, "Loading rows…");
  } finally {
    release();
  }
  await expect(page.locator("tbody tr")).toHaveCount(8);
  await more.click();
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
  await expect(page.locator("tbody tr")).toHaveCount(4);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(8);
  await more.click();
  await expect(page.locator("tbody tr")).toHaveCount(9);
  await expect(more).toHaveCount(0);
  await expect(page.locator("tbody")).not.toContainText("@");
  await capture(page, "database");
  await menu.getByRole("link", { name: "Events", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: /Explore events/ }),
  ).toBeVisible();
});
test("browse across event pages and open a selected record", async ({
  page,
}) => {
  for (let i = 0; i < 11; i++) {
    const response = await page.request.post("/api/events", {
      data: {
        title: "Gallery " + i,
        capacity: 4,
        startsAt: "2099-02-01T12:00:00Z",
      },
    });
    expect(response.status()).toBe(201);
  }
  await page.goto("/database");
  await page.getByRole("link", { name: "Next events" }).click();
  await page.getByRole("link", { name: "Previous events" }).click();
  await expect(page.getByRole("link", { name: "Open event" })).toHaveAttribute(
    "href",
    "/events/2",
  );
  await page.getByRole("link", { name: "Open event" }).click();
  await expect(
    page.getByRole("heading", { name: "Vinyl Listening Night" }),
  ).toBeVisible();
  await page.goto("/database");
  await page.getByRole("link", { name: "All events" }).click();
  await expect(
    page.getByRole("heading", { name: /Explore events/ }),
  ).toBeVisible();
});
