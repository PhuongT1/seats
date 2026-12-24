// Run only against a disposable local instance: this creates one event.
import assert from "node:assert/strict";
const root = new URL(
  "/api/events",
  "http://127.0.0.1:" + (process.env.PORT || 3000),
);
async function call(
  path,
  status,
  { data, cookie, method = data ? "POST" : "GET" } = {},
) {
  const response = await fetch(root.href + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(data),
  });
  assert.equal(response.status, status, method + " " + path);
  const payload = await response.json();
  assert.equal(payload.success, response.ok);
  assert.ok(payload.code);
  return {
    json: payload.data,
    cookie: response.headers.get("set-cookie")?.split(";")[0],
  };
}
const firstPage = await call("", 200);
assert.equal(firstPage.json.items.length, 4);
assert.ok(firstPage.json.pagination.nextPage);
const secondPage = await call(
  "?page=" +
    firstPage.json.pagination.nextPage +
    "&limit=" +
    firstPage.json.pagination.limit,
  200,
);
assert.ok(secondPage.json.items.length > 0);
const firstIds = new Set(firstPage.json.items.map((item) => item.id));
assert.ok(secondPage.json.items.every((item) => !firstIds.has(item.id)));
const events = await call("?sortBy=startsAt&order=asc", 200);
assert.ok(events.json.items.some((e) => e.title === "Sunrise Hiking Club"));
const {
  json: { id },
} = await call("", 201, {
  data: {
    title: "Queue smoke test",
    capacity: 1,
    startsAt: new Date(Date.now() + 86400000).toISOString(),
  },
});
const path = "/" + id + "/registrations";
const first = { name: "Taylor", email: "taylor@example.org" };
const a = await call(path, 201, { data: first });
assert.ok(a.cookie);
await call(path, 409, { data: first });
const b = await call(path, 201, {
  data: { name: "Kim", email: "kim@example.org" },
});
assert.equal(b.json.position, 1);
const cancel = path + "/" + a.json.registrationId;
await call(cancel, 404, { method: "DELETE", cookie: b.cookie });
const canceled = await call(cancel, 200, {
  method: "DELETE",
  cookie: a.cookie,
});
assert.deepEqual(canceled.json.promoted, {
  id: b.json.registrationId,
  name: "Kim",
});
await call(cancel, 404, { method: "DELETE", cookie: a.cookie });
const result = await call("/" + id, 200, { cookie: b.cookie });
assert.deepEqual(result.json.guests, [
  { id: b.json.registrationId, name: "Kim", position: 0, mine: true },
]);
console.log(
  "HTTP smoke passed: seed, create, duplicate, privacy, ownership and FIFO promotion.",
);
