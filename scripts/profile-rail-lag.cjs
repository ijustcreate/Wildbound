const { app, BrowserWindow } = require("electron"),
  fs = require("node:fs"),
  path = require("node:path");
const root = path.resolve(__dirname, ".."),
  gameRoot = process.env.WILDBOUND_VERIFY_APP || root,
  out = path.join(root, "test-output/rail-lag");
fs.mkdirSync(out, { recursive: true });
app.setPath("userData", fs.mkdtempSync(path.join(out, "profile-")));
app.commandLine.appendSwitch("mute-audio");
app.commandLine.appendSwitch("disable-renderer-backgrounding");
app.commandLine.appendSwitch("disable-background-timer-throttling");
const foreground = process.argv.includes("--foreground");
const inland = process.argv.includes("--inland");
const profile = process.argv.includes("--profile");
setTimeout(() => app.exit(2), 300000);
app.whenReady().then(async () => {
  const w = new BrowserWindow({
    show: false,
    width: 1775,
    height: 975,
    webPreferences: { backgroundThrottling: false },
  });
  w.webContents.setAudioMuted(true);
  const errors = [];
  w.webContents.on("console-message", (e) => {
    if (e.level === "error") {errors.push(e.message);console.error(e.message);}
    if (e.message.startsWith("BENCH ")) console.log(e.message);
    if (foreground && e.message.startsWith("BENCH loaded")) {
      w.setTitle("Wildbound foreground benchmark");
      w.show();
      w.focus();
      w.webContents.focus();
    }
  });
  try {
    await w.loadURL("about:blank");
    w.webContents.debugger.attach("1.3");
    await w.webContents.debugger.sendCommand("Debugger.enable");
    await w.webContents.debugger.sendCommand("Debugger.setBreakpointByUrl", {
      urlRegex: "src/debug-tools\\.mjs$",
      lineNumber: 3,
      condition: "(window.qaContext=ctx,false)",
    });
    await w.loadFile(path.join(gameRoot, "index.html"), {
      query: { tools: "1" },
    });
    const run = (s) => w.webContents.executeJavaScript(s);
    await run("wildboundBoot.ready");
    await w.webContents.debugger.sendCommand("Debugger.disable");
    w.webContents.debugger.detach();
    if (foreground) {
      w.setTitle("Wildbound foreground benchmark");
      w.setAlwaysOnTop(true);
      w.show();
      w.focus();
      w.webContents.focus();
      console.log(
        "Window",
        process.pid,
        (await app.getGPUInfo("complete")).auxAttributes.glRenderer,
      );
    }
    if(process.argv.includes('--cast-check')){
      const idle=process.argv.includes('--idle-check');
      const poses=process.argv.includes('--pose-check');
      const report=await run(`(${checkCast.toString()})(${idle},${poses})`);
      if(idle&&process.argv.includes('--check-reuse')&&report.surfaces!==64)
        throw Error('Expected the 160-frame idle pass to reuse 64 canvases, observed '+report.surfaces);
      const png=Buffer.from(report.png,'base64');
      const file=path.join(out,(poses?'poses-':idle?'idle-':'cast-')+(gameRoot===root?'new':JSON.parse(fs.readFileSync(path.join(gameRoot,'package.json'))).version)+'.png');
      fs.writeFileSync(file,png);
      console.log(file,report.ms,report.copies,report.pixels,report.gpuDraws,report.surfaces,errors);
      w.destroy();app.exit(errors.length?1:0);return;
    }
    const matches = inland ? await run(`(${checkCemeteryEdges.toString()})()`) : undefined;
    const silhouettes = inland ? await run(`(${checkSilhouettes.toString()})()`) : undefined;
    if (inland) console.log("Cemetery edge matches", matches);
    const live = foreground && process.argv.includes("--game-loop");
    const walking = live && process.argv.includes("--walk");
    const tag = (inland ? "inland-" : "") +
      (walking ? "walk-" : live ? "live-" : foreground ? "fg-" : "") +
      (profile ? "profile-" : "") +
      (gameRoot !== root
        ? JSON.parse(fs.readFileSync(path.join(gameRoot, "package.json")))
            .version
        : process.argv.includes("--after")
          ? "after"
          : "baseline");
    if (profile) {
      w.webContents.debugger.attach("1.3");
      await w.webContents.debugger.sendCommand("Profiler.enable");
      await w.webContents.debugger.sendCommand("Profiler.start");
    }
    const profileStart = profile ? await run("performance.now()") : undefined;
    const results = await run(
      `(${measure.toString()})(${foreground},${live},${walking},${inland})`,
    );
    if (profile) {
      const data = await w.webContents.debugger.sendCommand("Profiler.stop");
      fs.writeFileSync(
        path.join(out, tag + ".cpuprofile"),
        JSON.stringify(data.profile),
      );
    }
    results.cemeteryEdgeMatches = matches;
    results.silhouetteMatches = silhouettes;
    results.profileStart = profileStart;
    if (live) fs.writeFileSync(path.join(out, tag + ".timings.json"),
      JSON.stringify(await run("window.benchmarkTimings")));
    results.graphics = app.getGPUFeatureStatus();
    results.focused = w.isFocused();
    if (fs.existsSync(path.join(gameRoot, "src/ocean-wash-worker.mjs")))
      results.workerPixels = await run(`(${checkWavePixels.toString()})()`);
    const png = results.inlandCapture || await run(
      "document.getElementById('game-canvas').toDataURL().split(',')[1]",
    );
    delete results.inlandCapture;
    fs.writeFileSync(path.join(out, tag + ".png"), Buffer.from(png, "base64"));
    fs.writeFileSync(
      path.join(out, tag + ".json"),
      JSON.stringify({ ...results, errors, muted: true }, null, 2),
    );
    console.log(JSON.stringify(results));
    w.destroy();
    app.exit(
      errors.length || (foreground && results.rows.some((row) => row.unfocused))
        ? 1
        : 0,
    );
  } catch (e) {
    console.error(e.message, e.stack);
    w.destroy();
    app.exit(1);
  }
});

