const $ = (s) => document.querySelector(s);
const events = $("#events"),
  form = $("#join"),
  create = $("#create"),
  cancel = $("#cancel");
let current,
  waiting = false,
  selected,
  busy = false;
async function api(path = "", method = "GET", data) {
  const response = await fetch("/api/events" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error);
  return result;
}
function node(tag, text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}
function roster() {
  const confirmed = current.guests.filter((g) => !g.position);
  const queue = current.guests.filter((g) => g.position);
  for (const [id, label, active] of [
    ["confirmed", "Attendees · " + confirmed.length, !waiting],
    ["waiting", "Waitlist · " + queue.length, waiting],
  ]) {
    $("#" + id).textContent = label;
    $("#" + id).setAttribute("aria-pressed", active);
  }
  const list = $("ol");
  list.replaceChildren();
  for (const g of waiting ? queue : confirmed) {
    const li = node("li", "");
    li.append(
      node(
        "span",
        waiting
          ? "#" + g.position
          : g.name
              .split(/\s+/)
              .slice(0, 2)
              .map((p) => Array.from(p)[0])
              .join("")
              .toUpperCase(),
      ),
      node("b", g.name),
    );
    if (g.mine) li.append(node("small", "You"));
    list.append(li);
  }
  if (!list.children.length)
    list.append(
      node("li", waiting ? "No one is waiting." : "No attendees yet."),
    );
}
function render(event) {
  current = event;
  const { title, starts, capacity, guests } = event;
  const left = Math.max(0, capacity - guests.length),
    closed = Date.now() >= starts;
  document.title = title + " · Seats";
  $("main").hidden = false;
  $("h1").textContent = title;
  $("time").textContent = new Date(starts).toLocaleString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
  $("progress").max = capacity;
  $("progress").value = capacity - left;
  $("#left").textContent = left === 1 ? "1 seat left" : left + " seats left";
  $("#count").textContent = capacity - left + " of " + capacity + " filled";
  $("#status").textContent = closed
    ? "Closed"
    : left
      ? "Registration open"
      : "Waitlist open";
  $("#signup").textContent = closed
    ? "Registration closed"
    : left
      ? "Reserve a seat"
      : "Join the waitlist";
  $("#hint").textContent = closed
    ? "This event has started."
    : left
      ? "Enter your details to confirm your spot."
      : "All seats are filled. You’ll move up automatically when a seat opens.";
  form.hidden = closed;
  $("#join button").textContent = left
    ? "Reserve my seat  →"
    : "Join waitlist  →";
  $("#mine").replaceChildren();
  for (const g of guests.filter((g) => g.mine)) {
    const item = node("div", "");
    item.append(
      node("b", g.name),
      node("small", g.position ? "Waitlist #" + g.position : "Confirmed"),
    );
    if (!closed) {
      const btn = node("button", "Cancel registration");
      btn.className = "link";
      btn.onclick = () => {
        selected = g.id;
        $("#cancel p").textContent =
          g.name +
          " will lose this spot. Signing up again puts them at the back of the line.";
        cancel.showModal();
      };
      item.append(btn);
    }
    $("#mine").append(item);
  }
  roster();
}
async function mutate(button, task, notice = $("#message")) {
  if (busy) return;
  busy = true;
  button.disabled = true;
  notice.textContent = "";
  try {
    await task();
  } catch (e) {
    notice.textContent = e.message;
  } finally {
    busy = false;
    button.disabled = false;
  }
}
$("#new").onclick = () => create.showModal();
for (const btn of document.querySelectorAll(".close"))
  btn.onclick = () => btn.closest("dialog").close();
events.onchange = () => location.assign("/events/" + events.value);
$("#confirmed").onclick = () => {
  waiting = false;
  roster();
};
$("#waiting").onclick = () => {
  waiting = true;
  roster();
};
$("#copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(location.href);
    $("#copy").textContent = "Copied ✓";
  } catch {
    $("#message").textContent = location.href;
  }
  setTimeout(() => ($("#copy").textContent = "Copy link ↗"), 1800);
};
$("#add").onsubmit = (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  mutate(
    $("#add button"),
    async () => {
      const result = await api("", "POST", {
        ...data,
        capacity: Number(data.capacity),
        starts: new Date(data.starts).getTime(),
      });
      location.assign("/events/" + result.id);
    },
    $("#create p"),
  );
};
form.onsubmit = (e) => {
  e.preventDefault();
  mutate($("#join button"), async () => {
    const result = await api(
      "/" + current.id + "/guests",
      "POST",
      Object.fromEntries(new FormData(form)),
    );
    const guest = result.guests.find((g) => g.id === result.guestId);
    waiting = !!guest.position;
    render(result);
    form.reset();
    $("#message").textContent = waiting
      ? "You’re #" + guest.position + " on the waitlist."
      : "Your seat is confirmed!";
  });
};
$("#remove").onclick = () => {
  cancel.close();
  mutate($("#remove"), async () => {
    const before = current.guests;
    const next = await api("/" + current.id + "/guests/" + selected, "DELETE", {});
    const promoted = next.guests.find(
      (g) => !g.position && before.some((old) => old.id === g.id && old.position),
    );
    if (promoted) waiting = false;
    render(next);
    $("#message").textContent = promoted
      ? "Registration canceled. " + promoted.name + " now has a seat."
      : "Registration canceled.";
  });
};
async function init() {
  const all = await api();
  for (const e of all) events.add(new Option(e.title, e.id));
  const id = location.pathname.split("/")[2] || all[0]?.id;
  if (!id) return create.showModal();
  history.replaceState(null, "", "/events/" + id);
  events.value = id;
  render(await api("/" + id));
}
init().catch((e) => ($("#error").textContent = e.message));

// Refresh other browsers' changes without overwriting in-flight actions.
async function refresh() {
  if (!current || busy || document.hidden || cancel.open) return;
  const previous = current;
  try {
    const next = await api("/" + previous.id);
    if (previous !== current || busy || cancel.open) return;
    if (JSON.stringify(next.guests) !== JSON.stringify(current.guests)) {
      $("#message").textContent = next.guests.some(
        (g) =>
          g.mine &&
          !g.position &&
          current.guests.some((old) => old.id === g.id && old.position),
      )
        ? "You moved off the waitlist. Your seat is confirmed!"
        : "";
      render(next);
    } else if (!form.hidden && next.starts <= Date.now()) render(next);
    $("#error").textContent = "";
  } catch {
    $("#error").textContent = "Could not refresh. Retrying shortly.";
  }
}
setInterval(refresh, 10000);
