const fs = require("node:fs"),
  path = require("node:path");

const items = require("./data.js");
const { store } = require("../../feedback/tasks.cjs");

const {atlasFor} = items;
const known = new Map(items.map((i) => [i.id, i]));
const lookup = (b) =>
  known.has(b.diagnostics?.finding) && b.diagnostics.atlas === atlasFor(known.get(b.diagnostics.finding))
    ? b.diagnostics.finding
    : null;
function transition(b, status, note, author = "Codex") {
  const at = new Date().toISOString();
  if (b.status !== status)
    (b.statusHistory ??= []).push({
      at,
      author,
      from: b.status,
      to: status,
      note,
    });
  b.status = status;
  b.updatedAt = at;
  (b.agentWork ??= []).push({
    at,
    author,
    kind: status === "ready-for-test" ? "test" : "change",
    note,
  });
}
function create(data, i) {
  const source = atlasFor(i);
  const at = new Date().toISOString(),
    author = i.ui ? "UI reviewer" : "Map reviewer",
    name = i.id + ".png";
  const bugId = "BUG-" + String(data.next++).padStart(5, "0");
  const b = {
    bugId,
    kind: "bug",
    folder: "local/" + bugId,
    summary: i.id + " · " + i.place + " — " + i.tag,
    details:
      i.description +
      " " +
      source +
      (i.ui ? " at "+i.viewport+". Check the same screen and viewport before and after." : " at (" +
      i.x +
      ", " +
      i.y +
      "). Check in current source and compare the same camera before and after."),
    tags: [i.ui ? "ui" : "environment", i.tag.toLowerCase(), i.id],
    enteredBy: author,
    createdAt: at,
    updatedAt: at,
    status: "assigned-to-codex",
    diagnostics: i.ui ? {atlas:source, finding:i.id, screen:i.screen, viewport:i.viewport, capture:i.capture} : { atlas: source, finding: i.id, x: i.x, y: i.y },
    fixTips: "",
    attachments: [name],
    evidence: [
      {
        name,
        dataUrl:
          "data:image/png;base64," +
          fs
            .readFileSync(path.join(__dirname, "images", name))
            .toString("base64"),
      },
    ],
    statusHistory: [{ at, author, to: "assigned-to-codex" }],
    agentWork: [],
  };
  data.bugs.unshift(b);
  return b;
}
function queue(db = store()) {
  function list() {
    const out = {};
    for (const b of db.read().bugs) {
      const id = lookup(b);
      if (id)
        out[id] = {
          bugId: b.bugId,
          status: b.status,
          phase: b.diagnostics.phase,
          note: b.agentWork?.at(-1)?.note?.slice(0, 600),
        };
    }
    return out;
  }
  function change(ids, action) {
    if (
      !Array.isArray(ids) ||
      !ids.length ||
      ids.some((id) => !known.has(id)) ||
      !["approve", "withdraw", "verify", "retry"].includes(action)
    )
      throw Error("Invalid action");
    db.change((data) => {
      for (const id of new Set(ids)) {
        let b = data.bugs.find((b) => lookup(b) === id);
        if (!b && action === "approve") {
          create(data, known.get(id));
          continue;
        }
        if (!b) continue;
        const d = b.diagnostics;
        if (action === "withdraw" && b.status === "assigned-to-codex") {
          d.phase = "withdrawn";
          transition(
            b,
            "open",
            "Approval withdrawn before work began.",
            "Map reviewer",
          );
        } else if (
          (action === "approve" && d.phase === "withdrawn") ||
          (action === "retry" &&
            d.phase === "blocked" &&
            b.status === "in-progress")
        ) {
          delete d.phase;
          transition(
            b,
            "assigned-to-codex",
            "Approved for repair.",
            "Map reviewer",
          );
        } else if (action === "verify" && b.status === "ready-for-test")
          transition(
            b,
            "verified",
            "Verified on the review page.",
            "Map reviewer",
          );
      }
    });
  }
  return { list, change };
}
module.exports = { queue, lookup };
