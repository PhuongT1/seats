import { test, expect } from "@playwright/test";
import {
  capture,
  checkModal,
  hold,
  pending,
  oneSeat,
  fill,
} from "../../support/browser";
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
    await expect(
      page.getByText(name === "May" ? "Seat reserved" : "Joined the waitlist", {
        exact: true,
      }),
    ).toBeVisible();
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
  await expect(page.getByText("Cancellation successful")).toBeVisible();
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
  await page.route("**/api/events/" + id + "?*", (route) => route.abort());
  await page.getByRole("button", { name: "Reserve my seat" }).click();
  await expect(page.getByText("Your seat is confirmed!")).toBeVisible();
  await expect(page.locator("aside").getByRole("alert")).toContainText(
    "Couldn’t refresh",
  );
  await expect(
    page.getByRole("button", { name: "Reserve my seat" }),
  ).toHaveCount(0);
  await capture(page, "offline");
  await page.unroute("**/api/events/" + id + "?*");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("Confirmed", { exact: true })).toBeVisible();
  await expect(page.locator("aside").getByRole("alert")).toHaveCount(0);
  expect(writes).toBe(1);
});
test("Morning Run Club keeps its roster and pager stable", async ({ page }) => {
  await page.goto("/events/6", { waitUntil: "networkidle" });
  const panel = page.getByRole("region", { name: "Event roster" });
  const next = panel.getByRole("button", { name: "Next attendees" });
  const height = () =>
    panel.evaluate((el) => el.getBoundingClientRect().height);
  const top = () =>
    next.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  await expect(panel.getByRole("listitem")).toHaveCount(4);
  const before = await height(),
    y = await top();
  await next.click();
  await expect(panel.getByRole("listitem")).toHaveCount(4);
  expect(Math.abs((await height()) - before)).toBeLessThan(1);
  expect(Math.abs((await top()) - y)).toBeLessThan(1);
  await capture(page, "stable");
  await panel.getByRole("tab", { name: /Waitlist/ }).click();
  await expect(panel.getByText("No one is waiting.")).toBeVisible();
  expect(Math.abs((await height()) - before)).toBeLessThan(1);
});

