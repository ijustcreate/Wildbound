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
const out = path.join(root, 'test-output/case-walk', process.env.WILDBOUND_REPORT || 'source');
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
const {SCOOBY_CASES}=await import('./src/scooby-case-layout.mjs');
const {scoobyCaseActors,tickScoobyTunnel,drawScoobyCaseStatus}=await import('./src/scooby-tunnel-cases.mjs');
const {drawScoobyCaseScene}=await import('./src/scooby-case-art.mjs');
const {triggerDiscovery}=await import('./src/case-discoveries.mjs');
const {enterWildLands}=await import('./src/wild-lands.mjs');
const {trainPrompt}=await import('./src/train-test.mjs');
const assets=new Assets();await assets.load();
const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Review');
g.persist=()=>{};g.onSound=()=>{};g.openingBoard=false;g.spriteLibrary=assets.library;
enterWildLands(g,{persistent:true});g.trainTest.preparing=false;
const {scoobyCase,scoobyCaseBlocked}=await import('./src/scooby-case-layout.mjs');
const {SCOOBY_PAW_LAYOUT:hub}=await import('./src/scooby-paw-layout.mjs');
const {enterShackTunnel}=await import('./src/hogwarts-travel.mjs');
const {ensureScoobyPet,activeScoobyPet}=await import('./src/scooby-pet.mjs');
const {npcDialogueView}=await import('./src/npc-quests.mjs');
const {MYSTERY_MACHINE_KEY}=await import('./src/mystery-machine-items.mjs');
const {count}=await import('./src/items.mjs');
const {scoobyCaseStage:stage}=await import('./src/scooby-tunnel-cases.mjs');
const canvas=document.createElement('canvas'),renderer=new Renderer(canvas,assets),shots={};
const log=[],room=()=>scoobyCase(g.trainTest.design.activeRoom);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const check=(ok,msg)=>{if(!ok)throw Error(msg);};
const tick=(input={})=>g.update(.05,{keyboard:input});
function wait(seconds){for(let i=0;i<seconds*20;i++)tick();}
function point(a){return [a.x,a.y].map(Math.round).join(',');}
// Flood the floor at walking clearance, then steer with analog game inputs.
function route(goal){
 const r=room();
 if(!r)return [goal];
 const queue=[{x:p.x,y:p.y}],seen=new Set();
 let best=queue[0];
 for(const a of queue){
  if(dist(a,goal)<dist(best,goal))best=a;
  if(dist(best,goal)<7)break;
  for(const dx of [-9,0,9])for(const dy of [-9,0,9]){
   const x=a.x+dx,y=a.y+dy,k=Math.round(x)+','+Math.round(y);
   if(seen.has(k))continue;
   seen.add(k);
   if(!scoobyCaseBlocked(r.layer,x,y,14))queue.push({x,y,prev:a});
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
 const x=hub.platform.world.x,y=hub.platform.world.y-38;
 renderer.camera={x,y,zoom};
 const bounds={left:x-w/2/zoom,right:x+w/2/zoom,top:y-h/2/zoom,bottom:y+h/2/zoom};
 c.save();c.translate(w/2,h/2);c.scale(zoom,zoom);c.translate(-x,-y);
 drawHogwartsScene(renderer,g,w,h,bounds,[p],trainPrompt);drawHogwartsMap(renderer,g,w,h);
 shots['paw-'+name]=canvas.toDataURL();
}
function render(name){
 const r=room();if(!r)return;
 const w=canvas.width=960,h=canvas.height=596,c=renderer.ctx;
 renderer.camera={x:p.x,y:p.y-40,zoom:1.5};
 c.save();c.translate(w/2,h/2);c.scale(1.5,1.5);c.translate(-p.x,40-p.y);
 drawScoobyCaseScene(renderer,g,w,h,r.bounds,[p],scoobyCaseActors(g),trainPrompt);
 drawScoobyCaseStatus(c,g,w,h);
 if(name)shots[r.layer+'-'+name]=canvas.toDataURL();
}
function use(goal,reach){
 walk(goal,reach);
 const prompt=trainPrompt(g,p);
 check(prompt,'No prompt at '+point(goal));
 tick({interact:true});tick();render();
 log.push(Math.round(g.time)+' '+prompt+' / '+(p.ui?.shop||g.trainTest.notice));
}
function choose(action){
 const choices=npcDialogueView(g,p)?.choices||[];
 const index=choices.findIndex(c=>c.action===action);
 check(index>=0,'Missing '+action+' in '+choices.map(c=>c.action));
 g.inventoryAction(p,'choice:'+index);tick();
}
const site=id=>room().sites.find(s=>s.id==='museum-'+id);
function visit(id){use(site(id));}
function search(id){
 visit(id);
 for(let f=0;f<245&&!stage(g).rescue?.[id];f++)tick();
 check(stage(g).rescue?.[id],'Missed scent '+id);
 log.push(g.trainTest.notice);
}
function staff(id){visit(id);choose('courage-pack');choose('close');}
try{
 check(enterShackTunnel(g,p),'No tunnel');

 // Start at the paw chamber with an active companion. No case flags or inventory grants.
 Object.assign(p,hub.returnStand.world);
 wait(.5);chamber('absent');
 (p.npcQuests??={}).scoobyPet={active:true};
 ensureScoobyPet(g,p);chamber('start');
 if(!p.npcQuests.scoobyTunnel?.attuned)use(hub.platform.world);
 wait(2);chamber('first');
 check(p.npcQuests.scoobyTunnel.attuned,'Paw not lit');
 if(!p.ui)use(hub.platform.world);
 check(p.ui?.scoobyMystery==='paw-board','No case selector');
 choose('gate:2');check(!room()&&p.ui?.notice,'Early unlock');choose('close');
 chamber('wide',1.15);chamber('small',1,460,300);
 for(const [i,main] of Object.values(SCOOBY_CASES).entries()){
  if(i===1){
   use(hub.platform.world);check(p.ui?.index===1,'Wrong next gate');choose('gate:1');
  }else use(hub.doors[i].approach.world);
  wait(.5);
  check(room()?.id===main.id,'Door locked');
  use(main.friends.fred);choose('briefing');
  for(const clue of main.clues){
   use(clue);
   for(let f=0;f<245&&!stage(g).clues.includes(clue.id);f++)tick();
   check(stage(g).clues.includes(clue.id),'Missing clue '+clue.id);
   wait(.8);
  }
  use(main.friends.velma);choose('question');choose('deduce');
  visit('plan');render('plan');visit('plan');
  if(!i){
   visit('outside');staff('gardener');search('trail');visit('inside');visit('up');
   visit('mirror');visit('false');search('closet');staff('historian');
   visit('roof');staff('keeper');search('brake');visit('bell');wait(2.5);render('ride');
   visit('ride');check(room().id===main.id&&!room().annex,'Carriage did not return');
  }else{
   for(let n=1;n<=3;n++){
    visit('next');staff('staff'+n);
    const beat=room().beat;
    search(beat[0]);
    visit('cue'+(1-beat[5]));wait(.8);render('miss');
    check(!stage(g).rescue[beat[0]+'Done'],'Wrong cue won');
    visit('cue'+beat[5]);wait(2);render('reveal');
    check(stage(g).rescue[beat[0]+'Done'],'Missing reveal');
   }
   visit('next');
  }
  use(main.friends.fred);choose('prepare');use(main.trap);
  if(!i){walk(main.clues[0],22);wait(5);}
  else for(const n of i===1?[2,1]:[1,2,0]){
   if(stage(g).stage==='reveal')break;
   use(main.clues[n],26);
  }
  check(stage(g).stage==='reveal','Chase '+stage(g).stage);
  wait(1.3);render('capture');use(main.trap);render('solved');
  check(stage(g).claimed,'No prize');wait(1);
  use(main.exit);wait(.6);
  check(!room(),'Exit failed');chamber('return'+i);
 }
 check(count(p,MYSTERY_MACHINE_KEY)===1,'Missing keys');
 use(hub.platform.world);check(npcDialogueView(g,p).choices.slice(0,3).every(c=>c.label.includes('Solved')),'Incomplete board');choose('close');
 return {ok:true,log,shots};
}catch(e){return {ok:false,log,shots,error:e.stack,layer:g.trainTest.design.activeRoom,hero:point(p),pet:point(activeScoobyPet(p)??{}),hp:p.hp,notice:g.trainTest.notice};}
})()`);
for(const [key,url] of Object.entries(result.shots||{}))fs.writeFileSync(path.join(out,key+'.png'),Buffer.from(url.split(',')[1],'base64'));
delete result.shots;
fs.writeFileSync(path.join(out,'walk.json'),JSON.stringify(result,null,2));
console.log(JSON.stringify({...result,log:result.log.slice(-6)}));
if(!result.ok||errors.length)throw Error(errors.join('\n')||'Walk failed');
} catch(e){console.error(e.stack);app.exit(1);return;}
clearTimeout(deadline);window.destroy();app.quit();
});