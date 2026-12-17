const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {webkit, devices} = require(path.join(process.env.LOCALAPPDATA, 'Temp/wildbound-playwright/playwright/driver/package'));
const root = path.resolve(process.argv[2]);
const out = path.resolve('test-output/mobile-landing');
fs.mkdirSync(out, {recursive:true});
const server = http.createServer((req,res) => {
  const file = path.resolve(root, '.' + new URL(req.url, 'http://localhost').pathname.replace(/\/$/, '/index.html'));
  if (!file.startsWith(root + path.sep)) return res.writeHead(403).end();
  fs.readFile(file, (error,data) => {
    if (error) return res.writeHead(404).end();
    res.setHeader('Content-Type', {'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.png':'image/png','.json':'application/json','.webmanifest':'application/manifest+json'}[path.extname(file)] || 'application/octet-stream');
    res.end(data);
  });
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const browser = await webkit.launch();
  const report=[];
  try {
    const context=await browser.newContext({...devices['iPhone 13'],viewport:{width:390,height:844}});
    await context.addInitScript(()=>{
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(Audio)Audio.prototype.resume=()=>Promise.resolve();
      const play=HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play=function(){this.muted=true;return play.call(this);};
    });
    const page=await context.newPage(),errors=[];
    page.on('pageerror', e=>errors.push(e.message));
    await page.goto('http://127.0.0.1:'+server.address().port, {waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>document.querySelector('#loading')?.classList.contains('done'), null, {timeout:120000});
    if(process.argv.includes('--controller')){
      page.on('pageerror',error=>console.error(error.message));
      await page.locator('[data-start-touch]').waitFor({state:'visible'});
      const connect=async mode=>page.evaluate(mode=>{
        const pad=window.testPad={id:'Pro Controller Extended Gamepad',index:2,connected:true,
          axes:[0,0,0,0],mapping:'standard',buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
        Object.defineProperty(navigator,'getGamepads',{value:()=>[null,null,pad,null]});
        const index=mode==='switch'?9:0;
        pad.buttons[index]={pressed:true,value:1};
        if(mode==='quick'){
          dispatchEvent(Object.assign(new Event('gamepadconnected'),{gamepad:pad}));
          pad.buttons[index]={pressed:false,value:0};
        }
      },mode);
      for(const mode of ['poll','quick','switch','coop']){
        if(mode!=='poll'){
          await page.reload({waitUntil:'domcontentloaded'});
          await page.locator('[data-start-touch]').waitFor({state:'visible',timeout:120000});
        }
        if(mode==='switch'||mode==='coop'){
          await page.locator('[data-start-touch]').click();
          await page.locator('.lobby-player-panel[data-owner-device="keyboard"]').waitFor();
        }
        await connect(mode);
        await page.locator('.lobby-player-panel[data-owner-device="pad:2"]').waitFor({timeout:10000});
        await page.evaluate(()=>window.testPad.buttons.forEach(b=>{b.pressed=false;b.value=0;}));
        assert.equal(await page.locator('.lobby-player-panel').count(),mode==='coop'?2:1);
        // Release the join gesture, then use printed B to confirm New character.
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
        await page.evaluate(()=>window.testPad.buttons[1]={pressed:true,value:1});
        await page.locator('.lobby-player-panel[data-owner-device="pad:2"] .choice-new').waitFor({state:'detached',timeout:5000});
        await page.locator('.lobby-player-panel[data-owner-device="pad:2"]:not(.character-select)').waitFor({timeout:5000});
        console.log('Passed',mode);
      }
      assert.deepEqual(errors,[]);
      console.log('iPhone WebKit controller join passed');
      return;
    }
    assert.equal(await page.evaluate(async()=> (await (await fetch('wildbound.webmanifest')).json()).orientation),'any');
    for(const [width,height] of [[390,844],[844,390],[390,844],[320,568],[768,1024]]) {
      await page.setViewportSize({width,height});
      // Windows WebKit changes innerWidth/innerHeight without emitting resize.
      // Deliver the event explicitly; physical device rotation remains a hardware check.
      await page.evaluate(()=>window.dispatchEvent(new Event('resize')));
      await page.waitForFunction(h=>document.documentElement.style.getPropertyValue('--mobile-viewport-height')===h+'px',height);
      await page.waitForFunction(()=>{const i=document.querySelector('.landing-scene img');return i.complete&&i.naturalWidth>0;});
      await page.locator('[data-start-touch]').waitFor({state:'visible'});
      const state=await page.evaluate(()=>{
        const rect=e=>{const {x,y,width,height}=e.getBoundingClientRect();return {x,y,width,height};};
        return {viewport:[innerWidth,innerHeight,visualViewport?.height],mobileHeight:document.documentElement.style.getPropertyValue('--mobile-viewport-height'),lobby:rect(document.querySelector('#lobby')),world:rect(document.querySelector('.lobby-world')),image:document.querySelector('.landing-scene img').currentSrc,scene:rect(document.querySelector('.landing-scene')),buttons:[...document.querySelectorAll('.landing-touch button')].map(rect),scroll:document.documentElement.scrollWidth>innerWidth};
      });
      assert.equal(state.image.includes('mobile-v1'),height>width);
      assert.equal(state.scroll,false);
      for(const b of state.buttons){assert.ok(b.height>=44);assert.ok(b.x>=0&&b.y>=0&&b.x+b.width<=width+1&&b.y+b.height<=height+1,JSON.stringify(state));}
      await page.screenshot({path:path.join(out,`${width}-${height}.png`)});
      if(height>width)assert.ok(Math.abs(state.scene.height-height)<2,JSON.stringify(state));
      report.push({width,height,...state});
    }
    await page.setViewportSize({width:390,height:844});
    await page.evaluate(()=>window.dispatchEvent(new Event('resize')));
    await page.locator('[data-input-settings]').click();
    await page.locator('dialog[open]').waitFor();
    await page.evaluate(()=>document.querySelector('dialog[open]').close());
    await page.locator('[data-start-touch]').click();
    await page.locator('.lobby-landing').waitFor({state:'hidden'});
    for(const [width,height] of [[844,390],[390,844]]) {
      await page.setViewportSize({width,height});
      await page.evaluate(()=>window.dispatchEvent(new Event('resize')));
      await page.waitForFunction(h=>Math.abs(document.querySelector('#lobby').getBoundingClientRect().height-h)<2,height);
      assert.equal(await page.locator('.lobby-landing').isVisible(),false);
      assert.equal(await page.evaluate(()=>!!window.wildboundBoot.error),false);
      await page.screenshot({path:path.join(out,`joined-${width}.png`)});
    }
    assert.deepEqual(errors,[]);
    fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({passed:true,manifestOrientation:'any',resizeEvent:'explicit simulation for Windows WebKit',physicalIPhoneVerified:false,settings:true,touchJoin:true,rotationAfterJoin:true,layouts:report,errors},null,2));
    console.log('Passed: five layouts, portrait-landscape-portrait rotation, settings, touch entry, rotation after joining, unrestricted manifest.');
  } finally {await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
