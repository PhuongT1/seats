import { createServer } from "node:http";
import { randomBytes, createHash } from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { openStore, RequestError } from "./store.js";

async function readBody(req) {
  if (
    req.headers["content-type"] !== "application/json" ||
    req.headers["sec-fetch-site"] === "cross-site"
  )
    throw new RequestError("Expected a same-site JSON request.", 415);
  let body = "";
  req.setEncoding("utf8");
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 4096) throw new RequestError("Request too large.", 413);
  }
  try {
    const value = JSON.parse(body);
    if (value && typeof value === "object" && !Array.isArray(value))
      return value;
  } catch {}
  throw new RequestError("Invalid JSON object.");
}

export function app(store) {
  const files = new Map(
    ["index.html", "app.js", "style.css", "trail.svg"].map((file, i) => [
      "/" + file,
      [
        ["text/html", "text/javascript", "text/css", "image/svg+xml"][i],
        readFileSync(new URL("./public/" + file, import.meta.url)),
      ],
    ]),
  );
  return createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
    const path = req.url.split("?")[0];
    const file = files.get(
      path === "/" || /^\/events\/\d+$/.test(path) ? "/index.html" : path,
    );
    if (file && req.method === "GET") {
      res.setHeader("Content-Type", file[0] + "; charset=utf-8");
      return res.end(file[1]);
    }
    res.setHeader("Content-Type", "application/json");
    try {
      let key = req.headers.cookie?.match(
        /(?:^|; *)seats=([a-f0-9]{64})(?:;|$)/,
      )?.[1];
      if (!key) {
        key = randomBytes(32).toString("hex");
        res.setHeader(
          "Set-Cookie",
          `seats=${key}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000`,
        );
      }
      const owner = createHash("sha256").update(key).digest("hex");
      const match = path.match(
        /^\/api\/events\/(\d+)(?:\/guests(?:\/(\d+))?)?$/,
      );
      const id = Number(match?.[1]);
      const route = req.method + " " + path;
      let result;
      if (route === "GET /api/events") result = store.list();
      else if (route === "POST /api/events")
        result = { id: store.create(await readBody(req)) };
      else if (route === `GET /api/events/${id}` && match)
        result = store.details(id, owner);
      else if (route === `POST /api/events/${id}/guests` && match)
        result = store.join(id, owner, await readBody(req));
      else if (req.method === "DELETE" && match?.[2]) {
        await readBody(req);
        result = store.cancel(id, owner, Number(match[2]));
      } else throw new RequestError("Page not found.", 404);
      res.statusCode = req.method === "POST" ? 201 : 200;
      res.end(JSON.stringify(result));
    } catch (error) {
      const known = error instanceof RequestError;
      res.statusCode = known ? error.status : 500;
      res.end(
        JSON.stringify({
          error: known
            ? error.message
            : "Could not complete request. Please retry.",
        }),
      );
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  mkdirSync("data", { recursive: true });
  const store = openStore("data/seats.sqlite");
  store.seed();
  const port = Number(process.env.PORT || 3000);
  app(store).listen(port, "127.0.0.1", () =>
    console.log("Seats is ready at http://127.0.0.1:" + port),
  );
}
