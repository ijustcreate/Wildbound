const { app, BrowserWindow } = require("electron"),
  fs = require("node:fs"),
  path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, "../dist/Atlas");
app.setPath(
  "userData",
  fs.mkdtempSync(path.join(require("node:os").tmpdir(), "atlas-test-")),
);
app.commandLine.appendSwitch("mute-audio");
app
  .whenReady()
  .then(async () => {
    const win = new BrowserWindow({
      show: false,
      width: 1240,
      height: 850,
      webPreferences: { backgroundThrottling: false },
    });
    const wc = win.webContents;
    wc.setAudioMuted(true);
    const run = (s) => wc.executeJavaScript(s);
    const open = async (hash) => {
      await win.loadURL("about:blank");
      await win.loadFile(path.join(root, "index.html"), { hash });
    };
    await open("court");
    assert.equal(await run("map.id"), "court");
    const exercise = async () => {
      const check = (ok, what) => {
        if (!ok) throw Error(what);
      };
      await mini.decode();
      check(
        document.querySelectorAll("[role=tab]").length === maps.length,
        "tab count",
      );
      let old = z;
      $("#plus").click();
      check(z > old, "zoom");
      $("#fit").click();
      const fire = (type, x, y) => {
        let r = canvas.getBoundingClientRect();
        canvas.dispatchEvent(
          new PointerEvent(type, {
            clientX: r.left + x,
            clientY: r.top + y,
            pointerId: 1,
          }),
        );
      };
      canvas.setPointerCapture = () => {};
      for (let kind of ["pin", "area"]) {
        $("[data-tool=" + kind + "]").click();
        fire("pointerdown", W / 2, H / 2);
        fire("pointermove", W / 2 + 60, H / 2 + 75);
        fire("pointerup", W / 2 + 60, H / 2 + 75);
        check(dialog.open, kind);
        $("#label").value = kind;
        $("form").requestSubmit();
        await new Promise((r) => setTimeout(r, 120));
      }
      check(local().length === 2 && local()[1].w > 0, "area");
      $("#void").click();
      check(!local().length, "isolation");
      $("#court").click();
      check(local().length === 2, "return");
      $("#actual").click();
      check(z === 1, "native pixels");
      fire("pointerdown", 100, 100);
      let start = cx;
      fire("pointermove", 150, 130);
      fire("pointerup", 150, 130);
      check(cx === start - 50, "pan");
      $("#fit").click();
      return maps.length;
    };
    console.log("Controls OK", await run("(" + exercise + ")()"));
    await open("shadow");
    await open("court");
    assert.equal(await run("local().length"), 2);
    await run("edit(local()[0]);$('#remove').click()");
    assert.equal(await run("local().length"), 1);
    console.log("Reload and delete OK");
    const shot = async (name) => {
      await run(
        "new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))",
      );
      await run("Promise.all([...tiles.values()].map(t=>t.decode()))");
      await run(
        "new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))",
      );
      await new Promise((r) => setTimeout(r, 300));
      fs.writeFileSync(
        path.join(root, name + ".png"),
        (await wc.capturePage()).toPNG(),
      );
    };
    await run(
      "$('#layers').click();document.querySelector('[data-layer=Homes]').click();document.querySelector('[data-layer=terrain]').click();mini.decode()",
    );
    assert(await run("layer.Homes&&folder==='court-terrain'"));
    await shot("review-terrain");
    await run("$('#game').click();$('#layers').click();mini.decode()");
    assert(await run("!layer.terrain&&z===1&&folder==='court'"));
    await run("$('#fit').click()");
    await shot("review-court");
    console.log("Layer switch and walking zoom OK");
    if (!process.argv.includes("--partial")) {
      for (let m of require("./atlas-maps.json")) {
        const file = path.join(root, m.id + ".png"),
          fd = fs.openSync(file, "r"),
          buf = Buffer.alloc(24);
        fs.readSync(fd, buf, 0, 24, 0);
        assert.equal(buf.readUInt32BE(16), m.w);
        assert.equal(buf.readUInt32BE(20), m.h);
        fs.readSync(fd, buf, 0, 12, fs.statSync(file).size - 12);
        assert.equal(buf.toString("ascii", 4, 8), "IEND");
        fs.closeSync(fd);
        for (let x = 0; x < m.w; x += 2048)
          for (let y = 0; y < m.h; y += 2048)
            for (let p of ["", "m"])
              assert(
                fs.existsSync(
                  path.join(root, "raw", m.id, p + x + "-" + y + ".png"),
                ),
              );
        assert(
          await run(
            "document.getElementById(" +
              JSON.stringify(m.id) +
              ").click();mini.decode().then(()=>mini.naturalWidth>0)",
          ),
        );
      }
      await open("wild");
      await run("mini.decode()");
      await shot("review-wild");
      await run(
        "$('#layers').click();document.querySelector('[data-layer=rail]').click();document.querySelector('[data-layer=Stations]').click();document.querySelector('[data-layer=Landmarks]').click()",
      );
      await shot("review-labels");
      await run(
        "$('#layers').click();document.querySelector('[data-layer=terrain]').click();mini.decode()",
      );
      assert(await run("folder==='wild-terrain'&&layer.rail&&layer.Stations"));
      await run("$('#game').click();mini.decode()");
      await shot("review-game");
      await run("$('#actual').click()");
      await new Promise((r) => setTimeout(r, 400));
      assert(
        await run(
          "Promise.all([...tiles.values()].map(t=>t.decode())).then(()=>tiles.size>0)",
        ),
      );
      win.setSize(410, 640);
      await open("void");
      await shot("review-small");
      console.log(
        "All tabs, previews, tiles, print dimensions and PNG endings OK",
      );
    }
    app.exit(0);
  })
  .catch((e) => {
    console.error(e);
    app.exit(1);
  });
