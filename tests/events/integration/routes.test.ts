import { afterAll, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { GET as list, POST as create } from "@/app/api/events/route";
import { GET as detail } from "@/app/api/events/[id]/route";
import { POST as join } from "@/app/api/events/[id]/registrations/route";
import { DELETE as cancel } from "@/app/api/events/[id]/registrations/[registrationId]/route";
const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (key: string) => ({ value: jar.get(key) }),
    set: (key: string, value: string) => jar.set(key, value),
  }),
}));
afterAll(() => db.$disconnect());
const post = (data: unknown) =>
  new Request("http://localhost/api/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
const input = {
  title: "Contract test",
  capacity: 1,
  startsAt: new Date(Date.now() + 86400000).toISOString(),
};

it("returns structured validation errors and handles unknown event IDs", async () => {
  const invalid = await create(post({ ...input, capacity: 0 }));
  expect(invalid.status).toBe(400);
  expect(await invalid.json()).toMatchObject({
    success: false,
    code: "INVALID_INPUT",
    fields: { capacity: expect.any(String) },
  });
  const missing = await detail(post({}), {
    params: Promise.resolve({ id: "2147483647" }),
  });
  expect(missing.status).toBe(404);
  expect(await missing.json()).toMatchObject({ code: "EVENT_NOT_FOUND" });
});

it("creates, lists, registers, scopes cancellation and promotes across sessions", async () => {
  const response = await create(post(input));
  expect(response.status).toBe(201);
  const created = await response.json();
  expect(created).toMatchObject({
    success: true,
    code: "EVENT_CREATED",
    data: { id: expect.any(Number) },
  });
  const id = String(created.data.id);
  const route = { params: Promise.resolve({ id }) };
  const listing = await list(new Request("http://localhost/api/events"));
  expect(await listing.json()).toMatchObject({
    code: "EVENTS_LISTED",
    data: {
      items: expect.arrayContaining([
        expect.objectContaining({ ...input, total: 0 }),
      ]),
    },
  });
  const signup = (name: string) =>
    join(post({ name, email: name + "@example.org" }), route);
  const first = await signup("May");
  expect(first.status).toBe(201);
  const receipt = await first.json();
  expect(receipt).toMatchObject({
    code: "REGISTRATION_CREATED",
    data: { position: 0 },
  });
  const key = jar.get("seats")!;
  jar.clear();
  const second = await signup("June");
  const waiting = await second.json();
  expect(waiting.data.position).toBe(1);
  const duplicate = await signup("June");
  expect(duplicate.status).toBe(409);
  expect(await duplicate.json()).toMatchObject({ code: "EMAIL_REGISTERED" });
  const remove = () =>
    cancel(new Request("http://localhost", { method: "DELETE" }), {
      params: Promise.resolve({
        id,
        registrationId: String(receipt.data.registrationId),
      }),
    });
  expect((await remove()).status).toBe(404);
  jar.set("seats", key);
  const removed = await remove();
  expect(await removed.json()).toEqual({
    success: true,
    code: "REGISTRATION_CANCELED",
    data: { promoted: { id: waiting.data.registrationId, name: "June" } },
  });
  const read = await detail(new Request("http://localhost"), route);
  expect(read.headers.get("cache-control")).toContain("no-store");
  const payload = await read.json();
  expect(payload.code).toBe("EVENT_FOUND");
  expect(payload.data.guests).toEqual([
    { name: "June", id: waiting.data.registrationId, position: 0, mine: false },
  ]);
});

it("paginates by creation ID, keeps equal start times stable, and rejects ambiguous queries", async () => {
  const get = (q: string) =>
    list(new Request("http://localhost/api/events?" + q));
  const ids: number[] = [];
  for (let i = 0; i < 8; i++)
    ids.push(
      (
        await (
          await create(
            post({
              ...input,
              title: "Page " + i,
              startsAt: "2099-12-12T10:00:00.000Z",
            }),
          )
        ).json()
      ).data.id,
    );
  const { data } = await (await get("")).json();
  expect(data.items.map((e: { id: number }) => e.id)).toEqual(
    ids.slice(-4).reverse(),
  );
  const next = await (
    await get("page=" + data.pagination.nextPage + "&limit=4")
  ).json();
  expect(next.data.items.map((e: { id: number }) => e.id)).toEqual(
    ids.slice(0, 4).reverse(),
  );
  expect(data.pagination).toEqual({ page: 1, limit: 4, nextPage: 2 });
  expect(data).not.toHaveProperty("page");
  const small = await (await get("page=2&limit=3")).json();
  expect(small.data.items.map((e: { id: number }) => e.id)).toEqual(
    ids.slice(2, 5).reverse(),
  );
  const beyond = await (await get("page=1000000&limit=50")).json();
  expect(beyond.data).toMatchObject({
    items: [],
    pagination: { nextPage: null },
  });
  const sorted = await (
    await get("sortBy=startsAt&order=asc&page=1&limit=50")
  ).json();
  expect(
    sorted.data.items
      .filter((e: { id: number }) => ids.includes(e.id))
      .map((e: { id: number }) => e.id),
  ).toEqual(ids);
  for (const [field, direction] of [
    ["id", "asc"],
    ["startsAt", "desc"],
  ]) {
    const response = await get(
      "sortBy=" + field + "&order=" + direction + "&limit=50",
    );
    expect(response.status).toBe(200);
    const rows = (await response.json()).data.items as { id: number }[];
    expect(rows.map((row) => row.id).filter((id) => ids.includes(id))).toEqual(
      direction === "asc" ? ids : [...ids].reverse(),
    );
  }
  for (const q of [
    "page=0",
    "page=2&page=3",
    "page=1000001",
    "limit=0",
    "limit=51",
    "limit=1.5",
    "limit=2&limit=3",
    "cursor=1",
    "period=Private",
    "sortBy=ownerHash",
    "order=ascending",
    "sortBy=id&sortBy=startsAt",
    "order=asc&order=desc",
    "sort=Soonest",
  ])
    expect((await get(q)).status).toBe(400);
});

it("moves events into Past at the cutoff and orders by latest start", async () => {
  const ids: number[] = [];
  for (const minutes of [4, 1, 2]) {
    const row = await db.event.create({
      data: { ...input, startsAt: new Date(Date.now() - minutes * 60000) },
    });
    ids.push(row.id);
  }
  const response = await list(
    new Request("http://localhost/api/events?period=Past"),
  );
  const { data } = await response.json();
  expect(data.items.slice(0, 3).map((row: { id: number }) => row.id)).toEqual([
    ids[1],
    ids[2],
    ids[0],
  ]);
  const upcoming = await list(
    new Request("http://localhost/api/events?period=Upcoming"),
  );
  expect(
    (await upcoming.json()).data.items.every(
      (row: { id: number }) => !ids.includes(row.id),
    ),
  ).toBe(true);
});
it("pages both public sections independently without restarting queue positions", async () => {
  const {
    data: { id },
  } = await (await create(post({ ...input, capacity: 2 }))).json();
  const route = { params: Promise.resolve({ id: String(id) }) };
  for (const name of ["Ann", "Ben", "Cy", "Dee"]) {
    expect(
      (await join(post({ name, email: name + "@example.org" }), route)).status,
    ).toBe(201);
  }
  const read = async (query: string) =>
    detail(
      new Request("http://localhost/api/events/" + id + "?" + query),
      route,
    );
  for (const [tab, page, name, position, count] of [
    ["attendees", 2, "Ben", 0, 2],
    ["waitlist", 2, "Dee", 2, 2],
    ["personal", 3, "Cy", 1, 4],
  ] as const) {
    const { data } = await (
      await read("tab=" + tab + "&page=" + page + "&limit=1")
    ).json();
    expect(data).toMatchObject({
      tab,
      pagination: {
        page,
        total: count,
        limit: 1,
        totalPages: count,
        nextPage: page < count ? page + 1 : null,
      },
      total: 4,
      guests: [{ name, position }],
    });
    expect(data).not.toHaveProperty("personal");
  }
  for (const q of [
    "limit=51",
    "tab=all",
    "tab=attendees&tab=personal",
    "waitlist=2",
    "personalLimit=1",
  ])
    expect((await read(q)).status).toBe(400);
});

it("filters titles literally and applies the rolling date window before pagination", async () => {
  const find = async (q: string) =>
    list(new Request("http://localhost/api/events?" + q));
  await create(post({ ...input, title: "Ceramics 100%_A" }));
  await create(
    post({
      ...input,
      title: "Ceramics 100xxA",
      startsAt: new Date(Date.now() + 15 * 86400000).toISOString(),
    }),
  );
  for (const [query, count] of [
    ["q=CERAMICS&days=7", 1],
    ["q=ceramics&days=30", 2],
    ["q=100%25_", 1],
  ] as const) {
    const result = await (await find(query)).json();
    expect(result.data.items).toHaveLength(count);
  }
  for (const bad of [
    "days=0",
    "days=8",
    "q=%20",
    "q=test&q=test",
    "q=" + "x".repeat(91),
  ])
    expect((await find(bad)).status).toBe(400);
});
