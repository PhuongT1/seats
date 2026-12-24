import { test, expect, type Page, type Locator } from "@playwright/test";

async function capture(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page.screenshot({
    path: test.info().outputPath(name + ".png"),
    fullPage: !(await page.getByRole("dialog").isVisible()),
    animations: "disabled",
  });
}
async function checkModal(dialog: Locator) {
  await expect(dialog).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(dialog).toHaveCSS("opacity", "1");
  expect(
    await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBeTruthy();
}
async function hold(page: Page, path: string) {
  let release!: () => void;
  const gate = new Promise<void>((done) => (release = done));
  await page.route(
    path,
    async (route) => {
      await gate;
      await route.continue();
    },
    { times: 1 },
  );
  return release;
}
async function pending(page: Page, label: string) {
  const button = page.getByRole("button", { name: label, exact: true });
  await expect(button).toBeDisabled();
  await expect(button).toHaveAttribute("aria-busy", "true");
  await expect(button.locator("svg")).toBeVisible();
}

test("directory, archived event and local database selection", async ({
  page,
}) => {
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

async function oneSeat(page: Page) {
  const created = await page.request.post("/api/events", {
    data: {
      title: "Open studio",
      capacity: 1,
      startsAt: "2099-04-10T10:00:00.000Z",
    },
  });
  expect(created.status()).toBe(201);
  const {
    data: { id },
  } = await created.json();
  await page.goto("/events/" + id);
  await expect(
    page.getByRole("button", { name: "Reserve my seat" }),
  ).toBeVisible();
  return id;
}
async function fill(page: Page, name: string) {
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Email address").fill(name + "@example.org");
}
test("reserve, duplicate, waitlist, tab navigation, cancel error, retry and promotion", async ({
  page,
}) => {
  await oneSeat(page);
  for (const [name, button, label] of [
    ["May", "Reserve my seat", "Reserving…"],
    ["June", "Join waitlist", "Joining…"],
  ]) {
    await fill(page, name);
    const resume = await hold(page, "**/registrations");
    await page.getByRole("button", { name: button }).click();
    try {
      await pending(page, label);
      await expect(page.getByLabel("Full name")).toBeDisabled();
      await capture(page, "pending-" + name);
    } finally {
      resume();
    }
    if (name === "May") {
      await expect(page.getByText("Your seat is confirmed!")).toBeVisible();
      await fill(page, name);
      await page.getByRole("button", { name: "Join waitlist" }).click();
      await expect(page.locator("aside").getByRole("alert")).toContainText(
        "already registered",
      );
      await capture(page, "duplicate");
    }
  }
  await expect(page.getByText("You’re #1 on the waitlist.")).toBeVisible();
  await page.getByRole("tab", { name: /Attendees/ }).click();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: /Waitlist/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await capture(page, "waiting");
  await page
    .getByRole("button", { name: "Cancel registration" })
    .first()
    .click();
  const dialog = page.getByRole("dialog");
  await checkModal(dialog);
  await page.route("**/registrations/*", (route) => route.abort(), {
    times: 1,
  });
  await dialog.getByRole("button", { name: "Yes, cancel" }).click();
  await expect(dialog.getByRole("alert")).toContainText("Connection lost");
  await capture(page, "cancel-error");
  const resume = await hold(page, "**/registrations/*");
  await dialog.getByRole("button", { name: "Yes, cancel" }).click();
  try {
    await pending(page, "Canceling…");
    await expect(dialog.getByRole("button", { name: "Close" })).toBeDisabled();
    await capture(page, "canceling");
  } finally {
    resume();
  }
  await expect(dialog).not.toBeVisible();
  await expect(
    page.getByText("Registration canceled. June now has a seat."),
  ).toBeVisible();
  await capture(page, "promoted");
  await page.reload();
  await expect(page.getByText("Confirmed", { exact: true })).toBeVisible();
});
test("a failed refresh after a committed signup reports stale data without retrying the POST", async ({
  page,
}) => {
  const id = await oneSeat(page);
  let writes = 0;
  page.on("request", (req) => {
    if (req.method() === "POST" && req.url().endsWith("/registrations"))
      writes++;
  });
  await fill(page, "Taylor");
  await page.route("**/api/events/" + id, (route) => route.abort());
  await page.getByRole("button", { name: "Reserve my seat" }).click();
  await expect(page.getByText("Your seat is confirmed!")).toBeVisible();
  await expect(page.locator("aside").getByRole("alert")).toContainText(
    "Couldn’t refresh",
  );
  await expect(
    page.getByRole("button", { name: "Reserve my seat" }),
  ).toHaveCount(0);
  await capture(page, "offline");
  await page.unroute("**/api/events/" + id);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("Confirmed", { exact: true })).toBeVisible();
  await expect(page.locator("aside").getByRole("alert")).toHaveCount(0);
  expect(writes).toBe(1);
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
