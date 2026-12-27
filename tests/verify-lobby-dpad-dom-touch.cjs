// Trusted CDP mobile touch events test the actual mounted D-pad JS/CSS.
// This is a focused browser fixture, not the entire lobby startup or iPhone hardware.
// Run: QA_CHROMIUM=/path/to/chromium node tests/verify-lobby-dpad-dom-touch.cjs
const {chromium,devices}=require('playwright'); const fs=require('node:fs'); const http=require('node:http'); const assert=require('node:assert/strict'); const path=require('node:path');
const root=path.resolve(__dirname,'..');
const html='<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/touch-controls.css"><style>body{margin:0;background:#182e25;min-height:100vh}</style></head><body><div id="settings"><select><option value="on">On</option><option value="auto">Auto</option></select></div><script type="module" src="/fixture.mjs"></script></body></html>';
const fixture=`import {mountTouchControls} from '/src/touch-controls.mjs';
localStorage.setItem('wildbound-touch-controls','on');
const controls=mountTouchControls({option:document.querySelector('#settings'),join(){},pause(){},settings(){}});
let mode=true;let playing=true;
function read(){return controls.read({screen:'lobby',playing,canJoin:false,arcade:mode},performance.now())}
window.qa={read,mode:(next)=>{mode=next;read()},playing:(next)=>{playing=next;read()}};
read();`;
const server=http.createServer((req,res)=>{let name=new URL(req.url,'http://localhost').pathname;try{
if(name==='/'){res.setHeader('Content-Type','text/html');return res.end(html)}
if(name==='/fixture.mjs'){res.setHeader('Content-Type','text/javascript');return res.end(fixture)}
if(!['/src/touch-controls.css','/src/touch-controls.mjs'].includes(name)){res.writeHead(404);return res.end()}
res.setHeader('Content-Type', name.endsWith('.css')?'text/css':'text/javascript');res.end(fs.readFileSync(path.join(root,name)));
}catch(e){res.writeHead(404);res.end()}});
(async()=>{
let b; const tests=[];const check=(name,ok,detail)=>{tests.push({name,ok:!!ok,detail});assert.ok(ok,name+': '+JSON.stringify(detail));console.log('PASS',name)}
try{
await new Promise(r=>server.listen(0,'127.0.0.1',r));
b=await chromium.launch({executablePath:process.env.QA_CHROMIUM,headless:true,args:['--mute-audio','--no-sandbox','--disable-gpu']});
const ctx=await b.newContext({...devices['iPhone 13'],hasTouch:true,viewport:{width:390,height:844}});
const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(String(e)));
await p.goto('http://127.0.0.1:'+server.address().port+'/');await p.waitForFunction(()=>window.qa);await p.waitForTimeout(450);
const c=await ctx.newCDPSession(p);const send=(type,touchPoints=[])=>c.send('Input.dispatchTouchEvent',{type,touchPoints});
const box=await p.locator('.touch-arcade').boundingBox();const pt=(col,row,id=1)=>({x:box.x+(col+.5)*box.width/3,y:box.y+(row+.5)*box.height/3,id,force:1,radiusX:5,radiusY:5});
const snap=()=>p.evaluate(()=>{const s=qa.read();return {dirs:['Up','Left','Right','Down'].filter(d=>s['tv'+d]),jump:s.tvA,held:[...document.querySelectorAll('.touch-arcade [data-held]')].map(e=>e.dataset.touchAction),active:s.touchArcade}});
const expect=async(name,dirs)=>{await p.waitForFunction(expected=>{const s=qa.read();return JSON.stringify(['Up','Left','Right','Down'].filter(d=>s['tv'+d]))===JSON.stringify(expected)},dirs,{timeout:2500});const s=await snap();check(name,JSON.stringify(s.dirs)===JSON.stringify(dirs)&&JSON.stringify(s.held)===JSON.stringify(dirs.map(d=>'tv'+d.toLowerCase())),s)};
await send('touchStart',[pt(1,0)]);await p.waitForTimeout(120);await expect('trusted held up',['Up']);
await send('touchMove',[pt(2,1)]);await expect('same contact glides right',['Right']);
await send('touchMove',[pt(2,0)]);await expect('corner is adjacent diagonal',['Up','Right']);
await send('touchMove',[pt(1,1)]);await expect('center is neutral',[]);
await send('touchMove',[pt(0,1)]);await expect('same contact glides left',['Left']);
await send('touchMove',[pt(1,2)]);await expect('same contact glides down',['Down']);
await send('touchMove',[pt(4,1)]);await expect('outside is neutral',[]);
await send('touchMove',[pt(2,1)]);await expect('same captured contact returns',['Right']);
await send('touchEnd');await expect('release clears without stale pulse',[]);
const j=await p.locator('.touch-actions [data-touch-action="jump"]').boundingBox();
const jpt={x:j.x+j.width/2,y:j.y+j.height/2,id:2,force:1,radiusX:5,radiusY:5};
await send('touchStart',[pt(2,1,1),jpt]);await p.waitForTimeout(100);let s=await snap();check('simultaneous trusted direction and jump',s.dirs.includes('Right')&&s.jump,s);
await send('touchMove',[pt(0,1,1),jpt]);await p.waitForTimeout(120);s=await snap();check('other touch stays held while direction changes',s.dirs.includes('Left')&&s.jump,s);
await send('touchCancel');await p.waitForTimeout(80);await expect('touchcancel clears direction',[]);check('touchcancel clears action',!(await snap()).jump,await snap());
await send('touchStart',[pt(1,0)]);await p.evaluate(()=>qa.mode(false));await p.evaluate(()=>qa.mode(true));await expect('context transition clears captured touch',[]);await send('touchEnd');
await send('touchStart',[pt(1,0)]);await send('touchEnd');await p.waitForTimeout(150);await expect('quick ordinary tap releases',[]);
check('no browser errors',errors.length===0,errors);
}catch(e){console.error(e);process.exitCode=1}finally{console.log(JSON.stringify(tests));await b?.close();server.close();}
})();
