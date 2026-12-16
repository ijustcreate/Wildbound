const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
if (!process.versions.electron) {
  const env = {...process.env};
  delete env.ELECTRON_RUN_AS_NODE;
  const result = require('node:child_process').spawnSync(
    path.join(root, 'node_modules/electron/dist/electron.exe'), [__filename, '--mute-audio'],
    {cwd: root, env, encoding: 'utf8', timeout: 600000}
  );
  process.stdout.write(result.stdout || '');
  process.stderr.write(result.stderr || '');
  process.exit(result.status ?? 1);
}

const {app, BrowserWindow} = require('electron');
const appRoot = path.resolve(process.env.WILDBOUND_VERIFY_APP || root);
const out = path.join(root, 'test-output/tunnel', process.env.WILDBOUND_REPORT || 'source');
fs.mkdirSync(out, {recursive: true});
app.setPath('userData', fs.mkdtempSync(path.join(out, 'profile-')));
app.commandLine.appendSwitch('mute-audio');
const deadline = setTimeout(() => app.exit(1), 590000);
app.whenReady().then(async () => {
  const window = new BrowserWindow({show: false, width: 1080, height: 480,
    webPreferences: {backgroundThrottling: false}});
  const errors = [];
  window.webContents.setAudioMuted(true);
  window.webContents.on('console-message', event => { if (event.level === 'error') errors.push(event.message); });
  try {
    const review=path.join(out,'review.html'); fs.writeFileSync(review,'<base href='+JSON.stringify(require('node:url').pathToFileURL(appRoot+path.sep).href)+'>'); await window.loadFile(review);

    const result = await window.webContents.executeJavaScript(`(async () => {
      window.requestAnimationFrame = () => 0;
const {Game}=await import('./src/core.mjs'),{Assets}=await import('./src/assets.mjs'),{Renderer}=await import('./src/render.mjs');
const {enterWildLands}=await import('./src/wild-lands.mjs');
const {trainPrompt}=await import('./src/train-test.mjs');
const assets=new Assets();await assets.load();
const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Review');
g.persist=()=>{};g.onSound=()=>{};g.openingBoard=false;g.spriteLibrary=assets.library;
enterWildLands(g,{persistent:true});g.trainTest.preparing=false;
const {SCOOBY_PAW_LAYOUT:hub}=await import('./src/scooby-paw-layout.mjs');
const {enterShackTunnel}=await import('./src/hogwarts-travel.mjs');
const {count}=await import('./src/items.mjs');
const canvas=document.createElement('canvas'),renderer=new Renderer(canvas,assets),shots={};
const log=[];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const tick=(input={})=>g.update(.05,{keyboard:input});
function wait(seconds){for(let i=0;i<seconds*20;i++)tick();}
function point(a){return [a.x,a.y].map(Math.round).join(',');}
// Flood the floor at walking clearance, then steer with analog game inputs.
function route(goal){
 if(g.trainTest.design.activeRoom!==hub.room)return [goal];
 const queue=[{x:p.x,y:p.y}],seen=new Set();
 let best=queue[0];
 for(const a of queue){
  if(dist(a,goal)<dist(best,goal))best=a;
  if(dist(best,goal)<7)break;
  for(const dx of [-9,0,9])for(const dy of [-9,0,9]){
   const x=a.x+dx,y=a.y+dy,k=Math.round(x)+','+Math.round(y);
   if(seen.has(k))continue;
   seen.add(k);
   if(hogwartsTunnelWalkable(x-origin.x,y-origin.y,21))queue.push({x,y,prev:a});
  }
 }
 const path=[goal];
 for(let a=best;a.prev;a=a.prev)path.push(a);
 return path.reverse();
}
function walk(goal,reach=16){
 const path=route(goal);
 for(let frame=0;frame<360&&dist(p,goal)>reach;frame++){
  while(path.length>1&&dist(path[0],p)<8)path.shift();
  const a=path[0],d=Math.max(8,dist(a,p));
  tick({x:(a.x-p.x)/d,y:(a.y-p.y)/d});
  if(p.ui)throw Error('Unexpected menu '+p.ui.shop);
 }
 check(dist(p,goal)<=reach,'Walk stalled on way to '+point(goal)+' via '+point(path[0]));
 tick();
}
const {drawHogwartsScene,drawHogwartsMap}=await import('./src/hogwarts-scene.mjs');
function chamber(name,zoom=2,w=976,h=636){
 const c=renderer.ctx;
 canvas.width=w;canvas.height=h;
 const {x,y}=focus;
 renderer.camera={x,y,zoom};
 const bounds={left:x-w/2/zoom,right:x+w/2/zoom,top:y-h/2/zoom,bottom:y+h/2/zoom};
 c.save();c.translate(w/2,h/2);c.scale(zoom,zoom);c.translate(-x,-y);
 drawHogwartsScene(renderer,g,w,h,bounds,[p],trainPrompt);drawHogwartsMap(renderer,g,w,h);
 shots[name]=canvas.toDataURL();
}
const {hogwartsTunnelWalkable}=await import('./src/hogwarts-tunnel.mjs');
const {HOGWARTS_ORIGIN:origin,hogwartsWorldPoint}=await import('./src/hogwarts-coordinates.mjs');
const world=(x,y)=>hogwartsWorldPoint({x:(x-144)*1.5,y:y*1.5});
let focus;
try{
 check(enterShackTunnel(g,p),'No tunnel');
 wait(.5);
 focus=world(1152,360);chamber('overview',.56,1700,620);
 for(const [x,y,name] of [[316,298,'shack'],[540,380,'fork'],[929,520,'bridge'],[1088,196,'roots'],[1540,210,'library'],[1510,525,'rails'],[1994,379,'castle']]){
  focus=world(x,y);
  chamber(name,1.68,880,490);
 }
 const use=()=>{log.push(trainPrompt(g,p));tick({interact:true});tick();wait(.7);};
 const inspect=(x,y,id)=>{
  focus=world(x,y);walk(focus,32);use();chamber(id);
  check(p.npcQuests?.keeperTrail?.[id],id+' failed');
 };
 walk(world(581,386),32);use();
 walk(world(614,222));check(trainPrompt(g,p).includes('PAW'),'No paw prompt');
 walk(world(490,550));inspect(917,498,'bell');
 walk(world(1155,485));inspect(1360,561,'cart');wait(3);
 walk(world(1579,608));walk(world(1672,598),32);use();wait(3);check(!p.npcQuests.keeperTrail.east,'cart return');
 walk(world(2076,309));use();check(g.trainTest.design.activeRoom==='hogwarts-floor-2','castle exit');
 const {hogwartsMap}=await import('./src/hogwarts-layout.mjs');
 const statue=hogwartsMap('hogwarts-floor-2').ports.find(s=>s.id==='statue');
 walk(hogwartsWorldPoint(statue),35);use();check(g.trainTest.design.activeRoom===hub.room,'castle return');
 walk(world(1670,597));walk(world(1150,470));inspect(1546,154,'stars');
 inspect(1064,181,'pool');walk(world(764,275));walk(world(614,222));
 const {SCOOBY_SNACK}=await import('./src/scooby-pet.mjs');
 const snacks=count(p,SCOOBY_SNACK);
 focus=world(581,386);walk(focus,32);use();chamber('reward');use();
 check(count(p,SCOOBY_SNACK)===snacks+5,'incorrect reward');
 walk(world(279,232));use();check(!g.trainTest.design.activeRoom,'shack exit');
 return {ok:true,log,shots};
}catch(e){return {ok:false,log,shots,error:e.stack,layer:g.trainTest.design.activeRoom,hero:point(p),hp:p.hp,notice:g.trainTest.notice};}
})()`);
for(const [key,url] of Object.entries(result.shots||{}))fs.writeFileSync(path.join(out,key+'.png'),Buffer.from(url.split(',')[1],'base64'));
delete result.shots;
fs.writeFileSync(path.join(out,'walk.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify({...result,log:result.log.slice(-6)}));
if(!result.ok||errors.length)throw Error(errors.join('\n')||'Walk failed');
} catch(e){console.error(e.stack);app.exit(1);return;}
clearTimeout(deadline);window.destroy();app.quit();
});
