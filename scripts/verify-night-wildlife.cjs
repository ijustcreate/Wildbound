const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:160000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-night-wildlife-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1100,height:720,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),145000);
 try{
  await win.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('wildboundBoot.ready');
  const data=await win.webContents.executeJavaScript('('+verify.toString()+')()');
  const out=path.join(root,'test-output','night-wildlife',process.env.WILDBOUND_TEST_LABEL||'source');fs.mkdirSync(out,{recursive:true});
  for(const [name,image] of Object.entries(data.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(image.split(',')[1],'base64'));delete data.images;
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({data,errors},null,2));console.log(JSON.stringify({data,errors}));clearTimeout(timer);app.exit(errors.length||data.pixelFailures.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs');
 const {creatures}=await import('./src/definitions.mjs'),{tickWildBiomeSpawns,wildBiomeTargets}=await import('./src/wild-biome-spawns.mjs');
 const {MERLOCK_CAMPS}=await import('./src/wild-merlock-camps.mjs');
 const {nightWildDamage}=await import('./src/night-wildlife.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Night Watch'),assets=wildboundPolishTest.assets;
 g.phase='play';g.persist=g.onSound=()=>{};enterWildLands(g,{persistent:true});g.openingBoard=false;g.trainTest.preparing=false;g.trainTest.streamDisabled=true;g.spriteLibrary=assets.library;
 const r=new Renderer(document.getElementById('game-canvas'),assets);wildboundPolishTest.game=g;wildboundPolishTest.renderer=r;wildboundPolishTest.show('play');r.setDynamicShadows(false);
 const checks=[],pixelFailures=[],ok=(v,m)=>{if(!v)throw Error(m);checks.push(m)},images={};
 const kinds=['wolf','forest_fox','fox','boar','snake','spider','baby_spider','tarantula','beetle','bat','tiger','monkey','scorpion','arctic_fox','crab','crocodile','white_lion','shore_goblin'];
 // Native cached Animator route, deliberately identical action/pose and size before/after twilight.
 const sheet=document.createElement('canvas');sheet.width=8*100;sheet.height=kinds.length*2*96;const out=sheet.getContext('2d');
 const samples=[];r.animator.liveHeadwearGame=g;
 function sample(kind,d,night){
  const e={id:kinds.indexOf(kind)+900,kind,skin:kind,sprite:kind==='baby_spider'?'spider':kind,hp:60,maxHp:60,damage:10,speed:40,state:'idle',moving:false,x:50,y:76,faceX:Math.sin(d*Math.PI/4),faceY:Math.cos(d*Math.PI/4),step:0,animationAction:'idle',playerFrame:0,faction:'enemy'};
  g.configureCreature(e,false);g.sky.elapsed=night?320:120;
  const c=document.createElement('canvas');c.width=100;c.height=96;const ctx=c.getContext('2d');
  r.animator.draw(ctx,e,0,48);
  const bytes=ctx.getImageData(0,0,100,96).data;let hot=0,body=0;
  for(let j=0;j<bytes.length;j+=4){if(bytes[j+3])body++;if(bytes[j+3]&&bytes[j]>190&&bytes[j+1]<120&&bytes[j+2]<130&&bytes[j]>1.6*bytes[j+1])hot++;}
  out.drawImage(c,d*100,(kinds.indexOf(kind)*2+(night?1:0))*96);
  return {body,hot};
 }
 for(const kind of kinds){
  let frontDelta=0,changed=0;
  for(let d=0;d<8;d++){
   const day=sample(kind,d,false),night=sample(kind,d,true);
   ok(day.body>0&&night.body>0,kind+' native facing '+d+' rendered');
   if(d<3||d>5){if(night.hot>day.hot){frontDelta++;changed+=night.hot-day.hot;}}
   samples.push({kind,d,day:day.hot,night:night.hot});
  }
  if(kind==='shore_goblin'){if(changed)pixelFailures.push(kind+' unexpectedly has new red eye pixels');}
  else if(!frontDelta)pixelFailures.push(kind+' no red delta visible in front angles');
 }
 images.eyes=sheet.toDataURL('image/png');
 function place(x,y){Object.assign(p,{x,y,room:null,ui:null,invuln:100});r.cameraOverride={x,y,zoom:1.15};}
 place(6000,4800);g.sky.elapsed=320;
 for(let i=0;i<20;i++){g.time+=.36;g.trainTest.time+=.36;tickWildBiomeSpawns(g);}
 const spiders=g.enemies.filter(e=>e.nocturnalForestSpider&&e.hp>0);
 ok(spiders.length>0,'native seeded actual nighttime forest extra spiders');ok(g.enemies.filter(e=>e.wildSpawnKey&&e.hp>0).length<=24,'native cap retained');
 // Draw actual render pipeline, preserving scene and camera.
 r.draw(g,.016,{sealCapture:true});images.forest=r.canvas.toDataURL();
 const camp=MERLOCK_CAMPS.find(c=>c.key.endsWith('emberbank'));place(camp.x,camp.y-300);
 for(let i=0;i<24;i++) {g.time+=.36;g.trainTest.time+=.36;tickWildBiomeSpawns(g);}
 const patrol=g.enemies.filter(e=>e.merlockCamp===camp.key&&e.hp>0);ok(patrol.length===5,'real camp population');
 for(let i=0;i<150;i++)g.update(.05,{keyboard:{}});
 ok(patrol.filter(e=>e.merlockLookout).length===1,'one live lookout during night');ok(patrol.filter(e=>e.merlockSleeping).length===4,'four camp sleepers from live gameplay loop');
 r.cameraOverride={x:camp.x,y:camp.y,zoom:1.6};r.draw(g,.016,{sealCapture:true});images.camp=r.canvas.toDataURL();
 place(camp.x,camp.y-75);for(let i=0;i<5;i++)g.update(.05,{keyboard:{}});
 ok(!patrol.some(e=>e.merlockSleeping),'all live sleepers wake on approach');
 g.sky.elapsed=455;place(camp.x,camp.y-300);g.update(.05,{keyboard:{}});
 ok(!patrol.some(e=>e.merlockSleeping||e.merlockLookout),'dawn clears camp roles');
 return {checks,pixelFailures,samples,extra:spiders.length,images};
}

