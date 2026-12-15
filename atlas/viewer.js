const $ = (s) => document.querySelector(s),
  canvas = $("canvas"),
  ctx = canvas.getContext("2d"),
  mini = $("#mini img"),
  dialog = $("dialog"),
  key = "wildbound-atlas-v1";
let map,
  cx,
  cy,
  z,
  W,
  H,
  mode = "pan",
  draft,
  editing,
  drag,
  marks = [],
  storage = true,
  labels = [],
  pending = false;
const pointers = new Map(),
  tiles = new Map(),
  views = new Map();
try {
  marks = JSON.parse(localStorage.getItem(key) || "[]");
} catch {
  storage = false;
}
const button = (name, fn) => {
  let b = document.createElement("button");
  b.textContent = name;
  b.onclick = fn;
  return b;
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const local = () => marks.filter((m) => m.map === map.id);
const fitScale = () => Math.min((W - 34) / map.w, (H - 34) / map.h);
function fit() {
  cx = map.w / 2;
  cy = map.h / 2;
  z = fitScale();
  draw();
}
function resize() {
  const fitted = !W || Math.abs(z - fitScale()) < 0.00001;
  W = canvas.clientWidth;
  H = canvas.clientHeight;
  canvas.width = W * devicePixelRatio;
  canvas.height = H * devicePixelRatio;
  fitted ? fit() : draw();
}
function zoom(to, x = W / 2, y = H / 2) {
  const next = clamp(to, fitScale() * 0.6, 16);
  cx += (x - W / 2) * (1 / z - 1 / next);
  cy += (y - H / 2) * (1 / z - 1 / next);
  z = next;
  draw();
}
function draw() {
  if (!pending) {
    pending = true;
    requestAnimationFrame(paint);
  }
}
function paint() {
  pending = false;
  cx = clamp(cx, 0, map.w);
  cy = clamp(cy, 0, map.h);
  const a = W / 2 - cx * z,
    b = H / 2 - cy * z;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = z < 1;
  if (mini.naturalWidth) ctx.drawImage(mini, a, b, map.w * z, map.h * z);
  let needed = new Set();
  if (z * devicePixelRatio > 0.066) {
    const prefix = z * devicePixelRatio > 0.29 ? "" : "m";
    for (let y = 0; y < map.h; y += 2048)
      for (let x = 0; x < map.w; x += 2048) {
        const l = Math.round(a + x * z),
          t = Math.round(b + y * z),
          r = Math.round(a + Math.min(x + 2048, map.w) * z),
          d = Math.round(b + Math.min(y + 2048, map.h) * z);
        if (r < 0 || l > W || d < 0 || t > H) continue;
        const src = "raw/" + folder + "/" + prefix + x + "-" + y + ".png";
        needed.add(src);
        let im = tiles.get(src);
        if (!im) {
          im = new Image();
          tiles.set(src, im);
          im.onload = draw;
          im.src = src;
        }
        if (im.naturalWidth) ctx.drawImage(im, l, t, r - l, d - t);
      }
  }
  for (let k of tiles.keys()) if (!needed.has(k)) tiles.delete(k);
  paintLayers(a, b);
  labels = [];
  ctx.font = "600 13px Segoe UI";
  ctx.lineWidth = 2;
  for (const m of [
    ...(layer.marks ? local() : []),
    ...(draft ? [draft] : []),
  ]) {
    const x = a + m.x * z,
      y = b + m.y * z;
    ctx.strokeStyle = m.color;
    ctx.fillStyle = m.color + "33";
    if (m.w || m.h) {
      ctx.fillRect(x, y, m.w * z, m.h * z);
      ctx.strokeRect(x, y, m.w * z, m.h * z);
    } else {
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fillStyle = m.color;
      ctx.fill();
      ctx.strokeStyle = "#101c22";
      ctx.stroke();
    }
    if (!m.label) continue;
    let w = ctx.measureText(m.label).width + 16,
      l = clamp(x - w / 2, 2, W - w - 2),
      t = y > 38 ? y - 35 : y + 10;
    if (x < 0 || y < 0 || x > W || y > H) continue;
    ctx.fillStyle = "#0c161bf2";
    ctx.fillRect(l, t, w, 24);
    ctx.fillStyle = m.color;
    ctx.fillText(m.label, l + 8, t + 17);
    labels.push({ l, t, w, m });
  }
  $("#scale").textContent = +(z * 100).toFixed(1) + "%";
  const f = $("#frame"),
    lo = clamp(-a / (map.w * z), 0, 1),
    hi = clamp((W - a) / (map.w * z), 0, 1),
    top = clamp(-b / (map.h * z), 0, 1),
    bottom = clamp((H - b) / (map.h * z), 0, 1);
  Object.assign(f.style, {
    left: 6 + lo * mini.width + "px",
    top: 6 + top * mini.height + "px",
    width: (hi - lo) * mini.width + "px",
    height: (bottom - top) * mini.height + "px",
  });
}
function select(m) {
  if (map) views.set(map.id, { cx, cy, z });
  map = m;
  tiles.clear();
  draft = null;
  drag = null;
  pointers.clear();
  tool("pan");
  setupLayers();
  $("strong").textContent = m.name;
  $("#size").textContent =
    m.w.toLocaleString() + " × " + m.h.toLocaleString() + " px";
  $("#save").href = m.id + ".png";
  $("#save").download = "Wildbound - " + m.name.replaceAll("|", "-") + ".png";
  $("#jump").replaceChildren(new Option("Go to a landmark…", ""));
  for (let p of m.places || []) $("#jump").add(new Option(p.name, [p.x, p.y]));
  $("#jump").hidden = !m.places?.length;
  for (let tab of document.querySelectorAll("[role=tab]")) {
    tab.setAttribute("aria-selected", tab.id === m.id);
    if (tab.id === m.id && tab.parentElement.tagName === "DETAILS")
      tab.parentElement.open = true;
  }
  if (innerWidth <= 850) document.body.classList.add("closed");
  if (views.has(m.id)) {
    ({ cx, cy, z } = views.get(m.id));
    draw();
  } else fit();
  list();
  history.replaceState(null, "", "#" + m.id);
}
function tabs() {
  const nav = $("nav");
  nav.replaceChildren();
  let groups = {};
  for (let m of maps) {
    let query = $("#search").value.trim().toLowerCase();
    if (!(m.group + " " + m.name).toLowerCase().includes(query)) continue;
    let parent = nav;
    if (m.group) {
      if (!groups[m.group]) {
        let d = document.createElement("details"),
          s = document.createElement("summary");
        s.textContent = m.group;
        d.append(s);
        nav.append(d);
        groups[m.group] = d;
        d.open = !!query;
      }
      parent = groups[m.group];
      if (map?.id === m.id) parent.open = true;
    }
    const tab = button(m.name, () => select(m));
    tab.id = m.id;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-selected", m === map);
    parent.append(tab);
  }
}
function focusMark(m) {
  cx = m.x + m.w / 2;
  cy = m.y + m.h / 2;
  z = Math.max(fitScale(), Math.min(2, W / (m.w + 200), H / (m.h + 200)));
  if (innerWidth <= 850) document.body.classList.add("closed");
  draw();
}
function list() {
  $("#count").textContent = "My marks · " + local().length;
  $("#marks").replaceChildren();
  for (let m of local()) {
    let row = document.createElement("div");
    row.className = "row";
    let b = button(m.label, () => focusMark(m));
    b.style.color = m.color;
    row.append(
      b,
      button("Edit", () => edit(m)),
    );
    $("#marks").append(row);
  }
  $("#status").textContent = !storage
    ? "Storage unavailable. Export to keep your marks."
    : mode === "area"
      ? "Drag a rectangle to mark an area."
      : mode === "pin"
        ? "Click the map to place a pin."
        : marks.length
          ? "Saved in this browser. Export a backup to keep a copy."
          : "Choose Pin or Area to add a mark.";
}
function persist() {
  try {
    localStorage.setItem(key, JSON.stringify(marks));
    storage = true;
  } catch {
    storage = false;
  }
  list();
  draw();
}
function edit(m) {
  editing = m;
  $("#label").value = m.label || "";
  $("#ink").value = m.color;
  $("#remove").hidden = !marks.includes(m);
  $("#position").textContent = [m.x + map.x, m.y + map.y].join(", ");
  dialog.showModal();
  $("#label").focus();
}
$("form").onsubmit = (e) => {
  e.preventDefault();
  let label = $("#label").value.trim();
  if (!label) return;
  Object.assign(editing, { label, color: $("#ink").value });
  if (!marks.includes(editing)) marks.push(editing);
  layer.marks = true;
  document.querySelector("[data-layer=marks]").checked = true;
  dialog.close();
  persist();
};
$("#remove").onclick = () => {
  marks = marks.filter((m) => m !== editing);
  dialog.close();
  persist();
};
$("#cancel").onclick = () => dialog.close();
dialog.onclose = () => {
  draft = null;
  tool("pan");
  draw();
};
$("#backup").onclick = () => {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(marks, null, 2)], { type: "application/json" }),
  );
  a.download = "Wildbound marks.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
};
$("#restore").onclick = () => $("#file").click();
$("#file").onchange = async (e) => {
  try {
    const incoming = JSON.parse(await e.target.files[0].text());
    if (
      !Array.isArray(incoming) ||
      !incoming.every((m) => {
        const p = maps.find((p) => p.id === m.map);
        return (
          p &&
          [m.x, m.y, m.w, m.h].every((n) => Number.isInteger(n) && n >= 0) &&
          m.x + m.w <= p.w &&
          m.y + m.h <= p.h &&
          typeof m.label === "string" &&
          m.label.length <= 75 &&
          /^#[a-f0-9]{6}$/i.test(m.color)
        );
      })
    )
      throw Error();
    marks = [
      ...new Map(
        [...marks, ...incoming].map((m) => [JSON.stringify(m), m]),
      ).values(),
    ];
    persist();
  } catch {
    alert("Choose a valid Wildbound marks JSON file.");
  }
  e.target.value = "";
};
function tool(name) {
  mode = name;
  canvas.style.cursor = name === "pan" ? "grab" : "crosshair";
  for (let b of document.querySelectorAll("[data-tool]"))
    b.classList.toggle("active", b.dataset.tool === mode);
  if (map) list();
}
for (let b of document.querySelectorAll("[data-tool]"))
  b.onclick = () => tool(b.dataset.tool);
