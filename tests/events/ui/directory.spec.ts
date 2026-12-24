import { test, expect } from "@playwright/test";
import {
  capture,
  checkModal,
  hold,
  pending,
  oneSeat,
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
  await expect(page.locator("ol li")).toHaveCount(4);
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
  await dialog.getByLabel("Event title").press("Enter");
  try {
    await pending(page, "Creating…");
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeDisabled();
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
  await expect(page.getByText("Event created", { exact: true })).toBeVisible();
  await page.locator("[data-sonner-toast] [data-close-button]").first().click();
  await expect(page.getByText("Event created", { exact: true })).toHaveCount(0);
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
});

test("newest first, bounded loading and chronological sorting", async ({
  page,
}) => {
  await oneSeat(page);
  await page.goto("/");
  await expect(page.locator("main h2").first()).toHaveText("Open studio");
  await expect(page.locator("main h2")).toHaveCount(4);
  await expect(page.getByRole("button", { name: "Load more" })).toBeVisible();
  const release = await hold(page, "**/api/events?*page=2&limit=4");
  await page.getByRole("button", { name: "Load more" }).click();
  try {
    await pending(page, "Loading events…");
  } finally {
    release();
  }
  await expect(page.locator("main h2").nth(4)).toBeVisible();
  await page.getByLabel("Sort events").selectOption("Soonest");
  await expect(page.locator("main h2").first()).toHaveText(
    "Sunrise Hiking Club",
  );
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
    await expect(
      page.getByRole("button", { name: "Create event" }),
    ).toHaveCount(path === "/" ? 1 : 0);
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
          data: {
            items: [],
            pagination: { page: 1, limit: 4, nextPage: null },
          },
        },
      }),
    { times: 1 },
  );
  await page.getByRole("button", { name: "Past" }).click();
  await expect(page.getByText("No past events")).toBeVisible();
  await page.getByRole("button", { name: "Upcoming" }).click();
  await expect(page.getByLabel("Sort events")).toHaveValue("Newest");
});
test("keyboard load more recovers after a rejected request", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "IntersectionObserver", { value: undefined });
  });
  await page.goto("/");
  const more = page.getByRole("button", { name: "Load more" });
  await page.route("**/api/events?*page=2&limit=4", (r) => r.abort(), {
    times: 1,
  });
  await more.focus();
  await more.press("Enter");
  await expect(page.locator("main h2")).toHaveCount(4);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.locator("main h2").nth(4)).toBeVisible();
});
test("logo, cover choices, close and query devtools", async ({ page }) => {
  await page.goto("/events/3");
  await page.getByRole("link", { name: "Seats", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: /Explore events/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Create event" }).click();
  const modal = page.getByRole("dialog");
  for (const name of [
    "Vinyl",
    "Pottery",
    "Typography",
    "Astronomy",
    "Running",
    "Sunrise",
  ]) {
    const choice = modal.getByRole("button", { name });
    await choice.click();
    await expect(choice).toHaveAttribute("aria-pressed", "true");
  }
  await modal.getByRole("button", { name: "Close" }).click();
  await expect(
    page
      .getByRole("contentinfo")
      .getByRole("button", { name: /Open Tanstack query devtools/i }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: /Open Tanstack query devtools/i })
    .click();
  await expect(
    page.getByText("Queries", { exact: true }).first(),
  ).toBeVisible();
  await page
    .getByRole("button", { name: /Close tanstack query devtools/i })
    .first()
    .click();
});

test("first load is explicit, then scrolling appends a single page", async ({
  page,
}) => {
  await page.setViewportSize({
    width: page.viewportSize()!.width,
    height: 600,
  });
  for (let i = 0; i < 3; i++) {
    const response = await page.request.post("/api/events", {
      data: {
        title: "Workshop " + i,
        capacity: 5,
        startsAt: "2099-04-10T10:00:00.000Z",
      },
    });
    expect(response.status()).toBe(201);
  }
  const reads: string[] = [];
  page.on("request", (req) => {
    const url = new URL(req.url());
    if (url.pathname === "/api/events")
      reads.push(url.searchParams.get("page") ?? "");
  });
  await page.goto("/", { waitUntil: "networkidle" });
  const more = page.getByRole("button", { name: "Load more" });
  await more.scrollIntoViewIfNeeded();
  await expect(page.locator("main h2")).toHaveCount(4);
  await more.click();
  await expect(page.locator("main h2")).toHaveCount(8);
  await expect(more).toBeEnabled();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(page.locator("main h2").nth(8)).toBeVisible();
  expect(reads).toEqual(["2", "3"]);
});

test("sort labels stay in the UI and cached cards return without another read", async ({
  page,
}) => {
  const searches: string[] = [];
  page.on("request", (req) => {
    const url = new URL(req.url());
    if (url.pathname === "/api/events") searches.push(url.search);
  });
  await page.goto("/", { waitUntil: "networkidle" });
  const first = page.locator("main h2").first();
  const newest = await first.innerText();
  const sort = page.getByLabel("Sort events");
  await sort.selectOption("Soonest");
  await expect(first).toHaveText("Sunrise Hiking Club");
  await sort.selectOption("Newest");
  await expect(first).toHaveText(newest);
  await page.getByRole("button", { name: "Past" }).click();
  await expect(first).toHaveText("Sunset Sketch Club");
  await page.getByRole("button", { name: "Upcoming" }).click();
  await expect(first).toHaveText(newest);
  expect(searches).toEqual([
    "?period=Upcoming&sortBy=startsAt&order=asc&page=1&limit=4",
    "?period=Past&sortBy=startsAt&order=desc&page=1&limit=4",
  ]);
});