async function checkWavePixels() {
  const { beats } = await import('./src/pixel-beats.mjs');
  const { fillStrips, washColors, oceanWashPaths } =
    await import("./src/ocean-wash.mjs");
  const worker = new Worker(
    new URL("./src/ocean-wash-worker.mjs", location.href),
    { type: "module" },
  );
  const geometry = {
    width: 240,
    height: 128,
    left: 14800,
    top: -3300,
    samples: Array.from({ length: 100 }, (_, i) => ({
      x: 14820 + i * 2,
      y: -3250 + 3 * Math.sin(i * 0.1),
      nx: 0,
      ny: 1,
      grain: (i % 11) / 11,
      next: i + 1,
    })),
  };
  const points = geometry.samples.map((p) => ({ ...p }));
  for (const p of points) p.next = points[p.next];
  const { width, height, left, top } = geometry;
  const make = () =>
    new OffscreenCanvas(width, height).getContext("2d", {
      willReadFrequently: true,
    });
  const ref = make(),
    actual = make();
  ref.translate(-left, -top);
  try {
    for (let frame = 0; frame < beats.water; frame++) {
      const bitmap = await new Promise((resolve, reject) => {
        worker.onmessage = (e) => resolve(e.data.bitmap);
        worker.onerror = (e) => reject(Error(e.message));
        worker.postMessage({ frame, geometry: frame === 0 ? geometry : null });
      });
      ref.clearRect(left, top, width, height);
      fillStrips(ref, oceanWashPaths(points, frame / beats.water), washColors);
      actual.clearRect(0, 0, width, height);
      actual.drawImage(bitmap, 0, 0);
      bitmap.close();
      const expected = ref.getImageData(0, 0, width, height).data;
      const observed = actual.getImageData(0, 0, width, height).data;
      if (!expected.some(Boolean) || expected.some((v, i) => v !== observed[i]))
        throw Error("Wave pixel mismatch at frame " + frame);
    }
    return beats.water + " matching frames";
  } finally {
    worker.terminate();
  }
}

