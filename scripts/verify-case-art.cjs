const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..');
if (!process.versions.electron) {
  const env = {...process.env};
  delete env.ELECTRON_RUN_AS_NODE;
  const result = require('node:child_process').spawnSync(
    path.join(root, 'node_modules/electron/dist/electron.exe'), [__filename, '--mute-audio'],
    {cwd: root, env, encoding: 'utf8', timeout: 180000}
  );
  process.stdout.write(result.stdout || '');
  process.stderr.write(result.stderr || '');
  process.exit(result.status ?? 1);
}

const {app, BrowserWindow} = require('electron');
const appRoot = path.resolve(process.env.WILDBOUND_VERIFY_APP || root);
const out = path.join(root, 'test-output/case-art', process.env.WILDBOUND_REPORT || 'source');
fs.mkdirSync(out, {recursive: true});
app.setPath('userData', fs.mkdtempSync(path.join(out, 'profile-')));
app.commandLine.appendSwitch('mute-audio');
const deadline = setTimeout(() => app.exit(1), 170000);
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
const canvas=document.createElement('canvas'),r=new Renderer(canvas,assets),images={};
const sheet=document.createElement('canvas');sheet.width=1120;sheet.height=3*164;
const sc=sheet.getContext('2d');sc.imageSmoothingEnabled=false;
let row=0;
for(const room of Object.values(SCOOBY_CASES)){
 g.trainTest.design.activeRoom=room.id;g.enemies=[];
 const state={stage:'search',clues:[]};
 p.npcQuests={scoobyTunnel:{cases:{[room.id]:state}}};
 Object.assign(p,{x:room.trap.x-66,y:room.trap.y+35});
 g.trainTest.noticeUntil=0;
 function paint(z,key){
  g.time=g.trainTest.time;
  const w=canvas.width=z===1?880:620,h=canvas.height=z===1?580:360;
  const c=r.ctx;c.fillStyle='#161820';c.fillRect(0,0,w,h);
  r.camera={x:z===1?room.origin.x+440:room.trap.x,y:z===1?room.origin.y+290:room.trap.y,zoom:z};
  c.save();c.translate(w/2,h/2);c.scale(z,z);c.translate(-r.camera.x,-r.camera.y);
  drawScoobyCaseScene(r,g,w,h,room.bounds,[p],scoobyCaseActors(g),trainPrompt);
  drawScoobyCaseStatus(c,g,w,h);
  if(key)images[room.theme+key]=canvas.toDataURL();
 }
 paint(1,'-search');
 for(const clue of room.clues){
  triggerDiscovery(state,clue.id,g.trainTest.time);
  g.trainTest.time+=1;
  paint(1,'-'+clue.id);
  g.trainTest.time+=4;
 }
 state.stage='chase';state.clues=room.clues.map(c=>c.id);
 tickScoobyTunnel(g);
 const boss=g.enemies.find(e=>e.scoobyCaseBoss===room.id);
 paint(1,'-chase');paint(2,'-detail');
 const sample=(i)=>sc.drawImage(canvas,240,25,140,164,i*140,row*164,140,164);
 const frames=new Set();
 for(let i=0;i<=32;i++){
  g.trainTest.time=i/8;
  Object.assign(boss,{moving:true,step:i*Math.PI/8,faceX:i<16?0:-1,faceY:i<16?1:0,state:i>=24?'windup':'hunt'});
  paint(2);
  if([0,4,14,19,26].includes(i))sample([0,4,14,19,26].indexOf(i));
  const data=r.ctx.getImageData(267,85,86,90).data;
  let hash=0;
  for(let j=0;j<data.length;j+=4)hash=Math.imul(hash,31)+data[j]|0;
  frames.add(hash);
 }
 if(frames.size<8)throw Error(room.theme+' static chase');
 boss.hp=0;tickScoobyTunnel(g);
 if(state.stage!=='reveal')throw Error('Missing reveal');
 for(let i=0;i<=10;i++){
  g.trainTest.time=4+i/10;paint(2,i===10?'-caught':null);
 }
 sample(5);
 state.stage='solved';
 const poses=new Set();
 for(let i=0;i<=32;i++){
  g.trainTest.time=i/8;paint(2,i===0?'-solved':null);
  if(i===0||i===7)sample(i===0?6:7);
  const crop=r.ctx.getImageData(290,88,40,60).data;
  let hash=0;
  for(let j=0;j<crop.length;j+=4)hash=Math.imul(hash,31)+crop[j]|0;
  poses.add(hash);
 }
 if(poses.size<2)throw Error(room.theme+' static culprit');
 row++;
}
images.cast=sheet.toDataURL();

