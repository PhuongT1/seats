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

it("uses API fields for sort presets and keeps archive order independent", () => {
  expect(directoryOptions(DEFAULT_FILTER).queryKey[1]).toEqual({
    period: "Upcoming",
    sortBy: "id",
    order: "desc",
  });
  expect(
    directoryOptions({ ...DEFAULT_FILTER, sort: SORT.SOONEST }).queryKey[1],
  ).toEqual({ period: "Upcoming", sortBy: "startsAt", order: "asc" });
  expect(
    directoryOptions({ ...DEFAULT_FILTER, period: PERIOD.PAST }).queryKey[1],
  ).toEqual({ period: "Past", sortBy: "startsAt", order: "desc" });
});

import { patchParams } from "@/lib/url-state";
import { directoryView, rosterView } from "@/features/events/view-params";
it("ignores duplicate history writes and separates search keys from infinite depth", () => {
  const params = new URLSearchParams("q=Clay&page=2&days=7");
  expect(patchParams(params, { q: "Clay", page: 2 })).toBeNull();
  expect(patchParams(params, { page: null })?.toString()).toBe("q=Clay&days=7");
  const view = directoryView(params);
  expect(view.depth).toBe(2);
  expect(directoryOptions(view.filter).queryKey[1]).toMatchObject({
    q: "Clay",
    days: "7",
  });
  expect(
    rosterView(new URLSearchParams("tab=waitlist&page=2&otherPage=3")).pages,
  ).toEqual({ waitlist: 2, attendees: 3, personal: 1 });
});
