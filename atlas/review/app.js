const $ = (id) => document.getElementById(id);
const modal = document.querySelector("dialog");
const key = "wildlands-review-20261213";
let tasks = {},
  connected = false,
  inspecting = null;
const pendingKey = key + "-outbox";
let pending = {};
const rooms = new Map(items.filter(i=>i.room).map(i=>[i.s,i.room]));
const uiTags=new Set(items.filter(i=>i.ui).map(i=>i.tag));
const screens = new Map(items.filter(i=>i.ui).map(i=>[i.s,i.screen]));
const section = (s) => screens.get(s) || rooms.get(s) || "ABCDE"[Math.floor(s / 5)] + ((s % 5) + 1);
const names = {
  batch: "New batch",
  ui: "UI review",
  indoor: "Indoors",
  props: "Props",
  layout: "Room design",
  open: "Earlier pending",
  fix: "Fix list",
  test: "Ready for test",
  dismiss: "Dismissed",
  done: "Done",
  all: "All",
};
let votes = {},
  tab = "all",
  last,
  storage = true;
try {
  votes = JSON.parse(localStorage.getItem(key) || "{}");
  pending = JSON.parse(localStorage.getItem(pendingKey) || "{}");
} catch {
  storage = false;
}
function statusOf(i) {
  const state=tasks[i.id]?.status;
  if (state==="verified" || state==="closed") return "done";
  if (state==="ready-for-test") return "test";
  return votes[i.id] || "open";
}
const latestRound=Math.max(...items.map(i=>i.batch||1));
// Older cards only have a type. Newer cards can distinguish subtypes,
// so dismissing a closed shop need not hide an inaccessible corridor.
const patternOf=i=>i.pattern || i.tag;
const dismissedPatterns=new Map();
function learnDismissals(){
  dismissedPatterns.clear();
  for(const i of items){
    if(statusOf(i)!=="dismiss")continue;
    const pattern=patternOf(i),round=i.batch||1;
    dismissedPatterns.set(pattern,Math.min(round,dismissedPatterns.get(pattern)??Infinity));
  }
}
const reviewTab = i => i.layout ? "layout" : i.props ? "props" : i.room ? "indoor" : "batch";
const roomsTab = t => t==="indoor" || t==="layout" || (t==="props" && items.filter(i=>i.props&&i.batch===latestRound).every(i=>i.room));
tab=location.hash==="#ui"?"ui":"batch";
const matches = (i, t) => {
  if (t==="all") return true;
  if(i.ui) return statusOf(i)==="open" ? t==="ui" : t===statusOf(i);
  if (statusOf(i)==="open" && i.batch>=6 && dismissedPatterns.get(patternOf(i))<i.batch) return false;
  if (statusOf(i)==="open" && i.batch===latestRound) return t==="batch" || t===reviewTab(i);
  return t === "all" || statusOf(i) === t;
};
const areas = Array.from({ length: 25 }, (_, i) => i);
$("tags").add(new Option("All types", ""));
for (const tag of [...new Set(items.map((i) => i.tag))].sort())
  $("tags").add(new Option(tag, tag));
$("sections").add(new Option("All sections", ""));
for (const s of [...screens.keys(),...rooms.keys(),...areas])
  $("sections").add(
    new Option(section(s) + " · " + items.filter((i) => i.s === s).length, s),
  );
