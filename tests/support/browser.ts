import { test, expect, type Page, type Locator } from "@playwright/test";

export async function capture(page: Page, name: string) {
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
export async function checkModal(dialog: Locator) {
  await expect(dialog).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(dialog).toHaveCSS("opacity", "1");
  expect(
    await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
  ).toBeTruthy();
}
export async function hold(page: Page, path: string) {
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
export async function pending(page: Page, label: string) {
  const button = page.getByRole("button", { name: label, exact: true });
  await expect(button).toBeDisabled();
  await expect(button).toHaveAttribute("aria-busy", "true");
  await expect(button.locator("svg")).toBeVisible();
}

export async function oneSeat(page: Page) {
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
export async function fill(page: Page, name: string) {
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Email address").fill(name + "@example.org");
}