const {caseRooms}=await import('./src/scooby-case-layout.mjs');
const {interactScoobyTunnel}=await import('./src/scooby-tunnel-cases.mjs');
const {ensureScoobyPet}=await import('./src/scooby-pet.mjs');
g.enemies=[];g.trainTest.notice='';g.trainTest.noticeUntil=0;
for(const room of Object.values(caseRooms)){
 g.trainTest.design.activeRoom=room.layer;
 const state={stage:'theory',clues:[],rescue:{trail:true,closet:true,bell:true,decoy:true}};
 p.npcQuests={scoobyPet:{active:true},scoobyTunnel:{cases:{[room.id]:state}}};
 const map=room.sites.find(s=>s.id==='museum-plan');
 Object.assign(p,{x:map.x,y:map.y});
 ensureScoobyPet(g,p);
 if(p.scoobyPet)Object.assign(p.scoobyPet,{x:p.x+34,y:p.y});
 function shot(name,w,h){
  canvas.width=w;canvas.height=h;
  r.camera={x:room.origin.x+440,y:room.origin.y+290,zoom:1};
  const c=r.ctx;c.save();c.translate(-room.origin.x,-room.origin.y);
  drawScoobyCaseScene(r,g,w,h,room.bounds,[p],scoobyCaseActors(g),trainPrompt);
  drawScoobyCaseStatus(c,g,w,h);images[name]=canvas.toDataURL();
 }
 if(room.beat){
  const key=room.beat[0];
  state.rescue=Object.fromEntries(room.route.beats.slice(0,room.stop-1).map(([id])=>[id+'Done',true]));state.rescue[key]=true;
  shot(room.layer+'-before',880,580);
  const {tryCue}=await import('./src/case-circuits.mjs');
  tryCue(g,room,state.rescue,room.sites.find(s=>s.cue===room.beat[5]),()=>{});
  g.trainTest.time+=.82;shot(room.layer+'-moving',880,580);
  g.trainTest.time+=2;
  const site=room.sites.find(s=>s.pet);
  const point={x:p.x,y:p.y},pet=p.scoobyPet;
  Object.assign(p,{x:site.x+15,y:site.y+6});
  if(pet)Object.assign(pet,{x:site.x-18,y:site.y});
  const w=canvas.width=700,h=canvas.height=420,c=r.ctx;
  r.camera={x:site.x,y:site.y-30,zoom:2};
  c.save();c.translate(w/2,h/2);c.scale(2,2);c.translate(-r.camera.x,-r.camera.y);
  drawScoobyCaseScene(r,g,w,h,room.bounds,[p],scoobyCaseActors(g),trainPrompt);
  images[room.layer+'-detail']=canvas.toDataURL();
  Object.assign(p,point);
  if(pet)Object.assign(pet,{x:p.x+34,y:p.y});

 }
 shot(room.layer,880,580);
 if(room.route&&!room.stop){
  interactScoobyTunnel(g,p);shot(room.theme+'-chart',1200,880);
  interactScoobyTunnel(g,p);
 }
 if(room.layer==='museum-archive'){
  interactScoobyTunnel(g,p);shot('blueprint',1440,1056);
  interactScoobyTunnel(g,p);
  state.rescue={trail:true};
  Object.assign(p,{x:room.origin.x+197,y:room.origin.y+194});
  if(p.scoobyPet)Object.assign(p.scoobyPet,{x:p.x-34,y:p.y});
  const w=canvas.width=620,h=canvas.height=360,c=r.ctx;
  r.camera={x:p.x+17,y:p.y-25,zoom:2};
  c.save();c.translate(w/2,h/2);c.scale(2,2);c.translate(-r.camera.x,-r.camera.y);
  drawScoobyCaseScene(r,g,w,h,room.bounds,[p],scoobyCaseActors(g),trainPrompt);
  images.closets=canvas.toDataURL();
 }
}
return images;
})()`);
for(const [name,url] of Object.entries(result))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(url.split(',')[1],'base64'));
if(errors.length)throw Error(errors.join('\n'));
console.log('Rendered '+Object.keys(result).length+' review images in '+out);
} catch(e){console.error(e.stack);app.exit(1);return;}
clearTimeout(deadline);window.destroy();app.quit();
});
