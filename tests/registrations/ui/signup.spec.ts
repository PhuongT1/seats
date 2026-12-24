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
