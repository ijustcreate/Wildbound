const fs = require("node:fs"),
  path = require("node:path"),
  http = require("node:http"),
  crypto = require("node:crypto");
const { queue } = require("./queue.cjs");
function bridge(q, port, secret) {
  const server = http.createServer(async (req, res) => {
    const send = (n, data = {}) => {
      res.writeHead(n, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      });
      res.end(JSON.stringify(data));
    };
    if (
      req.headers.host !== "127.0.0.1:" + server.address().port ||
      (req.headers.origin !== undefined && req.headers.origin !== "null") ||
      req.url !== "/review"
    )
      return send(403);
    res.setHeader("Access-Control-Allow-Origin", "null");
    res.setHeader("Access-Control-Allow-Headers", "X-Review-Key, Content-Type");
    res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
    if (req.method === "OPTIONS") return send(204);
    if (req.headers["x-review-key"] !== secret) return send(403);
    try {
      if (req.method === "POST") {
        let body = "";
        for await (const chunk of req) {
          body += chunk;
          if (body.length > 2048) return send(413);
        }
        const { ids, action } = JSON.parse(body);
        q.change(ids, action);
      } else if (req.method !== "GET") return send(405);
      send(200, { tasks: q.list() });
    } catch {
      send(409);
    }
  });
  return server.listen(port, "127.0.0.1");
}
module.exports = { bridge };
if (require.main === module) {
  const file = path.join(__dirname, "connection.js");
  const token = fs.existsSync(file)
    ? fs.readFileSync(file, "utf8").match(/[a-f0-9]{64}/)?.[0]
    : null;
  const secret = token || crypto.randomBytes(32).toString("hex");
  // Pick up newly reviewed findings without restarting a running bridge.
  let q = queue();
  const source = require.resolve("./data.js");
  let stamp = fs.statSync(source).mtimeMs;
  function current() {
    const next = fs.statSync(source).mtimeMs;
    if (next !== stamp) {
      delete require.cache[source];
      delete require.cache[require.resolve("./queue.cjs")];
      q = require("./queue.cjs").queue();
      stamp = next;
    }
    return q;
  }
  const server = bridge({
    list: () => current().list(),
    change: (ids, action) => current().change(ids, action)
  }, 47822, secret);
  server.on("error", (e) => {
    if (e.code !== "EADDRINUSE") throw e;
  });
  server.on("listening", () => {
    if (!token)
      fs.writeFileSync(
        file,
        "window.reviewKey=" + JSON.stringify(secret) + ";\n",
      );

    console.log("Wild Lands review listening locally.");
  });
}