async function checkCast(idle,poses){
  const {Animator}=await import('./src/animation.mjs');
  const animator=idle?new Animator({}):null,seen=new Set();
  const {drawReedwatchActor}=await import('./src/reedwatch-art.mjs');
  const {REEDWATCH_CAST}=await import('./src/reedwatch-layout.mjs');
  const {drawPlayer}=await import('./src/player-motion.mjs');
  const {DEFAULT_APPEARANCE}=await import('./src/appearance.mjs');
  const {setOutlineWidth}=await import('./src/explorer-outline.mjs');
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d');
  canvas.width=256*(REEDWATCH_CAST.length+(poses?3:1));canvas.height=256*16;
  // Count requested source areas, not assumed VRAM traffic. Only instrument
  // this disposable comparison window, never timed gameplay.
  const proto=CanvasRenderingContext2D.prototype,copy=proto.drawImage;
  const gl=WebGLRenderingContext.prototype,draw=gl.drawArrays;
  let pixels=0,copies=0,gpuDraws=0;
  proto.drawImage=function(src,...args){
    if(src instanceof HTMLCanvasElement&&[288,432].includes(src.width)&&
       src.width===src.height&&this.canvas.width===src.width&&this.canvas.height===src.height){
      copies++;pixels+=args.length===8?args[2]*args[3]:src.width*src.height;
    }
    return copy.call(this,src,...args);
  };
  gl.drawArrays=function(...args){gpuDraws++;return draw.apply(this,args);};
  const start=performance.now();
  for(let i=0;i<16;i++){
    setOutlineWidth([2,1,1.5,0][i>>2]);
    for(let j=0;j<=REEDWATCH_CAST.length+(poses?2:0);j++){
      c.save();c.translate(j*256+128,i*256+165);c.scale(3,3);
      // A constantly turning resident bypasses the idle cache.
      const angle=(idle?j:i)*Math.PI/4;
      const actor={...REEDWATCH_CAST[j],x:0,y:0,faceX:Math.sin(angle),faceY:Math.cos(angle)};
      if(j===REEDWATCH_CAST.length)drawPlayer(c,{...actor,stockExplorerPreview:true,hp:10,moving:true,animationAction:'walk',appearance:DEFAULT_APPEARANCE,equipment:i%2?{cape:'cape',hand2:'starter_shield'}:{}},i*.127);
      else if(j>REEDWATCH_CAST.length){
        const seated=j===REEDWATCH_CAST.length+1;
        drawPlayer(c,{...actor,stockExplorerPreview:true,hp:10,moving:!seated,
          animationAction:seated?'train_sit':'run',trainRide:seated?{seat:1}:undefined,
          appearance:DEFAULT_APPEARANCE,equipment:i%2?{hand2:'starter_shield'}:{}},i*.127);
      }else drawReedwatchActor(c,actor,i*.127,actor,animator);
      if(animator)for(const surface of animator.playerFrames.values())seen.add(surface);
      c.restore();
    }
  }
  proto.drawImage=copy;gl.drawArrays=draw;
  return {ms:performance.now()-start,copies,pixels,gpuDraws,surfaces:seen.size,png:canvas.toDataURL().split(',')[1]};
}

async function checkSilhouettes() {
  const { drawPlayer } = await import("./src/player-motion.mjs");
  const { DEFAULT_APPEARANCE } = await import("./src/appearance.mjs");
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 180;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  for (let i = 0; i < 16; i++) {
    const angle = i * Math.PI / 4;
    const actor = {
      hp: 10, stockExplorerPreview: true, moving: true, animationAction: "walk",
      faceX: Math.cos(angle), faceY: Math.sin(angle), appearance: DEFAULT_APPEARANCE,
      equipment: i < 8 ? {} : { cape: "cape", hand2: "starter_shield" },
    };
    function render(shadow) {
      c.clearRect(0, 0, 180, 180);
      c.__shadowSilhouette = shadow;
      c.save();
      c.translate(90, 130);
      c.scale(2, 2);
      drawPlayer(c, actor, i * .12);
      c.restore();
      return c.getImageData(0, 0, 180, 180).data;
    }
    const visible = render(false), shadow = render(true);
    if (!visible.some(Boolean) || visible.some((v, j) => j % 4 === 3 && v !== shadow[j]))
      throw Error("Shadow silhouette mismatch at pose " + i);
  }
  return 16;
}

