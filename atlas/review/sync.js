function badge(i) {
  const b = tasks[i.id];
  if (pending[i.id] || (!b && votes[i.id] === "fix"))
    return '<div class="state">Awaiting sync</div>';
  if (!b || b.phase === "withdrawn") return "";
  const status =
    b.phase === "blocked" && b.status === "in-progress" ? "blocked" : b.status;
  const label = {
    "assigned-to-codex": "Queued",
    "in-progress": "In progress",
    "ready-for-test": "Ready for testing",
    verified: "Verified",
    closed: "Closed",
    blocked: "Needs attention",
    open: "Open",
  }[status];
  const el = document.createElement("div");
  el.className = "state " + status;
  el.textContent =
    label + " · " + b.bugId + (b.steps ? " · " + b.steps + " steps" : "");
  if (b.note) {
    const p = document.createElement("p");
    p.textContent = b.note;
    el.append(p);
  }
  return el.outerHTML;
}
let syncing = false,
  imported = false;
const offline = location.search === "?offline=test";
async function sync() {
  if (syncing || offline) return;
  syncing = true;
  try {
    if (!window.reviewKey) throw Error();
    const request = async (payload) => {
      const r = await fetch("http://127.0.0.1:47822/review", {
        method: payload ? "POST" : "GET",
        headers: { "X-Review-Key": window.reviewKey },
        body: payload ? JSON.stringify(payload) : undefined,
        signal: AbortSignal.timeout(6000),
      });
      if (!r.ok) throw Error();
      return r.json();
    };
    let response = await request();
    const before = JSON.stringify([tasks, votes, pending]);
    if (!imported) {
      for (const i of items)
        if (votes[i.id] === "fix" && !response.tasks[i.id] && !pending[i.id])
          pending[i.id] = "approve";
      imported = true;
    }
    for (const action of ["withdraw", "approve", "retry", "verify"]) {
      const ids = items.map((i) => i.id).filter((id) => pending[id] === action);
      if (ids.length) {
        response = await request({ ids, action });
        for (const id of ids) if (pending[id] === action) delete pending[id];
      }
    }
    tasks = response.tasks;
    for (const [id, b] of Object.entries(tasks)) {
      if (pending[id]) continue;
      if (b.phase !== "withdrawn") votes[id] = "fix";
      else if (votes[id] === "fix") votes[id] = "open";
      if (
        last?.[0].id === id &&
        b.phase !== "withdrawn" &&
        b.status !== "assigned-to-codex"
      )
        last = null;
    }
    const all = Object.values(tasks).filter((b) => b.phase !== "withdrawn");
    const count = (s) => all.filter((b) => b.status === s).length;
    $("live").textContent =
      "● Live · Codex checks every 5 min" +
      " · " +
      count("assigned-to-codex") +
      " queued · " +
      all.filter((b) => b.status === "in-progress" && b.phase !== "blocked")
        .length +
      " running · " +
      count("ready-for-test") +
      " to test · " +
      count("verified") +
      " verified · " +
      all.filter((b) => b.phase === "blocked").length +
      " blocked";
    $("live").className = "";
    connected = true;
    if (before !== JSON.stringify([tasks, votes, pending])) {
      save();
      if (modal.open && inspecting) {
        const bright = $("detail").firstChild.classList.contains("bright");
        inspect(inspecting);
        if (bright) $("light").click();
      }
    }
  } catch {
    connected = false;
    $("live").textContent =
      "Offline · Status may be stale. Open Start review.cmd and refresh to sync choices.";
    $("live").className = "warn";
  } finally {
    syncing = false;
  }
}
