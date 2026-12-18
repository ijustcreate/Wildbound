const { app, BrowserWindow } = require("electron");
const fs = require("fs"),
  path = require("path"),
  assert = require("assert");
const dir = fs.mkdtempSync(
  path.join(require("os").tmpdir(), "wild-map-check-"),
);
app.setPath("userData", dir);
app
  .whenReady()
  .then(async () => {
    const win = new BrowserWindow({
      show: false,
      webPreferences: { offscreen: true, backgroundThrottling: false },
      width: 1240,
      height: 900,
      useContentSize: true,
    });
    const wc = win.webContents;
    wc.setAudioMuted(true);
    wc.on('render-process-gone',(_,info)=>{console.error(info);app.exit(1);});
    const run = (expr) => wc.executeJavaScript(expr);
    const load = () => win.loadFile(path.join(__dirname, "index.html"),{query:{offline:"test"}});
    const snap = async (name) => {
      await new Promise((r) => setTimeout(r, 650));
      fs.writeFileSync(
        path.join(dir, name + ".png"),
        (await wc.capturePage()).toPNG(),
      );
    };
    console.log(dir);
    console.log("Loading review"); await load();
    assert.equal(await run("document.querySelectorAll('article').length"),30);
    await snap("batch");
    await run("document.querySelector('[data-view=ui]').click()");
    assert.equal(await run("document.querySelectorAll('article .ui-focus').length"),42);
    await snap("ui");
    assert.equal(await run("document.querySelectorAll('article .photo span:last-child').length"),42);
    await run("$('kind').value='Potential bug';render()");
    assert.equal(await run("document.querySelectorAll('article').length"),6);
    await run("$('kind').value='';render()");

    await run("document.querySelector('article .photo').click(); $('locate').click()");
    await run("$('detail').querySelector('img').decode()");
    assert(await run("$('detail').querySelector('img').naturalWidth>720"));
    await run("$('back').click(); $('detail').closest('dialog').close(); document.querySelector('[data-view=batch]').click()");

    assert(await run(`(async()=>{
      for(const i of items.filter(i=>!i.room && !i.ui && i.batch===latestRound)){
        area(i.s,i);
        const img=document.querySelector(".scene img");
        await img.decode();
        if(!img.src.endsWith("/"+i.s+".jpg")||document.querySelector(".pin.focus").dataset.id!==i.id)return false;
      }
      modal.close();
      return true;
    })()`));
    await run("document.querySelector('[data-view=indoor]').click()");
    assert.equal(await run("document.querySelectorAll('article').length"),9);
    await snap("rooms");
    assert.equal(await run("items.filter(i=>i.zone).length"),10);
    await run("document.querySelector('[data-view=layout]').click()");
    assert.equal(await run("document.querySelectorAll('article .suggestion').length"),8);
    await snap("layout");
    assert(await run(`(()=>{
      const item=items.find(i=>i.id==='WL-251');
      const later={...item,id:'WL-999',batch:9};
      votes[item.id]='dismiss';render();
      const skipped=!matches(later,'open') && matches(later,'all') && matches(items.find(i=>i.id==='WL-252'),'open');
      delete votes[item.id];render();
      return skipped && matches(later,'open');
    })()`));
    await run("document.querySelector('[data-view=indoor]').click()");
    await run("$('map').click();document.querySelector('.room-index button').click();document.querySelector('.pin').click();$('close').click()");
    win.setContentSize(390,820);
    await snap("room-mobile");
    assert(await run("document.body.scrollWidth<=innerWidth"));
    win.setContentSize(1240,900);
    console.log("Checking rooms"); assert(await run(`(async()=>{
      const decoded=new Set();
      for(const i of items.filter(i=>i.room)){
        inspect(i);
        $("locate").click();
        const img=document.querySelector(".scene img");
        if(!decoded.has(i.s)){
          await new Promise(resolve=>setTimeout(resolve,0));
          if(!img.complete)await new Promise((resolve,reject)=>{
            img.onload=resolve;img.onerror=()=>reject(Error(img.src));
          });
          if(!img.naturalWidth)throw Error(img.src);
          decoded.add(i.s);
        }
        if(!img.src.endsWith(i.s+".png")||document.querySelector(".pin.focus").dataset.id!==i.id)return false;
      }
      $("filter").click();
      return document.querySelectorAll("article").length===items.filter(i=>i.s===$("sections").value).length;
    })()`));
    console.log("Loading review"); await load();
    await run("document.querySelector('[data-view=all]').click()");
    await run(`(async()=>{
      await new Promise(requestAnimationFrame);
      for(const image of document.images){
        try { await image.decode(); }
        catch(e){ throw new Error(image.src+" "+e.message); }
      }
    })()`);
    assert.equal(await run("document.querySelectorAll('article').length"), require('./data.js').length);
    assert(
      await run("Array.from(document.images).every(i=>i.naturalWidth===720)"),
    );
    await snap("desktop");
    assert.equal(await run("document.querySelectorAll('article .compare').length"),315);
    assert(await run(`Array.from(document.querySelectorAll('article .compare')).every(c=>{
      const [a,b]=c.previousElementSibling.querySelectorAll('img');
      c.querySelector('button').click();
      const original=c.querySelector('input').value==='100';
      c.querySelector('button').click();
      return original && c.querySelector('input').value==='0' && a.src.includes('/after/') && !b.src.includes('/after/') &&
        a.naturalWidth===720 && b.naturalWidth===720 && a.naturalHeight===432 && b.naturalHeight===432;
    })`));
    await run(
      "document.querySelector('.yes').click();document.querySelectorAll('.no')[1].click()",
    );
    console.log("Loading review"); await load();
    await run("document.querySelector('[data-view=all]').click()");
    assert.equal(await run("document.querySelectorAll('.active').length"), 2);
    await run("document.querySelector('[data-view=fix]').click()");
    assert.equal(await run("document.querySelectorAll('article').length"), 1);
    const download = new Promise((resolve, reject) =>
      wc.session.once("will-download", (_, d) => {
        const file = path.join(dir, "fix.json");
        d.setSavePath(file);
        d.once("done", (_, state) =>
          state === "completed"
            ? resolve(JSON.parse(fs.readFileSync(file)))
            : reject(Error(state)),
        );
      }),
    );
    await run("$('export').click()");
    assert.deepEqual(
      (await download).fix.map((i) => i.id),
      ["WL-01"],
    );
    assert(
      await run(
        "Object.defineProperty(navigator,'clipboard',{value:undefined});$('request').click();document.querySelector('textarea').value.endsWith('WL-01.')",
      ),
    );
    await run("$('close').click()");
    await run(
      "document.querySelector('.photo').click();$('locate').click();document.querySelector('.pin').click();$('locate').click();$('filter').click()",
    );
    assert.equal(await run("$('sections').value"), "8");
    assert(
      await run(
        "Promise.all(areas.concat('map').map(s=>new Promise(r=>{let a=new Image();a.onload=()=>r(true);a.onerror=()=>r(false);a.src='images/'+s+(s==='map'?'.png':'.jpg')}))).then(a=>a.every(Boolean))",
      ),
    );
    await run("$('map').click()");
    assert.equal(
      await run("document.querySelectorAll('.scene button').length"),
      25,
    );
    await snap("overview");
    await run("document.querySelectorAll('.scene button')[22].click()");
    await snap("pins");
    await run(
      "$('close').click();$('sections').value='';$('tags').value='Water';render();document.querySelector('.yes').click();$('undo').click()",
    );
    assert(
      await run(
        "Array.from(document.querySelectorAll('.photo span:last-child')).every(s=>s.textContent==='Water') && document.querySelectorAll('article').length>0 && !document.querySelector('.active')",
      ),
    );
    win.setContentSize(390, 820);
    await snap("mobile");
    assert(await run("document.body.scrollWidth<=innerWidth"));
    await run("document.querySelector('[data-view=ui]').click(); document.querySelector('article .no').click()");
    assert.equal(await run("document.querySelectorAll('article').length"),41);
    await run("$('undo').click()");
    assert.equal(await run("document.querySelectorAll('article').length"),42);
    await snap("ui-mobile");
    assert(await run("document.body.scrollWidth<=innerWidth"));
    console.log("PASS");
    app.quit();
  })
  .catch((e) => {
    console.error(e);
    app.exit(1);
  });
