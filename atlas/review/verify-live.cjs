const { app, BrowserWindow } = require("electron");
const fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const dir = fs.mkdtempSync(path.join(require("os").tmpdir(), "map-live-"));
app.setPath("userData", dir);
const db = require("../../feedback/tasks.cjs").store(dir);
const { queue } = require("./queue.cjs");
const { bridge } = require("./bridge.cjs");
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
app
  .whenReady()
  .then(async () => {
    const q = queue(db);
    const server = bridge(q, 0, "test");
    await require("node:events").once(server, "listening");
    for (const file of [
      "app.js",
      "index.html",
      "style.css",
      "sync.js",
      "data.js",
    ])
      fs.writeFileSync(
        path.join(dir, file),
        fs
          .readFileSync(path.join(__dirname, file), "utf8")
          .replace("127.0.0.1:47822", "127.0.0.1:" + server.address().port),
      );
    fs.writeFileSync(
      path.join(dir, "connection.js"),
      'window.reviewKey="test"',
    );
    fs.cpSync(path.join(__dirname, "images"), path.join(dir, "images"), {
      recursive: true,
    });
    const win = new BrowserWindow({
      show: false,
      width: 1250,
      height: 900,
      webPreferences: { offscreen: true },
    });
    const wc = win.webContents;
    wc.setAudioMuted(true);
    const run = (expr) => wc.executeJavaScript(expr);
    const load = () => win.loadFile(path.join(dir, "index.html"));
    const until = async (expr) => {
      for (let n = 0; n < 60; n++) {
        if (await run(expr)) return;
        await wait(100);
      }
      throw Error(expr + " " + (await run("$('live').textContent")));
    };
    console.log(dir);
    await load();
    await until("connected");
    await run(
      "localStorage.setItem(key,JSON.stringify({'WL-01':'fix','WL-02':'dismiss','WL-03':'fix'}))",
    );
    await load();
    await until("connected&&Object.keys(tasks).length===2");
    await run("document.querySelector('[data-view=all]').click()");
    assert.equal(db.read().bugs.length, 2);
    assert(
      db
        .read()
        .bugs.every((b) => b.evidence[0].dataUrl.startsWith("data:image/png")),
    );
    await run("document.querySelectorAll('.yes')[2].click()");
    await until("tasks['WL-03'].phase==='withdrawn'");
    const update = (id, status, phase) =>
      db.change((data) => {
        const b = data.bugs.find((b) => b.diagnostics.finding === id);
        b.status = status;
        b.diagnostics.phase = phase;
      });
    update("WL-01", "in-progress");
    await until("tasks['WL-01'].status==='in-progress'");
    await run(
      "document.querySelectorAll('article')[3].querySelector('.yes').click()",
    );
    await until("!!tasks['WL-04']");

    update("WL-01", "ready-for-test");
    await until("tasks['WL-01'].status==='ready-for-test'");
    assert(await run("matches(items[0],'test')&&!matches(items[0],'done')&&!matches(items[0],'fix')"));
    await run("document.querySelector('.photo').click()");
    await until("$('detail').querySelector('img').naturalWidth===720 && $('detail').querySelector('img').src.endsWith('after/WL-01.png')");
    await run("$('detail').querySelector('.compare button').click()");
    await until("$('detail').querySelector('.original').naturalWidth===720 && $('detail').querySelector('.original').src.endsWith('images/WL-01.png') && $('detail').querySelector('input').value==='100'");
    assert(await run("(()=>{const d=$('detail'),r=d.querySelector('input');r.value=50;r.oninput();const [a,b]=d.querySelectorAll('img');return d.querySelector('.split') && a.width===b.width && a.height===b.height && getComputedStyle(b).clipPath.includes('50%')})()"));
    await run("$('close').click()");
    await run("document.querySelector('[data-action=verify]').click()");
    await until("tasks['WL-01'].status==='verified'");
    update("WL-04", "in-progress");
    await until("tasks['WL-04'].status==='in-progress'");
    update("WL-04", "in-progress", "blocked");
    await until("tasks['WL-04'].phase==='blocked'");
    await load();
    await until("connected");
    assert.equal(db.read().bugs.length, 3);

    assert.equal(await run("votes['WL-02']"), "dismiss");
    await run("document.querySelector('[data-view=done]').click()");
    assert.equal(await run("document.querySelectorAll('article').length"),1);
    await run("document.querySelector('[data-view=batch]').click()");
    const fresh = require("./data.js").filter(i=>i.batch===5&&!i.props&&!i.room);
    assert.equal(fresh.length,50);
    assert.equal(await run("document.querySelectorAll('article .yes').length"),fresh.length);
    assert(fresh.length>0);
    await run("document.querySelector('article .yes').click()");
    await until("!!tasks['"+fresh[0].id+"']");
    const report=db.read().bugs.find(b=>b.diagnostics.finding===fresh[0].id);
    assert.equal(report.diagnostics.atlas,"Wild Lands Atlas DfHTA1");
    assert.equal(report.status,"assigned-to-codex");
    assert.equal(db.read().bugs.length,4);
    await run("document.querySelector('[data-view=props]').click()");
    const props=require("./data.js").filter(i=>i.batch===5&&i.props);
    assert.equal(props.length,30);
    assert.equal(await run("document.querySelectorAll('article').length"),props.length);
    await run("document.querySelector('article .no').click()");
    assert.equal(await run("document.querySelectorAll('article').length"),props.length-1);
    await run("document.querySelector('[data-view=dismiss]').click()");
    assert.equal(await run("document.querySelectorAll('article').length"),2);
    await run("document.querySelector('[data-view=indoor]').click(); document.querySelector('article .yes').click()");
    await until("!!tasks['WL-166']");
    const indoor=db.read().bugs.find(b=>b.diagnostics.finding==="WL-166");
    assert.equal(indoor.diagnostics.atlas,"Indoor Atlas I3t0pz / castle-greyhaven-1");
    assert.equal(indoor.status,"assigned-to-codex");
    assert.equal(await run("document.querySelectorAll('article').length"),49);
    await run("document.querySelector('[data-view=props]').click(); document.querySelector('article .yes').click()");
    await until("!!tasks['WL-217']");
    assert.equal(db.read().bugs.find(b=>b.diagnostics.finding==="WL-217").diagnostics.atlas,"Indoor Atlas I3t0pz / castle-greyhaven-1");
    assert.equal(await run("document.querySelectorAll('article').length"),28);
    assert.throws(() => q.change(["WL-99999"], "approve"));
    await wait(400);
    fs.writeFileSync(
      path.join(dir, "check.png"),
      (await wc.capturePage()).toPNG(),
    );
    console.log("PASS");
    server.close();
    app.quit();
  })
  .catch((e) => {
    console.error(e);
    app.exit(1);
  });
