if (!process.versions.electron) {
  const path = require("node:path"),
    root = path.resolve(__dirname, "..");
  const env = { ...process.env };
  delete env.ELECTRON_RUN_AS_NODE;
  const result = require("node:child_process").spawnSync(
    path.join(root, "node_modules/electron/dist/electron.exe"),
    [__filename, "--mute-audio", ...process.argv.slice(2)],
    { cwd: root, env, encoding: "utf8", timeout: 180000 },
  );
  process.stdout.write(result.stdout || "");
  process.stderr.write(result.stderr || "");
  if (result.error) console.error(result.error);
  process.exit(result.status ?? 1);
}
const { app, BrowserWindow } = require("electron"),
  fs = require("fs"),
  path = require("path");
const root = path.resolve(__dirname, ".."),
  out = path.join(
    root,
    "test-output/dreadmane-lion",
    process.env.DREADMANE_REVIEW || "current",
  );
fs.mkdirSync(out, { recursive: true });
app.disableHardwareAcceleration();
app.setPath("userData", fs.mkdtempSync(path.join(out, "render-profile-")));
app.whenReady().then(async () => {
  const w = new BrowserWindow({
    show: false,
    width: 1500,
    height: 980,
    webPreferences: { offscreen: true },
  });
  w.webContents.setAudioMuted(true);
  try {
    await w.loadFile(path.join(root, "index.html"));
    await w.webContents.executeJavaScript("window.wildboundBoot.ready");
    const clips = await w.webContents.executeJavaScript(`(async()=>{
      window.requestAnimationFrame=()=>0;
      const motion=await import('./src/dreadmane-lion-motion.mjs');
      const {directionVector,poseAt,projectPoint}=await import('./src/player-motion.mjs');
      const canvas=document.createElement('canvas');canvas.width=1760;canvas.height=1200;
      const c=canvas.getContext('2d');
      const overview=document.createElement('canvas');overview.width=1760;overview.height=1400;
      const overviewPen=overview.getContext('2d');let reviewRow=0;
      window.lionOverview=()=>overview.toDataURL().split(',')[1];
      window.renderLionSheet=name=>{
        c.fillStyle='#294242';c.fillRect(0,0,canvas.width,canvas.height);c.imageSmoothingEnabled=false;
        const clip=motion.dreadmaneLionMotion.clips[name];
        for(let d=0;d<8;d++)for(let sample=0;sample<6;sample++){
          const frame=(clip.length-1)*sample/5,x=d*220+110,y=sample*200+110;
          const [faceX,faceY]=directionVector(d);
          const pose=poseAt(motion.dreadmaneLionMotion,name,frame),points=Object.values(pose).map(v=>projectPoint(v,d));
          const cx=(Math.min(...points.map(p=>p.x))+Math.max(...points.map(p=>p.x)))/2,cy=(Math.min(...points.map(p=>p.y))+Math.max(...points.map(p=>p.y)))/2;
          c.fillStyle='#96b0a8';c.font='12px sans-serif';c.fillText(name+' '+['S','SW','W','NW','N','NE','E','SE'][d]+' '+frame.toFixed(1),x-100,y-90);
          c.save();c.translate(x-Math.round(cx)*2,y-Math.round(cy)*2);c.scale(2,2);
          motion.drawDreadmaneLion(c,{faceX,faceY,animationAction:name,playerFrame:frame},0,undefined,pose);c.restore();
        }
        overviewPen.drawImage(canvas,0,400,1760,200,0,(reviewRow++%7)*200,1760,200);
        return canvas.toDataURL().split(',')[1];
      };
      return Object.keys(motion.dreadmaneLionMotion.clips);
    })()`);
    const selected = process.argv.includes("--quick")
      ? clips.filter((name) =>
          [
            "idle",
            "run",
            "claw_left",
            "roar",
            "death",
            "sleep",
            "pounce",
          ].includes(name),
        )
      : clips;
    for (const [i, name] of selected.entries()) {
      const png = await w.webContents.executeJavaScript(
        `window.renderLionSheet(${JSON.stringify(name)})`,
      );
      fs.writeFileSync(
        path.join(out, name + ".png"),
        Buffer.from(png, "base64"),
      );
      if (i % 7 === 6) {
        const png = await w.webContents.executeJavaScript(
          "window.lionOverview()",
        );
        fs.writeFileSync(
          path.join(out, `overview-${Math.floor(i / 7) + 1}.png`),
          Buffer.from(png, "base64"),
        );
      }
    }
    console.log(
      `Rendered ${selected.length} Dreadmane sheets: eight facings, six phases each.`,
    );
    app.exit(0);
  } catch (error) {
    console.error(error);
    app.exit(1);
  }
});
