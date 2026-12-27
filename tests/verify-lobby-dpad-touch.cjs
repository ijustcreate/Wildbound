// Real touch regression on the actual lobby TV route with Playwright + Chromium CDP.
// Chromium touch emulation is not a physical iPhone or Safari hardware test.
// Run: node tests/verify-lobby-dpad-touch.cjs (optional QA_CHROMIUM executable).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const { chromium, devices } = require('playwright');
const root = path.resolve(__dirname, '..');
const mime = {'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg','.woff':'font/woff','.woff2':'font/woff2'};
const audio = /\.(wav|mp3|ogg|flac|m4a|aac|mid|midi|opus|aif|aiff|oga|weba|wma)(\?|$)|\/assets\/(music|sfx|audio)\//i;
const server = http.createServer(async(req,res)=>{
  try {
    const rel = decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/, '') || 'index.html';
    const file = path.resolve(root,rel);
    if (!file.startsWith(root + path.sep) || audio.test(req.url)) {res.writeHead(404);res.end();return;}
    const data=await fsp.readFile(file);
    res.writeHead(200, {'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(data);
  } catch {res.writeHead(404);res.end();}
});
const checks = [], errors = [];
const check=(name,ok,detail)=>{checks.push({name,ok:!!ok,detail});assert.ok(ok,name+' '+JSON.stringify(detail||''));console.log('PASS',name)};
(async()=>{
 let browser;
 try {
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
  browser=await chromium.launch({headless:true,executablePath:process.env.QA_CHROMIUM||undefined,args:['--mute-audio']});
  const context=await browser.newContext({...devices['iPhone 13'],viewport:{width:390,height:844},hasTouch:true});
  await context.route('**/*',r=>audio.test(r.request().url())?r.abort():r.continue());
  if(process.env.QA_BASELINE_TOUCH)await context.route('**/src/touch-controls.mjs',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(process.env.QA_BASELINE_TOUCH,'utf8')}));
  const page=await context.newPage();
  page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message);});
  await page.addInitScript(()=>{for(const prefix of ['', 'wildbound-current:']) {
    localStorage.setItem(prefix+'wildbound-sound','off');
    localStorage.setItem(prefix+'wildbound-music-volume','0');
    localStorage.setItem(prefix+'wildbound-touch-controls','on');
  }});
  await page.goto('http://127.0.0.1:'+server.address().port+'/index.html?tools=1',{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(()=>window.wildboundPolishTest?.playableLobby&&document.querySelector('#loading')?.classList.contains('done'),null,{timeout:120000});
  await page.locator('[data-start-touch]').tap();
  await page.waitForTimeout(350);
  // Position a throwaway player beside the physical controller; actual
  // interact input (not direct method invocation) then enters the TV.
  await page.evaluate(()=>{
    const a=wildboundPolishTest,g=a.game,p=g.players[0]||g.addPlayer('keyboard','Touch QA');
    a.profiles.assign(p,a.profiles.create('Touch QA'));
    const l=a.playableLobby;l.sync();const m=l.state.members.get(p.id);m.spawned=true;l.close(p);
    Object.assign(m,{x:723,y:234,held:{},panel:null});
    const actor=l.practice.players.find(x=>x.id===p.id);if(actor)Object.assign(actor,{x:723,y:234,groundHeight:0,jumpHeight:0});
    l.draw();a.updateHud();
  });
  await page.waitForTimeout(300);
  const client=await context.newCDPSession(page);
  const send=(type,touchPoints=[])=>client.send('Input.dispatchTouchEvent',{type,touchPoints});
  const center=async selector=>{const r=await page.locator(selector).boundingBox();assert.ok(r,selector);return {x:r.x+r.width/2,y:r.y+r.height/2};};
  const point=(p,id=1)=>({...p,id,radiusX:5,radiusY:5,force:1});
  const press=async selector=>{const p=await center(selector);await send('touchStart',[point(p)]);await page.waitForTimeout(150);await send('touchEnd');};
  const state=()=>page.evaluate(()=>{
    const a=wildboundPolishTest,p=a.game.players[0],i=a.inputFrame().keyboard||{},t=a.playableLobby.television.players.get(p.id);
    return {active:!!i.touchArcade,dirs:[i.tvUp?1:0,i.tvLeft?1:0,i.tvRight?1:0,i.tvDown?1:0],held:[...document.querySelectorAll('.touch-arcade [data-held]')].map(e=>e.dataset.touchAction),
      jump:!!i.tvA,attack:!!i.tvX,x:t?.x??null,vx:t?.vx??null,joined:!!t,walkX:i.walkX??0};
  });
  const expectDirections=async(name,expected,held=[])=>{
    const s=await state();
    check(name,JSON.stringify(s.dirs)===JSON.stringify(expected)&&JSON.stringify(s.held.sort())===JSON.stringify(held.sort()),s);
    return s;
  };
  await press('.touch-actions [data-touch-action="interact"]');
  await page.waitForFunction(()=>document.querySelector('.touch-controls')?.classList.contains('touch-arcade-active'),null,{timeout:12000});
  await page.waitForTimeout(450);
  check('actual lobby TV joined via touch and D-pad slides up',(await state()).joined&&(await state()).active);
  const dpad=page.locator('.touch-arcade'),g=await dpad.boundingBox();
  check('original four-arrow 132 by 132 pixel layout',Math.abs(g.width-132)<1&&Math.abs(g.height-132)<1&&await dpad.locator('button').count()===4,g);
  const cell=(col,row)=>({x:g.x+g.width*(col+.5)/3,y:g.y+g.height*(row+.5)/3});
  const up=cell(1,0),left=cell(0,1),right=cell(2,1),down=cell(1,2),middle=cell(1,1),upperRight=cell(2,0);
  await send('touchStart',[point(up)]);
  await page.waitForTimeout(230);
  await expectDirections('hold up: no re-tap required',[1,0,0,0],['tvup']);
  await send('touchMove',[point(right)]);await page.waitForTimeout(150);
  let afterRight=await expectDirections('same held thumb slides from up to right',[0,0,1,0],['tvright']);
  await page.waitForTimeout(120);
  check('right direction moves actual TV avatar',(await state()).x>afterRight.x,{before:afterRight.x,after:(await state()).x});
  await send('touchMove',[point(upperRight)]);await page.waitForTimeout(70);
  await expectDirections('diagonal presses adjacent arrows together',[1,0,1,0],['tvup','tvright']);
  await send('touchMove',[point(middle)]);await page.waitForTimeout(70);
  await expectDirections('center clears both directions without lifting',[0,0,0,0],[]);
  await send('touchMove',[point(left)]);await page.waitForTimeout(130);
  await expectDirections('slide through center into left',[0,1,0,0],['tvleft']);
  check('left drives actual TV avatar backwards',(await state()).vx<0,await state());
  await send('touchMove',[point(down)]);await page.waitForTimeout(100);
  await expectDirections('slide to down',[0,0,0,1],['tvdown']);
  await send('touchMove',[point({x:g.x+g.width+32,y:g.y+g.height/2})]);await page.waitForTimeout(100);
  await expectDirections('leaving the cross is neutral, captured finger can return',[0,0,0,0],[]);
  await send('touchMove',[point(right)]);await page.waitForTimeout(100);
  await expectDirections('return into cross with same finger',[0,0,1,0],['tvright']);
  await send('touchEnd');await page.waitForTimeout(50);
  await expectDirections('release after slide leaves no stale pulse',[0,0,0,0],[]);
  // Real simultaneous two-finger gesture. Same directional contact can glide
  // while the separate jump finger remains held.
  const jump=await center('.touch-actions [data-touch-action="jump"]');
  await send('touchStart',[point(right,1),point(jump,2)]);await page.waitForTimeout(150);
  check('simultaneous right and jump', (await state()).dirs[2]===1&&(await state()).jump,await state());
  await send('touchMove',[point(left,1),point(jump,2)]);await page.waitForTimeout(100);
  check('slide across whilst separate finger still holds jump',(await state()).dirs[1]===1&&(await state()).jump,await state());
  await send('touchCancel');await page.waitForTimeout(100);
  await expectDirections('touch cancellation clears D-pad',[0,0,0,0],[]);
  check('touch cancellation also clears separately held jump',!(await state()).jump,await state());
  await send('touchStart',[point(left)]);await send('touchEnd');await page.waitForTimeout(150);
  await expectDirections('ordinary stationary tap returns to neutral',[0,0,0,0],[]);
  await page.keyboard.down('ArrowRight');await page.waitForTimeout(100);
  check('keyboard arrow still routes to TV',(await state()).dirs[2]===1,await state());
  await page.keyboard.up('ArrowRight');
  // Native app context reset while touch is down: leave the TV by opening
  // settings and verify the held button is cleared before the finger lifts.
  await send('touchStart',[point(up)]);await page.waitForTimeout(100);
  await page.evaluate(()=>wildboundPolishTest.pause(undefined,'keyboard'));await page.waitForTimeout(150);
  check('pausing clears held touch visual',!(await page.locator('.touch-arcade [data-held]').count()));
  await send('touchEnd');
  check('no renderer exceptions',errors.length===0,errors);
 }catch(e){console.error(e);process.exitCode=1}
 finally {console.log(JSON.stringify({passed:checks.filter(x=>x.ok).length,total:checks.length,checks,errors}));await browser?.close();server.close();}
})();