test("registration closes while the form is open", async ({ page }) => {
  await oneSeat(page);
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
test("roster paging", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Sort events").selectOption("Soonest");
  await page.getByRole("link", { name: /Type in Motion/ }).click();
  await page.getByRole("button", { name: "Next attendees" }).click();
  await expect(page.getByText("5–8 of 14")).toBeVisible();
  await expect(page.locator("ol li")).toHaveCount(4);
  await capture(page, "roster-page");
});
test("invalid signup focuses the first field", async ({ page }) => {
  await oneSeat(page);
  await page.getByLabel("Full name").fill("   ");
  await page.getByLabel("Email address").fill("bad@");
  await page.getByRole("button", { name: "Reserve my seat" }).click();
  await expect(page.getByText("Enter your name")).toBeVisible();
  await expect(page.getByText("Enter a valid email address.")).toBeVisible();
  await expect(page.getByLabel("Full name")).toBeFocused();
  await capture(page, "form-errors");
});
test("single, empty and multi-page rosters keep accessible navigation", async ({
  page,
}) => {
  await page.goto("/events/5");
  const roster = page.getByRole("region", { name: "Event roster" });
  await expect(roster.getByText("1–4 of 12")).toBeVisible();
  await roster.getByRole("button", { name: "attendees page 3 of 3" }).click();
  await expect(roster.getByText("9–12 of 12")).toBeVisible();
  await expect(
    roster.getByRole("button", { name: "Next attendees" }),
  ).toBeDisabled();
  await roster.getByRole("tab", { name: /Waitlist/ }).click();
  await expect(roster.getByText("0 results")).toBeVisible();
  await expect(
    roster.getByRole("button", { name: "Previous waitlist" }),
  ).toBeDisabled();
  await page.goto("/events/6");
  await roster.getByRole("button", { name: "attendees page 2 of 4" }).click();
  await expect(roster.getByText("5–8 of 16")).toBeVisible();
  await roster.getByRole("button", { name: "Previous attendees" }).click();
  await expect(roster.getByText("1–4 of 16")).toBeVisible();
});
test("personal and waitlist paging, keeping a spot and canceling a waiting guest", async ({
  page,
}) => {
  const id = await oneSeat(page);
  for (let i = 0; i < 14; i++) {
    const response = await page.request.post(
      "/api/events/" + id + "/registrations",
      { data: { name: "Tester " + i, email: "guest" + i + "@example.org" } },
    );
    expect(response.status()).toBe(201);
  }
  await page.reload();
  const mine = page.getByRole("navigation", { name: "your registrations" });
  await mine.getByRole("button", { name: "Next your registrations" }).click();
  await expect(mine.getByText("5–8 of 14")).toBeVisible();
  await mine
    .getByRole("button", { name: "Previous your registrations" })
    .click();
  await expect(mine.getByText("1–4 of 14")).toBeVisible();
  await page.getByRole("tab", { name: /Waitlist/ }).click();
  await page.getByRole("button", { name: "Next waitlist" }).click();
  await expect(page.getByText("5–8 of 13")).toBeVisible();
  await page.getByRole("button", { name: "Previous waitlist" }).click();
  await expect(page.getByText("1–4 of 13")).toBeVisible();
  const cancel = page
    .getByRole("button", { name: "Cancel registration" })
    .nth(1);
  await cancel.click();
  await page.getByRole("button", { name: "Go back" }).click();
  await cancel.click();
  await page.getByRole("button", { name: "Yes, cancel" }).click();
  await expect(page.getByRole("tab", { name: /Waitlist.*12/ })).toBeVisible();
});
test("only the selected tab is requested and fresh pages are reused", async ({
  page,
}) => {
  const reads: string[] = [];
  page.on("request", (req) => {
    const url = new URL(req.url());
    if (url.pathname === "/api/events/6") reads.push(url.search);
  });
  await page.goto("/events/6", { waitUntil: "networkidle" });
  await page.getByRole("button", { name: "Next attendees" }).click();
  await expect(page.getByText("5–8 of 16")).toBeVisible();
  expect(reads).toEqual(["?tab=attendees&page=2&limit=4"]);
  await page.getByRole("tab", { name: /Waitlist/ }).click();
  await expect(page.getByText("No one is waiting.")).toBeVisible();
  await page.getByRole("tab", { name: /Attendees/ }).click();
  await expect(page.getByText("5–8 of 16")).toBeVisible();
  await page.getByRole("button", { name: "Previous attendees" }).click();
  await expect(page.getByText("1–4 of 16")).toBeVisible();
  expect(reads).toEqual([
    "?tab=attendees&page=2&limit=4",
    "?tab=waitlist&page=1&limit=4",
  ]);
});

test("a cold waitlist shows placeholders, cached rosters stay visible", async ({
  page,
}) => {
  await page.goto("/events/2", { waitUntil: "networkidle" });
  const roster = page.getByRole("region", { name: "Event roster" });
  const skeleton = roster.getByRole("status", { name: "Loading roster" });
  const release = await hold(page, "**/api/events/2?tab=waitlist*");
  const top = () => roster.evaluate((el) => el.getBoundingClientRect().height);
  const before = await top();
  await roster.getByRole("tab", { name: /Waitlist/ }).click();
  try {
    await expect(skeleton).toBeVisible();
    await expect(roster.getByText("No one is waiting.")).toHaveCount(0);
    await expect(roster.getByRole("listitem")).toHaveCount(0);
    await capture(page, "loading-roster");
  } finally {
    release();
  }
  await expect(roster.getByRole("listitem")).toHaveCount(2);
  await expect(skeleton).toHaveCount(0);
  expect(Math.abs((await top()) - before)).toBeLessThan(1);
  await roster.getByRole("tab", { name: /Attendees/ }).click();
  await expect(roster.getByRole("listitem")).toHaveCount(4);
  await expect(skeleton).toHaveCount(0);
});

test("roster failure is recoverable without showing a false empty list", async ({
  page,
}) => {
  await page.goto("/events/2", { waitUntil: "networkidle" });
  const roster = page.getByRole("region", { name: "Event roster" });
  await page.route("**/api/events/2?tab=waitlist*", (route) => route.abort(), {
    times: 1,
  });
  await roster.getByRole("tab", { name: /Waitlist/ }).click();
  await expect(roster.getByText("Roster unavailable.")).toBeVisible();
  await expect(roster.getByText("No one is waiting.")).toHaveCount(0);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(roster.getByRole("listitem")).toHaveCount(2);
  await expect(roster.getByText("Roster unavailable.")).toHaveCount(0);
});

test("Enter validates, Clear form only discards input, Enter submits a valid booking once", async ({
  page,
}) => {
  await oneSeat(page);
  let writes = 0;
  page.on("request", (req) => {
    if (req.method() === "POST" && req.url().endsWith("/registrations"))
      writes++;
  });
  const clear = page.getByRole("button", { name: "Clear form" });
  await expect(clear).toBeDisabled();
  const email = page.getByLabel("Email address");
  await email.fill("invalid");
  await email.press("Enter");
  await expect(page.getByText("Enter your name")).toBeVisible();
  await clear.click();
  await expect(email).toHaveValue("");
  await expect(clear).toBeDisabled();
  await expect(page.locator("aside [role=alert]")).toHaveCount(0);
  expect(writes).toBe(0);
  await fill(page, "River");
  await email.press("Enter");
  await expect(
    page.getByRole("button", { name: "Cancel registration" }),
  ).toBeVisible();
  await expect(clear).toBeDisabled();
  expect(writes).toBe(1);
  await capture(page, "booking-actions");
});

test("cold page and guest search hide stale names, preserve FIFO tabs and restore on reload", async ({
  page,
}) => {
  await page.goto("/events/1", { waitUntil: "networkidle" });
  const roster = page.getByRole("region", { name: "Event roster" });
  const skeleton = roster.getByRole("status", { name: "Loading roster" });
  const search = roster.getByRole("searchbox");
  const names = roster.getByRole("listitem");
  const release = await hold(page, "**/api/events/1?tab=attendees&page=2*");
  await roster.getByRole("button", { name: "Next attendees" }).click();
  try {
    await expect(skeleton).toBeVisible();
    await expect(names).toHaveCount(0);
    const selected = roster.getByRole("button", {
      name: "attendees page 2 of 3",
    });
    await expect(selected).toHaveAttribute("aria-current", "page");
    await expect(selected).toBeDisabled();
    await capture(page, "cold-attendees");
  } finally {
    release();
  }
  await expect(names).toHaveCount(4);
  await expect(roster.getByText("Mia Park")).toBeVisible();
  await roster.getByRole("button", { name: "Previous attendees" }).click();
  await expect(skeleton).toHaveCount(0);
  await search.fill(" mia ");
  const ready = await hold(page, "**/api/events/1?*q=mia*");
  await search.press("Enter");
  try {
    await expect(skeleton).toBeVisible();
    await expect(names).toHaveCount(0);
  } finally {
    ready();
  }
  await expect(names).toHaveCount(1);
  await expect(names.first()).toContainText("Mia Park");
  await expect(page).toHaveURL(/\?q=mia$/);
  await page.reload();
  await expect(search).toHaveValue("mia");
  await expect(names).toHaveCount(1);
  await expect(roster.getByText("1 match", { exact: true })).toBeVisible();
  await capture(page, "guest-filter");
  await roster.getByRole("tab", { name: /Waitlist/ }).click();
  await expect(
    roster.getByText("No matching names in this tab."),
  ).toBeVisible();
  await roster.getByRole("button", { name: "Clear search" }).click();
  await expect(roster.getByText("No one is waiting.")).toBeVisible();
  await expect(page).not.toHaveURL(/q=/);
});
