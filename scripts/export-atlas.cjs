const { app, BrowserWindow } = require("electron"),
  fs = require("fs"),
  path = require("path");
const root = path.resolve(__dirname, ".."),
  out = path.join(root, "dist", "Atlas"),
  destination = process.argv.includes("--fresh-review")
    ? fs.mkdtempSync(path.join(root, "dist", "Atlas-review-"))
    : out;
app.setPath(
  "userData",
  fs.mkdtempSync(path.join(require("os").tmpdir(), "atlas-")),
);
app.commandLine.appendSwitch("mute-audio");
async function prepare(rendererPath) {
  await wildboundBoot.ready;
  if (wildboundBoot.error) throw new Error(wildboundBoot.error);
  window.requestAnimationFrame = () => 0;
  const mod = (name) => import("./src/" + name + ".mjs");
  const [{ Game }, { Renderer }, { enterWildLands }, { switchWildLandsLayer }] =
    await Promise.all(
      ["core", "render", "wild-lands", "wild-lands-world"].map(mod),
    );
  const assets = wildboundPolishTest.assets;
  const courtRenderer = await import(rendererPath);
  window.sheet = async (job) => {
    const g = new Game(() => 0.456);
    g.environment = job.env || "forest";
    g.seed = 42;
    g.addPlayer("keyboard", "Pip");
    g.start();
    Object.assign(g, {
      openingBoard: false,
      bloom: 3,
      spriteLibrary: assets.library,
      persist: () => {},
      onSound: () => {},
      time: 20,
      weather: null,
      liveEditView: { expand: true, zoom: 1 },
    });
    g.sky.elapsed = 344;
    if (!job.env && !job.dungeon) {
      if (
        !enterWildLands(
          g,
          job.id === "court"
            ? { persistent: true, homeStart: true, finalGame: true }
            : {},
        ).ok
      )
        throw Error("Wild Lands unavailable");
      const t = g.trainTest;
      t.terrainStream?.worker.terminate();
      delete t.terrainStream;
      switchWildLandsLayer(g, job.room || null);
      Object.assign(t, {
        streamDisabled: true,
        preparing: false,
        noticeUntil: 0,
        activeTwilightReality: !!job.twilight,
        wildLandsOverview: false,
        atlasCapture: true,
        time: 20,
      });
    }
    Object.assign(g.players[0], {
      room: null,
      x: -50000,
      y: -50000,
      wildLandsRoom: job.room || null,
      trainRide: null,
      twilightReality: !!job.twilight,
    });
    const canvas = document.createElement("canvas"),
      r = new Renderer(canvas, assets),
      tile = document.createElement("canvas");
    r.splitChild = true;
    if (job.dungeon) {
      const old = await mod("old-well"),
        crypt = job.id === "crypt";
      const dungeon = crypt
        ? (await mod("mausoleum-crypt")).generateMausoleumCrypt(42)
        : old.generateWellTunnels(42);
      dungeon.explored = dungeon.tiles.map((_, i) => i);
      const p = g.players[0];
      Object.assign(p, { room: "atlas", roomX: job.w / 2, roomY: job.h / 2 });
      g.portals = [
        { id: "atlas", oldWell: true, mausoleum: crypt, well: dungeon },
      ];
      window.snap = () => {
        canvas.width = job.w;
        canvas.height = job.h;
        // The well plays at 2x floor zoom with half-size actors. Preserve that
        // ratio in the overview and use the live rig for creature silhouettes.
        const animator = crypt ? null : old.wellRoomAnimator(r.animator);
        old.drawOldWellRoom(r.ctx, g, p, animator, {
          width: job.w,
          height: job.h,
          top: 0,
          bottom: 0,
          zoom: 1,
          editor: true,
        });
        return canvas.toDataURL().split(",")[1];
      };
      return job.id;
    }
    window.snap = (x, y, w, h) => {
      const pad = 256,
        W = w + 2 * pad,
        H = h + 2 * pad;
      canvas.width = W;
      canvas.height = H;
      r.resize = () => {
        r.ctx.imageSmoothingEnabled = false;
        return (r.viewport = { w: W, h: H });
      };
      r.cameraOverride = { x: x + w / 2, y: y + h / 2, zoom: 1 };
      Object.assign(r.camera, r.cameraOverride);
      if (job.id === "court") courtRenderer.drawTrainTest(r, g, 0);
      else r.draw(g, 0, { sealCapture: true });
      tile.width = w;
      tile.height = h;
      tile.getContext("2d").drawImage(canvas, -pad, -pad);
      return tile.toDataURL().split(",")[1];
    };
    return g.trainTest?.design.activeRoom;
  };
}
app
  .whenReady()
  .then(async () => {
    const win = new BrowserWindow({
      show: false,
      webPreferences: { backgroundThrottling: false },
    });
    win.webContents.setAudioMuted(true);
    await win.loadFile(path.join(root, "index.html"), {
      query: { tools: "1" },
    });
    // The outdoor waterfall mist crosses the street in a full neighborhood capture.
    // Suppress just this pass for the atlas without changing the game renderer.
    const source = fs.readFileSync(
      path.join(root, "src/train-world-art.mjs"),
      "utf8",
    );
    fs.mkdirSync(out, { recursive: true });
    const modulePath = path.join(destination, "court-renderer-" + process.pid + ".mjs");
    fs.writeFileSync(
      modulePath,
      source
        .replaceAll("'./", "'../../src/")
        .replaceAll('"./', '"../../src/')
        .replace(
          ")drawTwilightForeground(ctx,bounds,t.time);",
          "&&!neighborhood)drawTwilightForeground(ctx,bounds,t.time);",
        ),
    );
    const run = (s) => win.webContents.executeJavaScript(s);
    try {
      await run("(" + prepare + ")(" + JSON.stringify(require("node:url").pathToFileURL(modulePath).href) + ")");
    } finally {
      fs.unlinkSync(modulePath);
    }
    for (const job of require("./atlas-maps.json").filter(
      (j) =>
        process.argv.slice(2).includes(j.id) ||
        (process.argv.includes("extra") && !["wild", "void"].includes(j.id)),
    )) {
      console.log("Atlas destination", destination);
      const dir = path.join(destination, "raw", job.id);
      fs.mkdirSync(dir, { recursive: true });
      console.log(job.id, await run("sheet(" + JSON.stringify(job) + ")"));
      if(job.id==="wild"&&process.argv.includes("--fresh-review")){
        // Prime the sea and waterfall shaders before capturing the first tile.
        await run("snap(18320,9200,720,432).length");
        await run("snap(18200,9300,720,432).length");
      }
      if (job.id === "wild" && process.argv.includes("--findings")) {
        const checks = require("../atlas/review/data.js").filter(i=>!i.room);
        const ids = process.argv.filter(a=>/^WL-\d+$/.test(a));
        for (const {id,x,y} of checks) {
          if (ids.length && !ids.includes(id)) continue;
          const image = await run(`snap(${x-360},${y-216},720,432)`);
          fs.writeFileSync(path.join(dir,id+".png"),Buffer.from(image,"base64"));
        }
        continue;
      }
      for (let y = 0; y < job.h; y += 2048)
        for (let x = 0; x < job.w; x += 2048) {
          const file = path.join(dir, x + "-" + y + ".png");
          if (fs.existsSync(file)) continue;
          const data = await run(
            "snap(" +
              [
                job.x + x,
                job.y + y,
                Math.min(2048, job.w - x),
                Math.min(2048, job.h - y),
              ] +
              ")",
          );
          fs.writeFileSync(file, Buffer.from(data, "base64"));
          console.log(job.id, x, y, data.length);
        }
    }
    app.exit(0);
  })
  .catch((e) => {
    console.error(e.stack);
    app.exit(1);
  });

