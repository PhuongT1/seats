import { rosterParams } from "@/features/events/paging";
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
  const params = rosterParams("attendees", 1);
  const key = eventKeys.roster(1, params);
  expect(key).not.toEqual(eventKeys.roster(2, params));
  for (const other of [
    rosterParams("attendees", 2),
    rosterParams("waitlist", 1),
    rosterParams("personal", 1),
    { ...params, limit: 3 },
  ])
    expect(key).not.toEqual(eventKeys.roster(1, other));
});
