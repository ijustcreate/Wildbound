const { app, BrowserWindow } = require("electron"),
  fs = require("node:fs"),
  path = require("node:path");
const root = path.resolve(__dirname, ".."),
  out = path.join(root, "dist", "Atlas", "raw");
app.setPath(
  "userData",
  fs.mkdtempSync(path.join(require("node:os").tmpdir(), "atlas-ground-")),
);
app.commandLine.appendSwitch("mute-audio");
async function prep() {
  await wildboundBoot.ready;
  window.requestAnimationFrame = () => 0;
  const { drawWildLandsFloor } = await import("./src/wild-lands-art.mjs");
  const { wildLandsDesign } = await import("./src/wild-lands.mjs");
  const { drawCourt } = await import("./src/maple-court-art.mjs");
  const layout = await import("./src/maple-court.mjs");
  const { drawTwilightBoundary } =
    await import("./src/wildbound-twilight-edge.mjs");
  const t = {
    design: wildLandsDesign(),
    time: 20,
    grassSeed: 42,
    viewZoom: 1,
    streamDisabled: true,
  };
  const g = {
    time: 20,
    weather: null,
    sky: { elapsed: 344, phase: "day" },
    trainTest: t,
    players: [],
    seed: 42,
  };
  const canvas = document.createElement("canvas"),
    mid = document.createElement("canvas"),
    small = document.createElement("canvas");
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  const base = (s) => s.toDataURL().split(",")[1];
  window.ground = (m, i, j) => {
    if (!i && !j) {
      small.width = Math.ceil(m.w / 16);
      small.height = Math.ceil(m.h / 16);
    }
    const x = m.x + i,
      y = m.y + j,
      w = (canvas.width = Math.min(2048, m.w - i)),
      h = (canvas.height = Math.min(2048, m.h - j));
    const bounds = { left: x, top: y, right: x + w, bottom: y + h };
    pen.imageSmoothingEnabled = false;
    pen.translate(-x, -y);
    pen.fillStyle = "#235765";
    pen.fillRect(x, y, w, h);
    if (m.id === "court") {
      for (let k of ["trees", "homes", "cars", "poles", "play"])
        layout[k].length = 0;
      drawCourt(pen, bounds, [], false, g);
    } else {
      t.design.activeRoom = m.room;
      drawWildLandsFloor(pen, t, bounds, false, g)?.();
      if (!m.room) drawTwilightBoundary(pen, bounds, t.time, g, false);
    }
    mid.width = Math.ceil(w / 4);
    mid.height = Math.ceil(h / 4);
    const c = mid.getContext("2d");
    c.imageSmoothingQuality = "high";
    c.drawImage(canvas, 0, 0, mid.width, mid.height);
    small
      .getContext("2d")
      .drawImage(mid, i / 16, j / 16, mid.width / 4, mid.height / 4);
    return [base(canvas), base(mid)];
  };
  window.finish = () => base(small);
}
app
  .whenReady()
  .then(async () => {
    const win = new BrowserWindow({
      show: false,
      webPreferences: { backgroundThrottling: false },
    });
    const wc = win.webContents;
    wc.setAudioMuted(true);
    await win.loadFile(path.join(root, "index.html"), {
      query: { tools: "1" },
    });
    const run = (s) => wc.executeJavaScript(s);
    await run("(" + prep + ")()");
    for (let id of ["court", "caverns", "shadow", "wild"]) {
      const m = require("./atlas-maps.json").find((m) => m.id === id),
        dir = path.join(out, id + "-terrain");
      fs.mkdirSync(dir, { recursive: true });
      if (fs.existsSync(path.join(dir, "overview.png"))) continue;
      const write = (name, data) =>
        fs.writeFileSync(
          path.join(dir, name + ".png"),
          Buffer.from(data, "base64"),
        );
      for (let y = 0; y < m.h; y += 2048)
        for (let x = 0; x < m.w; x += 2048) {
          const data = await run(
            "ground(" + JSON.stringify(m) + "," + x + "," + y + ")",
          );
          write(x + "-" + y, data[0]);
          write("m" + x + "-" + y, data[1]);
          console.log(id, x, y);
        }
      write("overview", await run("finish()"));
    }
    app.exit(0);
  })
  .catch((e) => {
    console.error(e);
    app.exit(1);
  });
