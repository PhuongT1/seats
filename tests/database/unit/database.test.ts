import { expect, it } from "vitest";
import { pageWindow } from "@/lib/page-window";
import { positive } from "@/features/database/inspector-params";

it("rejects invalid event and page parameters", () => {
  for (const value of [
    undefined,
    "-1",
    "0",
    "1.2",
    "Infinity",
    "2e1",
    "9007199254740992",
  ])
    expect(positive(value)).toBeUndefined();
  expect(positive("21")).toBe(21);
});
it("keeps the inspector on a valid page even after the last row disappears", () => {
  expect(pageWindow(0, 2)).toMatchObject({ current: 1, pages: 1, skip: 0 });
  expect(pageWindow(5, 3)).toMatchObject({ current: 2, pages: 2, skip: 4 });
  expect(pageWindow(4, 2)).toMatchObject({ current: 1, skip: 0 });
});