function point(e) {
  let r = canvas.getBoundingClientRect(),
    x = e.clientX - r.left,
    y = e.clientY - r.top;
  return {
    x,
    y,
    u: Math.round(cx + (x - W / 2) / z),
    v: Math.round(cy + (y - H / 2) / z),
  };
}
const gap = () => {
  let [a, b] = pointers.values();
  return Math.hypot(a.x - b.x, a.y - b.y);
};
canvas.onpointerdown = (e) => {
  const p = point(e);
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, p);
  if (pointers.size > 1) {
    draft = drag = null;
    draw();
    return;
  }
  drag = { ...p, cx, cy };
  if (mode !== "pan" && p.u >= 0 && p.v >= 0 && p.u < map.w && p.v < map.h)
    draft = {
      x: p.u,
      y: p.v,
      w: 0,
      h: 0,
      map: map.id,
      color: $("#color").value,
    };
};
canvas.onpointermove = (e) => {
  let p = point(e);
  $("#coord").textContent = p.u + map.x + " , " + (p.v + map.y);
  if (!pointers.has(e.pointerId)) return;
  if (pointers.size === 2) {
    let old = gap();
    pointers.set(e.pointerId, p);
    let [a, b] = pointers.values();
    if (old) zoom((z * gap()) / old, (a.x + b.x) / 2, (a.y + b.y) / 2);
    return;
  }
  pointers.set(e.pointerId, p);
  if (!drag) return;
  if (mode === "pan") {
    cx = drag.cx - (p.x - drag.x) / z;
    cy = drag.cy - (p.y - drag.y) / z;
  } else if (draft && mode === "area") {
    let u = clamp(p.u, 0, map.w),
      v = clamp(p.v, 0, map.h);
    Object.assign(draft, {
      x: Math.min(u, drag.u),
      y: Math.min(v, drag.v),
      w: Math.abs(u - drag.u),
      h: Math.abs(v - drag.v),
    });
  }
  draw();
};
canvas.onpointerup = (e) => {
  pointers.delete(e.pointerId);
  if (!drag) return;
  let p = point(e);
  if (draft && (mode === "pin" || (draft.w && draft.h))) edit(draft);
  else if (mode === "pan" && Math.hypot(p.x - drag.x, p.y - drag.y) < 4) {
    let hit = labels.findLast(
      ({ l, t, w }) => p.x >= l && p.x <= l + w && p.y >= t && p.y <= t + 24,
    );
    if (hit) edit(hit.m);
  } else draft = null;
  drag = null;
  draw();
};
canvas.onpointercancel = (e) => {
  pointers.delete(e.pointerId);
  draft = drag = null;
  draw();
};
canvas.onwheel = (e) => {
  e.preventDefault();
  let p = point(e);
  zoom(z * Math.exp(-clamp(e.deltaY, -200, 200) * 0.0025), p.x, p.y);
};
canvas.ondblclick = (e) => {
  let p = point(e);
  zoom(z * 2, p.x, p.y);
};
mini.onclick = (e) => {
  cx = (e.offsetX / mini.width) * map.w;
  cy = (e.offsetY / mini.height) * map.h;
  draw();
};
$("#plus").onclick = () => zoom(z * 1.5);
$("#minus").onclick = () => zoom(z / 1.5);
$("#actual").onclick = () => zoom(1);
$("#fit").onclick = fit;
$("#menu").onclick = () => document.body.classList.toggle("closed");
$("#full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
$("#search").oninput = tabs;
$("#jump").onchange = (e) => {
  if (!e.target.value) return;
  let [x, y] = e.target.value.split(",").map(Number);
  focusMark({ x: x - map.x, y: y - map.y, w: 0, h: 0 });
  e.target.selectedIndex = 0;
};
window.onkeydown = (e) => {
  if (dialog.open || e.target.matches("input,select") || e.ctrlKey || e.metaKey)
    return;
  let action = {
    ArrowLeft: () => (cx -= 100 / z),
    ArrowRight: () => (cx += 100 / z),
    ArrowUp: () => (cy -= 100 / z),
    ArrowDown: () => (cy += 100 / z),
    f: fit,
    1: () => zoom(1),
    "+": () => zoom(z * 1.5),
    "-": () => zoom(z / 1.5),
    Escape: () => {
      draft = drag = null;
      tool("pan");
    },
  }[e.key];
  if (typeof action === "function") {
    e.preventDefault();
    action();
    draw();
  }
};
const prefs = new Map();
let layer, folder;
function background() {
  folder = layer.terrain ? map.terrain + "-terrain" : map.id;
  mini.onload = draw;
  mini.src = "raw/" + folder + "/overview.png";
  tiles.clear();
  draw();
}
function setupLayers() {
  if (!prefs.has(map.id)) prefs.set(map.id, { marks: true });
  layer = prefs.get(map.id);
  const panel = $("#options");
  panel.replaceChildren();
  function toggle(key, name) {
    const row = document.createElement("label"),
      box = document.createElement("input");
    box.type = "checkbox";
    box.checked = !!layer[key];
    box.dataset.layer = key;
    box.onchange = () => {
      layer[key] = box.checked;
      if (key === "terrain") background();
      draw();
    };
    row.append(box, name);
    panel.append(row);
  }
  function title(text) {
    const t = document.createElement("small");
    t.textContent = text;
    panel.append(t);
  }
  title("MAP VIEW");
  if (map.terrain)
    toggle(
      "terrain",
      map.id === "void" ? "Base terrain (day)" : "Terrain only",
    );
  toggle("marks", "My marks");
  toggle("grid", "Coordinate grid");
  if (map.rail) toggle("rail", "Rail routes");
  if (Object.keys(map.layers).length) title("LOCATION LABELS");
  for (let kind of Object.keys(map.layers)) toggle(kind, kind);
  const note = document.createElement("p");
  note.textContent = "Print PNG always saves the original game artwork.";
  panel.append(note);
  background();
}
function paintLayers(a, b) {
  const X = (x) => a + (x - map.x) * z,
    Y = (y) => b + (y - map.y) * z;
  ctx.save();
  ctx.beginPath();
  ctx.rect(a, b, map.w * z, map.h * z);
  ctx.clip();
  if (layer.grid) {
    const step = 2 ** Math.ceil(Math.log2(105 / z));
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#e9f7f755";
    ctx.font = "12px monospace";
    function gridLine(x, y, u, v, n) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(u, v);
      ctx.stroke();
      ctx.fillStyle = "#0c1719bd";
      ctx.fillRect(x + 2, y + 2, 49, 17);
      ctx.fillStyle = "#fff";
      ctx.fillText(n, x + 5, y + 15);
    }
    for (let i = Math.ceil(map.x / step) * step; i < map.x + map.w; i += step)
      if (X(i) > 0 && X(i) < W) gridLine(X(i), Math.max(0, b), X(i), H, i);
    for (let i = Math.ceil(map.y / step) * step; i < map.y + map.h; i += step)
      if (Y(i) > 0 && Y(i) < H) gridLine(Math.max(0, a), Y(i), W, Y(i), i);
  }
  if (layer.rail)
    rails.forEach((route, i) => {
      ctx.beginPath();
      for (const [x, y] of route) ctx.lineTo(X(x), Y(y));
      ctx.closePath();
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#0a181dc9";
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = i ? "#8de1ff" : "#ffca68";
      ctx.stroke();
    });
  const taken = [];
  ctx.font = "600 12px Segoe UI";
  for (let [kind, points] of Object.entries(map.layers)) {
    if (!layer[kind]) continue;
    for (let p of points) {
      const x = X(p.x),
        y = Y(p.y);
      if (x < 0 || x > W || y < 0 || y > H) continue;
      let w = ctx.measureText(p.name).width + 14,
        l = clamp(x - w / 2, 2, W - 2 - w),
        t = y < 30 ? y + 9 : y - 29;
      let color =
        kind === "Stations"
          ? "#91eaff"
          : kind === "Realm gates"
            ? "#d9aeff"
            : "#ffdc86";
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#12232a";
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fill();
      if (
        taken.some(
          (r) => l < r.l + r.w + 3 && l + w > r.l - 3 && Math.abs(t - r.t) < 23,
        )
      )
        continue;
      ctx.fillStyle = "#0b161dec";
      ctx.fillRect(l, t, w, 21);
      ctx.fillStyle = color;
      ctx.fillText(p.name, l + 7, t + 15);
      taken.push({ l, w, t });
    }
  }
  ctx.restore();
}
$("#layers").onclick = () => {
  const p = $("#options");
  p.hidden = !p.hidden;
  $("#layers").setAttribute("aria-expanded", !p.hidden);
  if (innerWidth <= 850) document.body.classList.add("closed");
};
$("#game").onclick = () => {
  layer.terrain = false;
  setupLayers();
  let point =
    map.id === "wild"
      ? [8200, 7050]
      : map.id === "void"
        ? [9530, -7740]
        : map.id === "court"
          ? [8200, 7050]
          : null;
  if (point) {
    cx = point[0] - map.x;
    cy = point[1] - map.y;
  }
  z = map.id === "quidditch-pitch" ? 0.78 : 1;
  draw();
};

W = canvas.clientWidth;
H = canvas.clientHeight;
tabs();
select(maps.find((m) => m.id === location.hash.slice(1)) || maps[0]);
new ResizeObserver(resize).observe(canvas);
