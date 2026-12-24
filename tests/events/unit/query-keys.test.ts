import { FIRST_PAGES } from "@/constants/pagination";
import { expect, it } from "vitest";
import { directoryOptions, eventKeys } from "@/features/events/event.queries";
import { DEFAULT_FILTER, PERIOD, SORT } from "@/constants/events";
it("shares the archive cache across upcoming sort choices without conflating upcoming lists", () => {
  const soon = { ...DEFAULT_FILTER, sort: SORT.SOONEST };
  expect(directoryOptions(soon).queryKey).not.toEqual(
    directoryOptions(DEFAULT_FILTER).queryKey,
  );
  expect(directoryOptions({ ...soon, period: PERIOD.PAST }).queryKey).toEqual(
    directoryOptions({ ...DEFAULT_FILTER, period: PERIOD.PAST }).queryKey,
  );
});
it("isolates each roster page and each event", () => {
  const key = eventKeys.roster(1, FIRST_PAGES);
  expect(key).not.toEqual(eventKeys.roster(2, FIRST_PAGES));
  for (const part of Object.keys(FIRST_PAGES))
    expect(key).not.toEqual(eventKeys.roster(1, { ...FIRST_PAGES, [part]: 2 }));
});