$("kind").onchange = $("tags").onchange = $("sections").onchange = render;
function decide(i, choice) {
  last = [i, statusOf(i)];
  votes[i.id] = statusOf(i) === choice ? "open" : choice;
  enqueue(i);
}
function enqueue(i) {
  if (votes[i.id] === "fix") pending[i.id] = "approve";
  else if (tasks[i.id] || pending[i.id]) pending[i.id] = "withdraw";
  save();
  sync();
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(votes));
    localStorage.setItem(pendingKey, JSON.stringify(pending));
  } catch {
    storage = false;
  }
  render();
}
function actions(i) {
  const b = tasks[i.id];
  if (b && b.phase !== "withdrawn" && b.status !== "assigned-to-codex") {
    if (b.status === "ready-for-test")
      return '<button data-action="verify">Mark verified</button>';
    if (b.phase === "blocked" && b.status === "in-progress")
      return '<button data-action="retry">Retry repair</button>';
    return "";
  }
  return ["fix", "dismiss"]
    .map(
      (t, k) =>
        `<button data-action="${t}" class="${k ? "no" : "yes"} ${matches(i, t) ? "active" : ""}" aria-pressed="${matches(i, t)}">${matches(i, t) ? (k ? "✓ Dismissed" : "Unqueue") : k ? "Dismiss" : "Fix this"}</button>`,
    )
    .join("");
}
function bindActions(el, i) {
  el.querySelectorAll("[data-action]").forEach(
    (b) =>
      (b.onclick = () => {
        const a = b.dataset.action;
        if (a === "verify" || a === "retry") {
          pending[i.id] = a;
          last = null;
          save();
          sync();
        } else decide(i, a);
        if (modal.open) inspect(i);
      }),
  );
}
function info(i) {
  const split=i.layout ? i.description.indexOf(". ")+1 : 0;
  return `<div class="info"><h2>${i.place}</h2><p>${split?i.description.slice(0,split):i.description}</p>
  ${split ? "<p class='suggestion'>"+i.description.slice(split)+"</p>" : ""}
  <div class="meta">${i.id} · ${i.ui ? i.screen+" · "+i.viewport : "X "+i.x+" / Y "+i.y+" · "+(i.layout?"Room design":i.props?"Props":i.room?"Indoors":"Round "+(i.batch||1))}${i.check ? "<em> · " + i.check + "</em>" : ""}</div>${badge(i)}</div>`;
}
function hasRepair(i) {
  return ["ready-for-test", "verified","closed"].includes(tasks[i.id]?.status);
}
// Both captures use the same 720 × 432 world rectangle. Clip the original
// without rescaling either image when the reviewer moves the divider.
function compare(el, i) {
  if(i.zone&&!hasRepair(i)){
    const [x,y,w,h]=i.zone;
    const outline=document.createElement("i");
    outline.className="walk-zone";
    outline.style.cssText=`left:${100*(360+x-i.x)/720}%;top:${100*(216+y-i.y)/432}%;width:${100*w/720}%;height:${100*h/432}%`;
    el.querySelector(".capture").append(outline);
  }
  if(i.ui && !hasRepair(i)){
    const marker=document.createElement("i");
    marker.className="ui-focus";
    marker.style.left=i.focus[0]/720*100+"%";
    marker.style.top=i.focus[1]/432*100+"%";
    el.querySelector(".capture").prepend(marker);
    return;
  }
  if (i.batch === latestRound && !hasRepair(i)) return;
  const frame = el.querySelector(".capture");
  const latest = frame.querySelector("img");
  const original = latest.cloneNode();
  original.alt = "";
  original.className = "original";
  frame.insertBefore(original, latest.nextSibling);
  const controls = document.createElement("div");
  controls.className = "compare";
  controls.innerHTML = '<button type="button">Show original</button><input type="range" min="0" max="100" value="0" aria-label="Original image coverage"><small>Latest</small>';
  const [toggle, slider, label] = controls.children;
  frame.after(controls);
  function reveal() {
    const n = Number(slider.value);
    frame.style.setProperty("--split", n + "%");
    frame.classList.toggle("split", n > 0 && n < 100);
    toggle.textContent = n === 100 ? "Show latest" : "Show original";
    label.textContent = n === 100 ? "Original" : n ? n + "% old" : "Latest";
    slider.setAttribute("aria-valuetext", n + "% original");
  }
  slider.oninput = reveal;
  toggle.onclick = () => {
    slider.value = slider.value === "100" ? "0" : "100";
    reveal();
  };
  latest.onerror = () => {
    latest.onerror = null;
    latest.src = original.src;
    original.remove();
    controls.remove();
    frame.classList.remove("split");
  };
  latest.src = "images/after/" + i.id + ".png";
}
function render() {
  learnDismissals();
  $("map").hidden=tab==="ui";
  $("map").textContent=roomsTab(tab)?"Explore rooms ↗":"Explore map ↗";
  $("map").classList.toggle("inside",roomsTab(tab));
  $("map").title=roomsTab(tab)?"Explore rooms":"Explore sections";
  const uiView=tab==="ui";
  $("kind").hidden=!uiView;
  $("sections").options[0].textContent=uiView?"All screens":"All sections";
  for(const opt of $("sections").options) opt.hidden=uiView && !!opt.value && !screens.has(opt.value);
  for(const opt of $("tags").options) opt.hidden=uiView && !!opt.value && !uiTags.has(opt.value);
  const group = items.filter(
    (i) =>
      (!uiView || !$("kind").value || i.check===$("kind").value) &&
      (!$("tags").value || $("tags").value === i.tag) &&
      (!$("sections").value || String(i.s) === $("sections").value),
  );
  const reviewed = items.filter((i) => statusOf(i) !== "open").length;
  $("viewNote").textContent = ({
    ui:"UI review · The gold pointer marks the detail. Open a card for the full screen. Each idea is a separate decision.",
    indoor:"Local maps · Explore individual rooms, towns and expedition maps.",
    layout:"Room design · Review the current layout and the proposed change. Choose Locate on a photo to see the whole floor.",
    props:"Vector look · Review smooth curves, flat shapes and hard outlines against the surrounding pixel art.",
    batch:"Round "+latestRound+" · All new findings, including props and room design. Each decision applies to one issue.",
    test:"Compare each repair with the original. Mark verified after checking it in the game.",
    done:"Verified and closed repairs from all rounds.",
    dismiss:"Dismissed findings from all rounds. Reopen a card to change your preference. Later batches skip these patterns while All keeps the full history. "+[...dismissedPatterns.keys()].map(s=>s.replaceAll("-"," ")).sort().join(" · "),
    fix:"Approved repairs waiting for work or in progress.",
    open:"Unreviewed findings from previous rounds.",
    all:"All rounds and decisions, including prop reviews."
  })[tab];
  $("progress").innerHTML =
    `<progress value="${reviewed}" max="${items.length}"></progress>${reviewed} / ${items.length} REVIEWED`;
  $("tabs").replaceChildren();
  for (const [t, label] of Object.entries(names)) {
    const b = document.createElement("button");
    b.dataset.view = t;
    b.setAttribute("aria-pressed",String(tab === t));
    b.className = tab === t ? "chosen" : "";
    b.textContent = label + " " + group.filter((i) => matches(i, t)).length;
    b.onclick = () => {
      if (tab==="ui" || t==="ui" || roomsTab(tab) !== roomsTab(t) || ["layout","props","indoor","batch"].includes(t)) $("sections").value=$("tags").value="";
      $("kind").value="";
      if(t==="ui" || tab==="ui") history.replaceState(null,"",location.pathname+location.search+(t==="ui"?"#ui":""));
      tab = t;
      render();
    };
    $("tabs").append(b);
  }
  $("notice").innerHTML =
    (storage
      ? ""
      : "Browser storage unavailable. Export your choices before closing. ") +
    (last
      ? `${last[0].id} · ${names[statusOf(last[0])]} <button id="undo">Undo</button>`
      : "");
  if (last)
    $("undo").onclick = () => {
      votes[last[0].id] = last[1];
      const i = last[0];
      last = null;
      enqueue(i);
    };
  const cards = $("cards");
  cards.replaceChildren();
  for (const i of group.filter((i) => matches(i, tab))) {
    const el = document.createElement("article");
    el.innerHTML = `<button class="photo capture"><img alt="${i.place}" src="images/${i.id}.png"><span>${section(i.s)}</span><span>${i.tag}</span></button>${info(i)}<footer>${actions(i)}</footer>`;
    el.querySelector("button").onclick = () => inspect(i);
    compare(el, i);
    bindActions(el, i);
    cards.append(el);
  }
  if (!cards.children.length) {
    cards.innerHTML =
      '<div>No findings in this view. <button id="reset">Show all</button></div>';
    $("reset").onclick = () => {
      $("kind").value="";
      tab = "all";
      $("tags").value = $("sections").value = "";
      render();
    };
  }
}
function show(title, html) {
  inspecting = null;
  $("title").textContent = title;
  $("detail").innerHTML = html;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function inspect(i) {
  show(
    section(i.s) + " / " + i.tag,
    `<div class="capture"><img src="images/${i.id}.png" alt="${i.place}"></div>${info(i)}
  <footer>${actions(i)}<button id="light">Brighten</button><button id="locate">Locate ↗</button></footer>`,
  );
  bindActions($("detail"), i);
  inspecting = i;
  compare($("detail"), i);
  $("light").onclick = () => {
    $("light").textContent = $("detail").firstChild.classList.toggle("bright")
      ? "Normal light"
      : "Brighten";
  };
  if(i.ui){
    $("light").hidden=true;
    $("locate").textContent="Full screen ↗";
    $("locate").onclick=()=>{
      show(i.screen+" · "+i.viewport, '<img style="width:100%;display:block" src="images/screens/'+i.capture+'.png" alt="'+i.screen+'"><footer><button id="back">Back to finding</button></footer>');
      $("back").onclick=()=>inspect(i);
    };
  } else $("locate").onclick = () => area(i.s, i);
}
function area(s, i) {
  const x = s % 5,
    y = Math.floor(s / 5);
  const pin = items
    .filter((a) => a.s === s && (!i || i===a))
    .map((a) => {
      const pos = (v) => Math.min(96, Math.max(4, v));
      return `<button class="pin ${i === a ? "focus" : ""}" data-id="${a.id}" data-round="${a.batch || 1}" title="${a.place}" style="left:${pos(a.px ?? (100 * (a.x + 1152 - x * 4096)) / (x === 4 ? 5120 : 4096))}%;top:${pos(a.py ?? (100 * (a.y + 9728 - y * 4096)) / 4096)}%">${a.id.slice(3)}</button>`;
    })
    .join("");
  show(
    (rooms.has(s)?"Indoor map · ":"Section ") + section(s),
    `<div class="scene"><img src="images/${s}.${rooms.has(s)?"png":"jpg"}" alt="Section ${section(s)}">${pin}</div><br><footer><button id="back">${i ? "Back to finding" : "Map"}</button><button id="filter">Review section (${items.filter((a) => a.s === s).length})</button></footer>`,
  );
  if(items.some(a=>a.s===s && a!==i)) {
    const list=document.createElement("div");
    list.className="room-index";
    for(const a of items.filter(a=>a.s===s && a!==i)){
      const button=document.createElement("button");
      button.textContent=a.id+" · "+a.place;
      button.onclick=()=>inspect(a);
      list.append(button);
    }
    $("detail").querySelector(".scene").after(list);
  }
  $("detail")
    .querySelectorAll(".pin")
    .forEach(
      (b) =>
        (b.onclick = () => inspect(items.find((a) => a.id === b.dataset.id))),
    );
  $("back").onclick = () => (i ? inspect(i) : rooms.has(s) ? roomIndex() : overview());
  $("filter").onclick = () => {
    tab = "all";
    $("tags").value = "";
    $("sections").value = s;
    modal.close();
    render();
    window.scrollTo(0, 0);
  };
}
function overview() {
  show(
    "Wild Lands / Select a section",
    `<div class="scene"><img alt="Wild Lands" src="images/map.png">${areas.map((s) => `<button style="left:${((s % 5) * 400) / 21}%;top:${Math.floor(s / 5) * 20}%;width:${s % 5 === 4 ? 500 / 21 : 400 / 21}%;height:20%">${section(s)}<br>${items.filter((i) => i.s === s).length}</button>`).join("")}</div>`,
  );
  $("detail")
    .querySelectorAll("button")
    .forEach((b, s) => (b.onclick = () => area(s)));
}
function roomIndex() {
  show("Indoor maps",'<div class="room-index"></div>');
  for(const [s,name] of rooms) {
    const b=document.createElement("button");
    b.textContent=name+" · "+items.filter(i=>i.s===s).length;
    b.onclick=()=>area(s);
    $("detail").firstChild.append(b);
  }
}
$("map").onclick = () => roomsTab(tab)?roomIndex():overview();
$("close").onclick = () => modal.close();
$("request").onclick = async () => {
  const ids = items.filter((i) => matches(i, "fix")).map((i) => i.id);
  if (!ids.length) {
    show(
      "No fixes selected",
      "Choose Fix this on the findings you want to send.",
    );
    return;
  }
  const text =
    "Please check and fix these Wildbound review findings from atlas/review/data.js in the current game, skipping anything already resolved. " +
    ids.join(", ") +
    ".";
  show(
    "Fix request",
    '<p id="hint">Copy this request into chat.</p><textarea readonly aria-label="Fix request"></textarea>',
  );
  const box = $("detail").querySelector("textarea");
  box.value = text;
  box.select();
  try {
    await navigator.clipboard.writeText(text);
    if (box.isConnected)
      $("hint").textContent =
        "Copied. Paste this into chat to request the fixes.";
  } catch {
    box.select();
  }
};
$("export").onclick = () => {
  const list = items
    .filter((i) => matches(i, "fix"))
    .map((i) => ({
      ...i,
      section: section(i.s),
      image: "images/" + i.id + ".png",
    }));
  if (!list.length) {
    alert("Select Fix this on at least one finding first.");
    return;
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify(
          { source: "Wildbound", fix: list.map(i=>({...i,atlas:atlasFor(i)})) },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    ),
  );
  a.download = "Wild-Lands-fixes.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
};
render();
if (!offline) {
  sync();
  setInterval(sync, 2500);
}
