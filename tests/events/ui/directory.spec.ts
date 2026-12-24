import { test, expect } from "@playwright/test";
import {
  capture,
  checkModal,
  hold,
  pending,
  oneSeat,
  fill,
} from "../../support/browser";
test("directory and archived event", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Sort events").selectOption("Soonest");
  await expect(page.getByText("Sunrise Hiking Club")).toBeVisible();
  await capture(page, "directory");
  await page.getByRole("button", { name: "Past" }).click();
  await expect(page.getByText("Sunset Sketch Club")).toBeVisible();
  await expect(page.getByText("Closed", { exact: true })).toBeVisible();
  await capture(page, "past");
  await page.getByText("Sunset Sketch Club").click();
  await expect(
    page.getByRole("heading", { name: "Registration closed" }),
  ).toBeVisible();
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await expect(page.locator("ol li")).toHaveCount(6);
});
test("opaque create dialog, invalid date, pending and successful create", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Create event" }).click();
  const dialog = page.getByRole("dialog");
  await checkModal(dialog);
  const submit = dialog.getByRole("button", { name: "Create event" });
  await expect(submit).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect(submit).toHaveCSS("background-color", "rgb(28, 25, 23)");
  await expect(dialog.getByLabel("Event title")).toHaveCSS(
    "background-color",
    "rgb(255, 255, 255)",
  );
  await capture(page, "create");
  await dialog.getByLabel("Event title").fill("Coffee Meetup");
  await dialog.getByLabel(/Date and time/).fill("2001-01-01T10:00");
  await dialog.getByLabel("Seat capacity").fill("1");
  await dialog.getByRole("button", { name: "Vinyl" }).click();
  await submit.click();
  await expect(dialog.getByRole("alert")).toContainText("future");
  await expect(dialog.getByLabel("Event title")).toHaveValue("Coffee Meetup");
  await capture(page, "create-error");
  await dialog.getByLabel(/Date and time/).fill("2099-12-12T10:00");
  const resume = await hold(page, "**/api/events");
  await submit.click();
  try {
    await pending(page, "Creating…");
    await expect(dialog.getByLabel("Event title")).toBeDisabled();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeVisible();
    await capture(page, "creating");
  } finally {
    resume();
  }
  await expect(
    page.getByRole("heading", { name: "Coffee Meetup" }),
  ).toBeVisible();
  await capture(page, "details");
});

test("missing event has a way back, dialogs support Escape, and links can be copied", async ({
  page,
  context,
}) => {
  await page.goto("/events/2147483647");
  await expect(
    page.getByRole("heading", { name: "Event not found" }),
  ).toBeVisible();
  await capture(page, "missing");
  await page.getByRole("link", { name: "Browse events" }).click();
  await page.getByRole("button", { name: "Create event" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await oneSeat(page);
  await page.getByRole("button", { name: "Copy link" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    page.url(),
  );
  await page.route("**/registrations", (route) =>
    route.fulfill({
      status: 409,
      json: {
        success: false,
        code: "REGISTRATION_CLOSED",
        message: "Registration has closed.",
      },
    }),
  );
  await fill(page, "Morgan");
  await page.getByRole("button", { name: "Reserve my seat" }).click();
  await expect(
    page.getByRole("heading", { name: "Registration closed" }),
  ).toBeVisible();
  await expect(page.getByRole("textbox")).toHaveCount(0);
  await capture(page, "closed");
});

test("newest first, bounded loading, roster pages and inline form errors", async ({
  page,
}) => {
  const id = await oneSeat(page);
  await page.goto("/");
  await expect(page.locator("main h2").first()).toHaveText("Open studio");
  await expect(page.locator("main h2")).toHaveCount(6);
  const load = page.getByRole("button", { name: "Load more" });
  const release = await hold(page, "**/api/events?*cursor=*");
  await load.click();
  try {
    await pending(page, "Loading events…");
  } finally {
    release();
  }
  await expect(page.locator("main h2").nth(6)).toBeVisible();
  await page.getByLabel("Sort events").selectOption("Soonest");
  await expect(page.locator("main h2").first()).toHaveText(
    "Sunrise Hiking Club",
  );
  await page.getByRole("link", { name: /Type in Motion/ }).click();
  await page.getByRole("button", { name: "Next attendees" }).click();
  await expect(page.locator("ol li")).toHaveCount(2);
  await capture(page, "roster-page");
  await page.goto("/events/" + id);
  await page.getByLabel("Full name").fill("   ");
  await page.getByLabel("Email address").fill("bad@");
  await page.getByRole("button", { name: "Reserve my seat" }).click();
  await expect(page.getByText("Enter your name")).toBeVisible();
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  await expect(page.getByLabel("Full name")).toBeFocused();
  await capture(page, "form-errors");
});

test("small phones keep navigation and the inspector inside the viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 680 });
  for (const [name, path] of [
    ["directory", "/"],
    ["inspector", "/database"],
    ["details", "/events/3"],
  ]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await capture(page, "small-" + name);
  }
});

test("server hydration avoids duplicate API reads and an empty archive is recoverable", async ({
  page,
}) => {
  const reads: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "GET" && request.url().includes("/api/events"))
      reads.push(request.url());
  });
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.locator("main h2").first()).toBeVisible();
  await page.goto("/events/3", { waitUntil: "networkidle" });
  await expect(
    page.getByRole("heading", { name: "Clay & Coffee" }),
  ).toBeVisible();
  expect(reads).toEqual([]);
  await page.getByRole("link", { name: "All events" }).click();
  await page.route(
    "**/api/events?period=Past*",
    (route) =>
      route.fulfill({
        json: {
          success: true,
          code: "EVENTS_LISTED",
          data: { items: [], nextCursor: null },
        },
      }),
    { times: 1 },
  );
  await page.getByRole("button", { name: "Past" }).click();
  await expect(page.getByText("No past events")).toBeVisible();
  await page.getByRole("button", { name: "Upcoming" }).click();
  await expect(page.getByLabel("Sort events")).toHaveValue("Newest");
});
