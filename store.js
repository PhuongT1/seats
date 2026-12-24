import { DatabaseSync } from "node:sqlite";

export class RequestError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function field(value, label, max) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max)
    throw new RequestError(`Enter a ${label} of 1–${max} characters.`);
  return value.trim();
}

export function openStore(path = ":memory:") {
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS events(
      id INTEGER PRIMARY KEY, title TEXT NOT NULL, starts INTEGER NOT NULL,
      capacity INTEGER NOT NULL CHECK(capacity BETWEEN 1 AND 10000)
    );
    CREATE TABLE IF NOT EXISTS guests(
      id INTEGER PRIMARY KEY AUTOINCREMENT, event INTEGER NOT NULL REFERENCES events(id),
      name TEXT NOT NULL, email TEXT NOT NULL, owner TEXT NOT NULL,
      UNIQUE(event,email)
    );
    CREATE INDEX IF NOT EXISTS queue ON guests(event,id);
  `);

  function create({ title, starts, capacity }) {
    title = field(title, "title", 90);
    if (
      !Number.isSafeInteger(starts) ||
      starts <= Date.now() ||
      starts > 253402300799999
    )
      throw new RequestError("Choose a future date and time.");
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 10000)
      throw new RequestError("Capacity must be between 1 and 10,000.");
    return db
      .prepare("INSERT INTO events(title,starts,capacity) VALUES(?,?,?)")
      .run(title, starts, capacity).lastInsertRowid;
  }

  function event(id) {
    const row = db.prepare("SELECT * FROM events WHERE id=?").get(id);
    if (!row) throw new RequestError("Event not found.", 404);
    return row;
  }

  function details(id, owner) {
    const row = event(id);
    // A single ordered read defines both lists. Deleting a seat advances the queue.
    const guests = db
      .prepare(
        "SELECT id,name,owner=? AS mine FROM guests WHERE event=? ORDER BY id",
      )
      .all(owner, id);
    return {
      ...row,
      guests: guests.map((g, i) => ({
        ...g,
        mine: Boolean(g.mine),
        position: Math.max(0, i + 1 - row.capacity),
      })),
    };
  }

  function change(id, owner, action) {
    db.exec("BEGIN IMMEDIATE");
    try {
      if (event(id).starts <= Date.now())
        throw new RequestError("Registration has closed.", 409);
      const guestId = action();
      const result = { ...details(id, owner), guestId };
      db.exec("COMMIT");
      return result;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  function join(id, owner, { name, email }) {
    name = field(name, "name", 60);
    email = field(email, "valid email address", 254).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw new RequestError("Enter a valid email address.");
    return change(id, owner, () => {
      const result = db
        .prepare(
          "INSERT INTO guests(event,name,email,owner) VALUES(?,?,?,?) ON CONFLICT(event,email) DO NOTHING",
        )
        .run(id, name, email, owner);
      if (!result.changes)
        throw new RequestError(
          "This email is already registered for this event.",
          409,
        );
      return result.lastInsertRowid;
    });
  }

  function cancel(id, owner, guestId) {
    return change(id, owner, () => {
      const result = db
        .prepare("DELETE FROM guests WHERE event=? AND id=? AND owner=?")
        .run(id, guestId, owner);
      if (!result.changes)
        throw new RequestError(
          "Registration unavailable in this browser.",
          404,
        );
    });
  }

  function list() {
    return db.prepare("SELECT * FROM events ORDER BY starts,id").all();
  }

  function seed() {
    if (list().length) return;
    const id = create({
      title: "Sunrise Hiking Club",
      starts: Date.now() + 14 * 86400000,
      capacity: 6,
    });
    for (const [i, name] of [
      "Maya Chen",
      "Leo Park",
      "Alex Tran",
      "Nina Patel",
    ].entries())
      join(id, "demo", { name, email: `guest${i}@example.org` });
  }
  return { create, list, details, join, cancel, seed, close: () => db.close() };
}