async function checkCemeteryEdges() {
  const { paintCemeteryProp, drawCemeteryContacts } = await import("./src/cemetery-lighting.mjs");
  const { drawGraveyardProp } = await import("./src/graveyard-art.mjs");
  const { applyWorldCamera } = await import("./src/render-settings.mjs");
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 180;
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  pen.imageSmoothingEnabled = false;
  const props = ["grave_briar", "gravestone", "leafless_tree", "cemetery_gate", "mausoleum"].flatMap(
    (kind, i) => [-500, -165, 0, 165, 500].map(x => ({
      kind, graveyard: true, x: x + 12 * i, y: i * 56 - 88, rootY: i * 56 - 80,
      size: 110, width: 120, height: 106, variant: 1, seed: 2,
    })),
  );
  let matches = 0;
  for (const zoom of [.42, .85, 1, 2]) for (const moon of [false, true]) {
    const camera = { x: 12.4, y: 10.6, zoom };
    const view = {
      left: camera.x - 160 / zoom, right: camera.x + 160 / zoom,
      top: camera.y - 90 / zoom, bottom: camera.y + 90 / zoom,
    };
    const sky = { x: .8, y: .6, strength: .8, moon, dark: +moon };
    function render(bounds) {
      pen.clearRect(0, 0, 320, 180);
      pen.save();
      applyWorldCamera(pen, camera, 320, 180);
      drawCemeteryContacts(pen, props, bounds);
      for (const p of props) paintCemeteryProp(pen, p, { sources: [] }, sky, null,
        c => drawGraveyardProp(c, p, 1), bounds);
      pen.restore();
      return pen.getImageData(0, 0, 320, 180).data;
    }
    const first = render(), reference = render(), actual = render(view);
    if (!reference.some(Boolean) || reference.some((v, i) => v !== actual[i])) {
      const differences = a => reference.reduce((n,v,i) => n + (v !== a[i]), 0);
      throw Error("Cemetery edge mismatch " + JSON.stringify({ zoom, moon, repeat: differences(first), changed: differences(actual) }));
    }
    matches++;
  }
  return matches;
}
async function measure(foreground, live, walking, inland) {
  const raf = window.requestAnimationFrame.bind(window);
  const ctx = qaContext,
    wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let gameFrame;
  window.requestAnimationFrame = (fn) => {
    if (fn.name === "frame") {
      gameFrame = fn;
      return 0;
    }
    return live ? raf(fn) : 0;
  };
  if (live) await new Promise(raf);
  await wait(80);
  const { enterWildLands } = await import("./src/wild-lands.mjs");
  const water = await import("./src/wild-water-art.mjs");
  const g = ctx.game;
  if (inland) {
    let seed = 273;
    Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    g.random = Math.random;
    g.seed = 273;
  }
  g.players = [];
  g.addPlayer("keyboard", "Perf A");
  enterWildLands(g);
  ctx.renderer = new ctx.Renderer(
    document.getElementById("game-canvas"),
    ctx.assets,
  );
  ctx.show("play");
  ctx.paused = true;
  g.sky = { elapsed: 100 };
  const t = g.trainTest,
    r = ctx.renderer,
    summary = (a) => {
      const s = [...a].sort((a, b) => a - b);
      return {
        median:
          (s[Math.floor((s.length - 1) / 2)] + s[Math.floor(s.length / 2)]) / 2,
        mean: a.reduce((a, b) => a + b, 0) / a.length,
        p95: s[Math.ceil(s.length * 0.95) - 1],
        max: s.at(-1),
      };
    },
    rows = [];
  for (const scene of [{ name: inland ? "inland" : "rail", a: inland ? [5126, 5639] : [14924, -3270] }]) {
    for (const p of g.players) {
      delete p.trainRide;
      Object.assign(p, {
        x: scene.a[0],
        y: scene.a[1],
        ui: null,
        swimming: false,
      });
    }
    r.trainScene = null;
    console.log("BENCH started");
    const cold = performance.now();
    r.draw(g, 0.016);
    const coldMs = performance.now() - cold,
      draw = [],
      update = [],
      frames = [];
    const deadline = performance.now() + 120000;
    while (
      (!t.streamCoverage?.groundReady && !t.streamDisabled) ||
      t.streamCoverage.groundPending ||
      t.streamCoverage.propPending
    ) {
      if (performance.now() > deadline)
        throw Error(
          "Terrain streaming timeout: " + JSON.stringify(t.streamCoverage),
        );
      await wait(50);
      // Keep inland simulation time independent of worker load speed.
      if (!inland) g.update(1 / 60, {});
      r.draw(g, 1 / 60);
    }
    console.log(
      "BENCH loaded " +
        JSON.stringify([
          document.hidden,
          document.hasFocus(),
          t.streamCoverage,
        ]),
    );
    if (foreground) {
      for (let k = 0; k < 320 && !document.hasFocus(); k++) await wait(250);
      if (!document.hasFocus())
        throw Error("Foreground window did not gain focus");
    }
    let last = foreground ? await new Promise(raf) : performance.now();
    const costs = {}, timings = [];
    let unfocused = 0;
    let sim = 0,
      paint = 0,
      steps = 0,
      draws = 0;
    const updateGame = g.update.bind(g),
      drawGame = r.draw.bind(r);
    let minY = Infinity,
      maxY = -Infinity;
    if (live) {
      if (!gameFrame) throw Error("No application frame callback");
      ctx.paused = false;
      g.update = (...args) => {
        if (walking) {
          const y = steps % 120 < 60 ? 1 : -1;
          args[1] = {
            ...args[1],
            keyboard: { ...args[1]?.keyboard, x: 0, y, walkX: 0, walkY: y },
          };
        }
        const begin = performance.now();
        const result = updateGame(...args);
        minY = Math.min(minY, g.players[0].y);
        maxY = Math.max(maxY, g.players[0].y);
        sim += performance.now() - begin;
        steps++;
        return result;
      };
      r.draw = (...args) => {
        const begin = performance.now();
        const result = drawGame(...args);
        paint += performance.now() - begin;
        draws++;
        return result;
      };
    }
    const proto=WebGL2RenderingContext.prototype,original=proto.drawArraysInstanced;
    let grassDraws=0,grassInstances=0;
    if(inland)proto.drawArraysInstanced=function(mode,start,count,n){
      if(this===r.railwayGrass?.gl){grassDraws++;grassInstances+=n;}
      return original.call(this,mode,start,count,n);
    };
    for (let i = 0; i < (foreground ? 450 : 110); i++) {
      if (i % 30 === 0)
        console.log(
          "BENCH step " +
            i +
            " " +
            performance.now() +
            " " +
            document.hasFocus(),
        );
      const begin = performance.now(), previousSteps = steps;
      let start = begin;
      if (live) {
        sim = paint = 0;
        gameFrame(last);
        update.push(sim);
        draw.push(paint);
      } else {
        g.update(1 / 60, {});
        update.push(performance.now() - start);
        start = performance.now();
        r.draw(g, 1 / 60);
        draw.push(performance.now() - start);
      }
      // A hidden window can suspend RAF. This measures loop throughput, not display FPS.
      if (i >= (foreground ? 90 : 30)) {
        if (!document.hasFocus() || document.hidden) unfocused++;
        for (const [k, v] of Object.entries(t.drawCosts))
          (costs[k] ??= []).push(v);
      }
      const cpu = performance.now() - begin;
      const now = foreground
        ? await new Promise(raf)
        : await wait(1).then(() => performance.now());
      frames.push(now - last);
      if (live && i >= 90) timings.push({
        begin, cpu, frame: now - last, steps: steps - previousSteps, sim, paint,
        stages: { ...t.drawCosts }, update: { ...t.updateCosts },
      });
      last = now;
      if (i === (foreground ? 89 : 29)) {
        grassDraws=grassInstances=0;
        frames.length = draw.length = update.length = 0;
      }
    }
    if (live) {
      ctx.paused = true;
      g.update = updateGame;
      r.draw = drawGame;
      if (draws !== 450 || !steps)
        throw Error("Game loop stopped: " + JSON.stringify({ draws, steps }));
      if (walking && maxY - minY < 32) throw Error("Walk did not cross a tile");
    }
    if(inland)proto.drawArraysInstanced=original;
    if (live) window.benchmarkTimings = timings;
    const row = {
      over50: frames.filter(v => v > 50).length,
      over100: frames.filter(v => v > 100).length,
      waves:water.oceanWashStats?.(r.ctx),
      terrainMode:t.streamDisabled?"synchronous":"worker",
      verticalTravel: live ? maxY - minY : 0,
      steps,
      draws,
      unfocused,
      fps: 1000 / summary(frames).mean,
      over25: frames.filter((v) => v > 25).length,
      stages: Object.fromEntries(
        Object.entries(costs).map(([k, v]) => [k, summary(v)]),
      ),
      reflection: r.waterInteractions?.stats,
      grass: r.railwayGrass?.submittedInstances,
      grassBatch: inland ? {grassDraws,grassInstances,bytes:r.railwayGrass?.batchBytes||0} : undefined,
      coverage: { ...t.streamCoverage },
      enemies: g.enemies.length,
      gameTime: g.time,
      name: scene.name,
      pos: [g.players[0].x, g.players[0].y],
      canvas: [r.canvas?.width, r.canvas?.height],
      frames: summary(frames),
      zoom: r.camera.zoom,
      coldMs,
      draw: summary(draw),
      update: summary(update),
      floorChunks: t.wildFloorChunks?.size,
      propChunks: t.wildPropChunks?.size,
      props: t.visibleForest?.length,
    };
    rows.push(row);
    console.log("BENCH " + JSON.stringify(row));
  }
  if (foreground) {
    let start = await new Promise(raf),
      last = start;
    for (let i = 0; i < 60; i++) last = await new Promise(raf);
    console.log("BENCH idle " + 60000 / (last - start));
  }
  const inlandCapture = inland ? r.canvas.toDataURL().split(",")[1] : undefined;
  const cameraTiles = new Set();
  for (const dx of [0, 80, 160, 0]) {
    g.players[0].x = (inland ? 5126 : 14924) + dx;
    r.trainScene = null;
    r.draw(g, 1 / 60);
    cameraTiles.add(Math.floor(r.camera.x / 32));
    await wait(16);
  }
  if (cameraTiles.size < 2) throw Error("Camera did not cross a water tile");
  // Exercise the real deferred wash in isolation, including a same-tick
  // tile change and a return visit. No screenshot of the player's save.
  const { drawWildWater } = await import("./src/wild-water-art.mjs");
  const canvas = document.createElement("canvas");
  canvas.width = 192;
  canvas.height = 128;
  const pen = canvas.getContext("2d", { willReadFrequently: true });
  const area = { left: 0, top: 0, width: 192, height: 128 };
  const shore = (y) =>
    Array.from({ length: 86 }, (_, i) => [10 + 2 * i, y, 0, 1]);
  const first = shore(42),
    second = shore(72);
  function sample(tile, time) {
    const paint = drawWildWater(pen, { time }, area, {
      wet: new Path2D(),
      coastalBanks: [tile],
      freshBanks: [],
    });
    pen.clearRect(0, 0, 192, 128);
    paint();
    return canvas.toDataURL();
  }
  const original = sample(first, 0);
  if (
    sample(first, 0) !== original ||
    sample(second, 0) === original ||
    sample(first, 0) !== original ||
    sample(first, 1) === original
  )
    throw Error("Shoreline animation or tile invalidation failed");
  return {
    shorelineCheck: "passed",
    inlandCapture,
    cameraTiles: [...cameraTiles],
    rows,
    gpu: document
      .createElement("canvas")
      .getContext("webgl")
      ?.getParameter(0x1f01),
  };
}
