import { test, expect } from "@playwright/test";
import { capture, hold } from "../../support/browser";
test("search, date filters, cold results and a single Back per distinct search", async ({
  page,
}) => {
  await page.goto("/");
  const search = page.getByRole("searchbox");
  await search.fill(" Clay ");
  const release = await hold(page, "**/api/events?*q=Clay*");
  await search.press("Enter");
  try {
    await expect(page.getByLabel("Loading events")).toBeVisible();
    await expect(page.locator("main h2")).toHaveCount(4);
    await expect(page.locator(".event-grid")).toHaveAttribute(
      "aria-busy",
      "true",
    );
  } finally {
    release();
  }
  await expect(page.locator("main h2")).toHaveText(["Clay & Coffee"]);
  const length = await page.evaluate(() => history.length);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  expect(await page.evaluate(() => history.length)).toBe(length);
  await page.getByLabel("Date range").selectOption("30");
  await page.reload();
  await expect(search).toHaveValue("Clay");
  await expect(page.getByLabel("Date range")).toHaveValue("30");
  await capture(page, "filtered");
  await page.goBack();
  await expect(page.getByLabel("Date range")).toHaveValue("");
  await page.goBack();
  await expect(search).toHaveValue("");
  await expect(page.locator("main h2")).toHaveCount(4);
  await page.goForward();
  await expect(search).toHaveValue("Clay");
  await page.goBack();
  await expect(search).toHaveValue("");
  await search.fill("none-matches-this-title");
  await search.press("Enter");
  await expect(page.getByText("No matching events")).toBeVisible();
  await page.getByText("Clear filters").click();
  await expect(page.locator("main h2")).toHaveCount(4);
});
test("the second batch survives detail, browser Back, reload and All events", async ({
  page,
}) => {
  await page.goto("/?sort=Soonest");
  const cards = page.locator("main h2");
  await page.getByRole("button", { name: "Load more" }).click();
  await expect(cards).toHaveCount(8);
  await expect(page).toHaveURL(/page=2/);
  await cards.nth(4).click();
  await expect(page.getByText("All events")).toBeVisible();
  await page.goBack();
  await expect(cards).toHaveCount(8);
  await expect(cards.nth(4)).toBeInViewport();
  await page.reload();
  await expect(cards).toHaveCount(8);
  await cards.nth(4).click();
  await page.getByText("All events").click();
  await expect(cards).toHaveCount(8);
  await expect(page.getByLabel("Sort events")).toHaveValue("Soonest");
});
test("roster reload restores the selected tab and independent page numbers", async ({
  page,
}) => {
  await page.goto("/events/1");
  await page.getByRole("button", { name: "Next attendees" }).click();
  await expect(page).toHaveURL(/page=2/);
  await page.reload();
  await expect(page.getByText("5–8 of 9")).toBeVisible();
  await page.getByRole("tab", { name: /Waitlist/ }).click();
  await expect(page).toHaveURL(/tab=waitlist/);
  await page.reload();
  await expect(page.getByText("No one is waiting.")).toBeVisible();
  await page.getByRole("tab", { name: /Attendees/ }).click();
  await expect(page.getByText("5–8 of 9")).toBeVisible();
});

test("a pending third batch cannot overwrite detail navigation", async ({
  page,
}) => {
  await page.goto("/?page=2&sort=Soonest");
  const release = await hold(page, "**/api/events?*page=3&limit=4");
  const cards = page.locator("main h2");
  await expect(cards).toHaveCount(8);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  try {
    await expect(
      page.getByLabel("Loading events", { exact: true }),
    ).toBeVisible();
    await cards.nth(6).click();
  } finally {
    release();
  }
  await expect(page.getByText("All events")).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/page=2/);
  await expect(cards).toHaveCount(8);
});

test("clear removes only the search and reload restores the directory", async ({
  page,
}) => {
  await page.goto("/?page=1&sort=Newest&q=%20Clay%20");
  await expect(page).toHaveURL(/\/?\?q=Clay$/);
  const input = page.getByRole("searchbox");
  await expect(input).toHaveValue("Clay");
  await page.getByRole("button", { name: "Clear search" }).click();
  await expect(page).toHaveURL("/");
  await page.reload();
  await expect(input).toHaveValue("");
  await expect(page.locator("main h2")).toHaveCount(4);
  await page.getByRole("button", { name: "Create event" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Cancel" })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/events/1?page=2");
  await expect(page).toHaveTitle("Sunrise Hiking Club · Seats");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    "content",
    "Sunrise Hiking Club",
  );
});
