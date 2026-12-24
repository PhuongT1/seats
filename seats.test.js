import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { openStore } from "./store.js";
import { app } from "./server.js";

const meetup = () => ({
  title: "Lunch",
  starts: Date.now() + 86400000,
  capacity: 1,
});
const guest = (name) => ({ name, email: name + "@example.org" });

function setup(t) {
  const store = openStore();
  t.after(() => store.close());
  const id = store.create(meetup());
  const join = (name) => store.join(id, name, guest(name)).guestId;
  const queue = () =>
    store.details(id, "viewer").guests.map((g) => [g.name, g.position]);
  return { store, id, join, queue };
}

test("a waitlist departure closes the gap, then the oldest remaining guest gets the seat", (t) => {
  const { store, id, join, queue } = setup(t);
  const first = join("A");
  join("B");
  const middle = join("C");
  join("D");
  store.cancel(id, "C", middle);
  assert.deepEqual(queue(), [
    ["A", 0],
    ["B", 1],
    ["D", 2],
  ]);
  store.cancel(id, "A", first);
  assert.deepEqual(queue(), [
    ["B", 0],
    ["D", 1],
  ]);
  join("A");
  assert.deepEqual(queue(), [
    ["B", 0],
    ["D", 1],
    ["A", 2],
  ]);
});

test("duplicate emails are scoped to an event, including waitlisted guests", (t) => {
  const { store, id, join, queue } = setup(t);
  join("A");
  join("B");
  assert.throws(
    () => store.join(id, "other", { name: "X", email: " B@EXAMPLE.ORG " }),
    { status: 409 },
  );
  const other = store.create(meetup());
  assert.equal(store.join(other, "B", guest("B")).guests[0].position, 0);
  assert.deepEqual(queue(), [
    ["A", 0],
    ["B", 1],
  ]);
});

test("a failed cancellation cannot affect another event or another browser", (t) => {
  const { store, id, join, queue } = setup(t);
  const first = join("A");
  const other = store.create(meetup());
  assert.throws(() => store.cancel(other, "A", first), { status: 404 });
  assert.throws(() => store.cancel(id, "B", first), { status: 404 });
  assert.deepEqual(queue(), [["A", 0]]);
  store.cancel(id, "A", first);
  assert.deepEqual(queue(), []);
});

test("invalid inputs and closed events cannot admit guests", (t) => {
  const { store, id } = setup(t);
  for (const invalid of [
    { capacity: 0 },
    { capacity: 1.5 },
    { starts: 1 },
    { title: " " },
  ])
    assert.throws(() => store.create({ ...meetup(), ...invalid }), {
      status: 400,
    });
  assert.throws(() => store.join(id, "A", { name: "A", email: "no" }), {
    status: 400,
  });
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() + 172800000 });
  assert.throws(() => store.join(id, "A", guest("A")), { status: 409 });
});

test("two HTTP requests racing for the last seat produce one winner and a private, cancellable queue", async (t) => {
  const { store, id } = setup(t);
  const server = app(store).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const url = "http://127.0.0.1:" + server.address().port + "/api/events/" + id;
  const headers = { "Content-Type": "application/json" };
  const results = await Promise.all(
    ["Ann", "Bo"].map(async (name) => {
      const response = await fetch(url + "/guests", {
        method: "POST",
        headers,
        body: JSON.stringify(guest(name)),
      });
      assert.equal(response.status, 201);
      const result = await response.json();
      return {
        id: result.guestId,
        cookie: response.headers.get("set-cookie").split(";")[0],
      };
    }),
  );
  const read = async () => (await fetch(url)).json();
  const { guests } = await read();
  assert.deepEqual(
    guests.map((g) => g.position),
    [0, 1],
  );
  for (const g of guests) {
    assert.equal(g.mine, false);
    assert.deepEqual(Object.keys(g).sort(), ["id", "mine", "name", "position"]);
  }
  const remove = (cookie) =>
    fetch(url + "/guests/" + guests[0].id, {
      method: "DELETE",
      headers: { ...headers, cookie },
      body: "{}",
    });
  assert.equal(
    (await remove(results.find((r) => r.id !== guests[0].id).cookie)).status,
    404,
  );
  assert.equal(
    (await remove(results.find((r) => r.id === guests[0].id).cookie)).status,
    200,
  );
  assert.deepEqual((await read()).guests, [{ ...guests[1], position: 0 }]);
});
