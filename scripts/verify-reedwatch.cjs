const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const base=path.resolve(process.env.WILDBOUND_VERIFY_APP||root);

if(!process.versions.electron){
 const env={...process.env};
 delete env.ELECTRON_RUN_AS_NODE;
 const binary=path.join(root,'node_modules','electron','dist',process.platform==='win32'?'electron.exe':'electron');
 const child=spawnSync(binary,[__filename,'--mute-audio'],{cwd:root,env,stdio:'inherit',windowsHide:true,timeout:155000});
 if(child.error)console.error(child.error);
 process.exit(child.status??1);
}

const {app,BrowserWindow}=require('electron');
const output=path.join(root,'test-output','reedwatch',process.env.REEDWATCH_REWARDS_ONLY==='1'?'rewards':base===root?'source':'packaged');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-reedwatch-')));
app.commandLine.appendSwitch('mute-audio');
const timeout=setTimeout(()=>app.exit(1),145000);

app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1220,height:790,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const errors=[];
 win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 try{
  await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
  const {images,...verification}=await win.webContents.executeJavaScript(`(${survey})(${process.env.REEDWATCH_SWAMP_ONLY==='1'},${process.env.REEDWATCH_REWARDS_ONLY==='1'})`);
  fs.mkdirSync(output,{recursive:true});
  for(const [name,image] of Object.entries(images))fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(image.split(',')[1],'base64'));
  const report={...verification,errors,muted:win.webContents.isAudioMuted(),output};
  fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report,null,2));
  app.exit(report.failure||errors.length||!report.muted?1:0);
 }catch(error){
  console.error(error.stack);app.exit(1);
 }finally{clearTimeout(timeout);}
});

async function survey(swampOnly,rewardsOnly){
 await wildboundBoot.ready;
 const load=name=>import('./src/'+name+'.mjs');
 const [{Game},{Renderer},{enterWildLands},{wildLandsTravel,wildLandsSurface},rail,layout,art,quest,npc,combat,session,items,panel]=await Promise.all([
  'core','render','wild-lands','wild-lands-world','train-test','reedwatch-layout','reedwatch-art','reedwatch',
  'npc-quests','enemy-damage','session','items','npc-dialogue-ui',
 ].map(load));
 const tools=wildboundPolishTest;
 const requestFrame=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=()=>0;
 await new Promise(resolve=>requestFrame(resolve));
 window.Worker=undefined;
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Reedwatch Scout');
 g.persist=g.onSound=()=>{};g.spriteLibrary=tools.assets.library;
 tools.game=g;tools.show('play');
 const checks=[],images={};
 const expect=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
 const canvas=document.getElementById('game-canvas'),renderer=new Renderer(canvas,tools.assets);
 tools.renderer=renderer;
 const place=(a,x,y)=>Object.assign(a,{x,y,swimming:false,underBridge:false,trainRide:null,ui:null,moving:false,jumpHeight:0,trainGround:0});
 const shot=(name,x,y,zoom,showNotice=false)=>{renderer.trainScene=null;renderer.cameraZoomFloor=.02;if(!showNotice)g.trainTest.noticeUntil=0;
  renderer.frameSerial=(renderer.frameSerial||0)+1;
  renderer.cameraOverride={x,y,zoom};renderer.draw(g,.05,{sealCapture:true});images[name]=canvas.toDataURL();};
 const resident=id=>layout.REEDWATCH_CAST.find(a=>a.id===id);
 const talk=(player,id,action)=>{
  const a=resident(id);place(player,a.x,a.y);
  expect(rail.trainInteraction(g,player)&&npc.npcDialogueView(g,player).npc?.id===id,'Talk to '+a.name+' through the native interaction');
  expect(npc.npcDialogueView(g,player).choices.some(q=>q.action===action),a.name+' offers '+action);
  npc.npcDialogueAction(g,player,action);player.ui=null;
 };
 const ward=(player,index)=>{
  const p=layout.REEDWATCH_WARDS[index];place(player,p.x,p.y);
  expect(rail.trainPrompt(g,player).includes('WARD LANTERN'),'Ward '+(index+1)+' has a native prompt');
  expect(rail.trainInteraction(g,player),'Interact lights ward '+(index+1));
 };
 try{
  await art.readyReedwatchCast();
  expect(enterWildLands(g,{persistent:true}).ok,'Start a fresh Wilds expedition');
  if(rewardsOnly){
   const t=g.trainTest;t.preparing=false;p.inventory=[];p.equipment={};
   for(const complete of [false,true]){
    t.reedwatch={wards:2,trail:true,complete,sparred:true};
    for(const a of quest.reedwatchResidents(t)){
     place(p,a.x,a.y);
     expect(rail.trainInteraction(g,p)&&npc.npcDialogueView(g,p).npc?.id===a.id,'Open reward dialogue for '+a.name);
     const view=npc.npcDialogueView(g,p),before=JSON.stringify(p.inventory);
     expect(!view.choices.some(c=>c.action.startsWith('gear:')),a.name+' has no free outfit handouts');
     const dialogue=document.createElement('div');
     panel.npcDialoguePanel(dialogue,g,p,label=>Object.assign(document.createElement('button'),{textContent:label}));
     expect(!/Take (Talzin|Night Trooper|Spirit lantern)/.test(dialogue.textContent),a.name+' renders no restricted gear choices');
     npc.npcDialogueAction(g,p,'gear:reedwatch_talzin_hood');
     npc.npcDialogueAction(g,p,'gear:reedwatch_trooper_helmet');
     expect(JSON.stringify(p.inventory)===before,a.name+' rejects stale outfit claims');
    }
   }
   talk(p,'talzin','claim');
   expect(items.count(p,quest.REEDWATCH_REWARD)===1,'Talzin retains the ward lantern quest reward');
   const {lessons}=await load('reedwatch-lessons');
   talk(p,'ventress','seek');
   for(const lesson of lessons){
    talk(p,lesson.mentor.id,'lesson');
    for(const step of lesson.steps){
     place(p,step.x,step.y);expect(rail.trainInteraction(g,p),step.label);
     if(lesson.mentor.id==='archer'){t.time+=4;expect(rail.trainInteraction(g,p),'Finish listening at the mill');}
    }
    talk(p,lesson.mentor.id,'earn');
    expect(items.count(p,lesson.item)===1,'Earn exactly one '+lesson.item);
   }
   talk(p,'ventress','acolyte');
   expect(items.count(p,'old_acolyte_saber')===1,'Ventress still awards the Old Acolyte Saber');
   const trial=await load('sister-trial');
   place(p,13646,2362);quest.tickReedwatch(g,.5);
   expect(rail.trainInteraction(g,p)&&trial.inTrial(g,p),'Earned saber opens the Nightsister temple');
   return {checks,images};
  }
  if(!swampOnly){
   const scout=new Game(()=>.5,{deferWorld:true}),a=scout.addPlayer('keyboard','Legacy scout');
   scout.persist=scout.onSound=()=>{};
   enterWildLands(scout,{persistent:true});scout.trainTest.preparing=false;
   a.inventory=[{type:'energy_blade_blue',qty:1}];a.equipment={};
   const saved=session.restoreSession(JSON.parse(JSON.stringify(session.saveSession(scout))));
   saved.persist=saved.onSound=()=>{};
   const hero=saved.players[0],temple=await load('sister-trial');
   place(hero,13646,2362);quest.tickReedwatch(saved,.5);
   expect(saved.trainTest.reedwatch.parting===1&&rail.trainPrompt(saved,hero).includes('ENTER NIGHTSISTER'),'A saved blue energy blade opens the shrine without lessons');
   expect(rail.trainInteraction(saved,hero)&&temple.inTrial(saved,hero),'Enter with the legacy blade in the pack');
   expect(rail.trainInteraction(saved,hero)&&!temple.inTrial(saved,hero)&&items.count(hero,'energy_blade_blue')===1,'Leave with the legacy blade intact');
  }
  const t=g.trainTest,d=t.design;t.preparing=false;g.sky.elapsed=118;
  expect(wildLandsTravel(g,'bayou-camp').ok,'Arrive at the existing Reedwatch map destination');
  const walk=(x,y)=>{
   let dry=true;
   for(let i=0;i<150&&Math.hypot(x-p.x,y-p.y)>.05;i++){
    const dx=x-p.x,dy=y-p.y,k=Math.min(1,4/Math.hypot(dx,dy));g.moveActor(p,dx*k,dy*k);
    dry&&=!p.swimming&&wildLandsSurface(d,p.x,p.y)==='grass';
   }
   expect(Math.hypot(x-p.x,y-p.y)<.05&&dry,'Walk dry to '+x+', '+y);
  };
  const route=[[13262,2444],[13411,2444],[13411,2606],[13569,2606],[13569,2464],[13634,2464],[13647,2365]];
  for(const [x,y] of route)walk(x,y);
  const {marshFloor}=await load('regions/reedwatch/reedwatch-marsh');
  const basin=layout.REEDWATCH_BASIN;
  const bed=document.createElement('canvas');bed.width=basin.w;bed.height=basin.h;
  const bedPen=bed.getContext('2d');bedPen.translate(-basin.x,-basin.y);
  const startBed=performance.now();marshFloor(bedPen,d);
  const wetlandMs=Math.round(performance.now()-startBed);
  const detail=document.createElement('canvas');detail.width=200;detail.height=142;
  detail.getContext('2d').drawImage(bed,13230-basin.x,2490-basin.y,200,142,0,0,200,142);
  images['49-bank-detail']=detail.toDataURL();
  const cold=bed.toDataURL(),idle=await import('./src/regions/reedwatch/reedwatch-marsh.mjs?idle-check');
  const requestIdle=window.requestIdleCallback,queue=[];
  let strips=0;
  try{
   window.requestIdleCallback=fn=>queue.push(fn);
   idle.prepareMarshFloor(d);
   while(queue.length&&strips<200){
    let calls=0;
    queue.shift()({timeRemaining:()=>calls++===0?4:0});strips++;
   }
   expect(!queue.length&&strips>10,'The swamp can be built in idle strips before arrival');
  }finally{window.requestIdleCallback=requestIdle;}
  bedPen.clearRect(basin.x,basin.y,basin.w,basin.h);
  idle.marshFloor(bedPen,d);
  expect(cold===bed.toDataURL(),'Fast travel and the staged approach give identical swamp art');
  place(p,13412,2495);
  shot('01-reedwatch-overview',13450,2446,.71);
  const swampViews=()=>{
   const split=renderer.splitChild;
   renderer.splitChild=true;
   shot('42-basin',13422,2466,.38);
   shot('43-marsh',13422,2466,.54);
   place(p,13171,2451);shot('44-west-bank',13120,2460,.91);
   place(p,13421,2608);shot('45-mill-pond',13417,2634,.88);
   place(p,13676,2447);shot('46-east-bank',13726,2445,.94);
   place(p,13426,2392);shot('47-backwater',13465,2280,.91);
   place(p,13038,2337);shot('50-behind-cypress',13092,2335,1.2);
   place(p,13041,2438);shot('51-approach',13112,2415,1.11);
   place(p,13412,2495);shot('52-reedwatch',13438,2450,.61);
   renderer.splitChild=split;
  };
  swampViews();
  place(p,12976,2448);walk(13059,2440);walk(13137,2449);walk(13170,2449);
  place(p,13270,2251);walk(13240,2343);walk(13223,2407);
  const {marshBlooms,drawMarshWater}=await load('regions/reedwatch/reedwatch-water');
  expect(marshBlooms.every(([x,y])=>['water','shallow'].includes(wildLandsSurface(d,x,y))),'All luminous lilies float on water');
  const pool=document.createElement('canvas'),ripples=document.createElement('canvas');
  pool.width=88;pool.height=52;ripples.width=1056;ripples.height=416;
  const water=pool.getContext('2d'),sheet=ripples.getContext('2d');
  sheet.imageSmoothingEnabled=false;water.translate(-13244,-2510);
  const framesSeen=[];
  for(let i=0;i<=24;i++){
   water.clearRect(13244,2510,88,52);water.drawImage(bed,basin.x,basin.y);
   drawMarshWater(water,i/8,{left:13244,top:2510,right:13332,bottom:2562});
   framesSeen.push(pool.toDataURL());
   if(i<24)sheet.drawImage(pool,i%6*176,Math.floor(i/6)*104,176,104);
  }
  expect(framesSeen[0]===framesSeen[24]&&new Set(framesSeen).size>=21,'Water ripples expand and return to the start after three seconds');
  images['53-ripples']=ripples.toDataURL();
  if(swampOnly){
   g.sky.elapsed=365;
   place(p,13412,2495);
   shot('48-swamp-night',13422,2466,.54);
   return {images,checks,wetlandMs};
  }
  place(p,13676,2447);
  shot('02-flooded-shrine',13615,2375,1);
  const cast=document.createElement('canvas');cast.width=900;cast.height=426;
  const pen=cast.getContext('2d',{willReadFrequently:true});pen.imageSmoothingEnabled=false;
  for(const [i,a] of layout.REEDWATCH_CAST.entries()){
   const x=i%5*180,y=Math.floor(i/5)*213;
   pen.save();pen.translate(x+90,y+184);pen.scale(3,3);
   art.drawReedwatchActor(pen,{...a,x:0,y:0},0,{faceX:0,faceY:1});
   pen.restore();
   // The bald head sprite warms the base skin slightly. Check a patch of
   // bright, low-chroma pixels in the face, excluding the gear and labels.
   const pixels=pen.getImageData(x+68,y+74,44,39).data;
   let pale=0,jade=0;
   for(let j=0;j<pixels.length;j+=4){
    const r=pixels[j],green=pixels[j+1],b=pixels[j+2],low=Math.min(r,green,b);
    if(low>=226&&Math.max(r,green,b)-low<=18&&pixels[j+3]>125)pale++;
    if(green>145&&green-r>23&&green-b>20&&pixels[j+3]>125)jade++;
   }
   if(a.id==='spirit')expect(jade>150,'Spirit robe gives the face a jade tint');
   else expect(pale>150,a.name+' has pale white skin in the rendered face');
   pen.fillStyle='#f7efd7';pen.textAlign='center';pen.font='14px system-ui';pen.fillText(a.name,x+90,y+202);
  }
  pen.globalCompositeOperation='destination-over';pen.fillStyle='#222732';pen.fillRect(0,0,900,426);
  images['26-sisters']=cast.toDataURL();
  shot('27-court',13637,2355,1.13);
  // Unscaled samples of the exact sprites and floor used by the world renderer.
  const {shrine,altar}=await load('regions/reedwatch/reedwatch-shrine');
  const sample=document.createElement('canvas');
  const sampleArt=(name,x,y,w,h,draw)=>{
   sample.width=w;sample.height=h;
   const c=sample.getContext('2d');c.imageSmoothingEnabled=false;c.translate(-x,-y);draw(c);
   images[name]=sample.toDataURL();
  };
  sampleArt('40-carving',13556,2202,180,159,c=>{shrine(c,13646,2349);altar(c,0,0);});
  sampleArt('41-planks',13376,2470,70,97,marshFloor);
  place(p,13417,2538);
  shot('28-mill',13487,2516,1.32);
  const {mill}=await load('regions/reedwatch/reedwatch-buildings');
  const wheel=document.createElement('canvas'),spin=document.createElement('canvas');
  wheel.width=74;wheel.height=64;spin.width=592;spin.height=384;
  const w=wheel.getContext('2d'),s=spin.getContext('2d');s.imageSmoothingEnabled=false;
  const frames=[];
  for(let i=0;i<=12;i++){
   w.clearRect(0,0,74,64);mill(w,10,49,(i+.01)/6);
   if(i<12)s.drawImage(wheel,i%4*148,Math.floor(i/4)*128,148,128);
   // Exclude the spray, which changes independently of the spokes.
   w.clearRect(0,51,74,13);frames.push(wheel.toDataURL());
  }
  expect(new Set(frames).size===12&&frames[0]===frames[12],'All twelve waterwheel frames are distinct and loop');
  images['35-waterwheel']=spin.toDataURL();
  place(p,13165,2417);shot('29-tent',13194,2388,1.44);
  place(p,13165,2343);shot('30-behind-tent',13194,2388,1.44);
  const camp=layout.REEDWATCH_CAMP;
  place(p,camp.x,layout.REEDWATCH_CAMP_SHELTER.y-8);
  expect(!rail.trainPrompt(g,p).includes('OPEN CHEST'),'No chest prompt behind the roof');
  place(p,camp.x,camp.y+16);
  expect(rail.trainPrompt(g,p).includes('OPEN CHEST')&&rail.trainInteraction(g,p)
   &&t.wildExploration.opened.has(camp.id),'Open the camp chest in front of the counter near Talia');
  p.ui=null;
  place(p,13165,2417);shot('36-camp-open',13194,2388,1.44);
  t.wildExploration.opened.add('broken:'+camp.id);
  place(p,camp.x,camp.y+16);
  expect(rail.trainPrompt(g,p).includes('TALIA'),'A broken camp chest releases the interaction to Talia');
  place(p,13165,2417);shot('37-camp-broken',13194,2388,1.44);
  t.wildExploration.opened.delete('broken:'+camp.id);
  place(p,13421,2331);shot('38-behind-lookout',13411,2381,1.3);
  place(p,13491,2462);shot('39-behind-mill',13487,2516,1.32);
  place(p,13411,2444);shot('31-lookout',13411,2381,1.3);
  talk(p,'talia','start');
  const talia=resident('talia');place(p,talia.x+17,talia.y+16);
  rail.trainInteraction(g,p);
  const ui=document.createElement('div');
  panel.npcDialoguePanel(ui,g,p,(label)=>Object.assign(document.createElement('button'),{textContent:label}));
  panel.drawNpcDialoguePortraits(ui,g,p,renderer.animator);
  const portrait=ui.querySelector('.npc-dialogue-portrait');
  expect(portrait?.getContext('2d').getImageData(0,0,portrait.width,portrait.height).data.some((value,i)=>i%4===3&&value>0),
   'Talia uses the Reedwatch portrait in the dialogue panel');
  images['05-talia-portrait']=portrait.toDataURL();
  shot('03-reedwatch-camp',13245,2396,1);
  p.ui=null;
  ward(p,0);
  talk(p,'archer','archer');ward(p,1);
  talk(p,'merrin','trail');talk(p,'daka','ember');
  talk(p,'ventress','spar');quest.tickReedwatch(g);
  const ventress=g.enemies.find(a=>a.reedwatchFighter==='ventress');
  expect(ventress?.hp>=132,'Ventress starts a dedicated duel');
  place(p,ventress.x+37,ventress.y);
  g.tickCombatActors(.05);
  expect(ventress.ventressMove?.style==='sweep','Ventress winds up a sweep in live combat');
  shot('07-ventress-sweep',13648,2418,1.85);
  for(let i=0;i<34&&ventress.ventressMove?.style!=='lunge';i++)g.tickCombatActors(.05);
  expect(ventress.ventressMove?.style==='lunge','Ventress switches to a linear lunge');
  shot('08-ventress-lunge',13648,2418,1.85);
  for(let phase=1;phase<=2;phase++){
   combat.damageEnemy(ventress,1000,'physical',{g,p,secondary:true});
   for(let i=0;i<130&&ventress.duelPhase!==phase;i++)g.tickCombatActors(.05);
   expect(ventress.duelPhase===phase,'Ventress enters phase '+(phase+1));
   const sequence=[];
   let last;
   for(let i=0;i<150;i++){
    const m=ventress.ventressMove;
    if(m&&m!==last){
     last=m;sequence.push(m.style);
     if(phase===1&&sequence.length===2)shot('25-ventress-return',13648,2418,1.6,true);
    }
    if(last&&!m&&!ventress.linked)break;
    g.tickCombatActors(.05);
   }
   expect(sequence.join('/')===(phase===1?'lunge/lunge':'lunge/sweep/crosscut'),'Read the full phase '+(phase+1)+' chain');
   expect(ventress.ventressRecovery>.8,'Ventress leaves a punish window in phase '+(phase+1));
  }
  combat.damageEnemy(ventress,1000,'physical',{g,p,secondary:true});g.tickCombatActors(.05);
  expect(t.reedwatch.sparred&&!t.reedwatch.sparring,'Sparring ends when Ventress yields');
  const other=g.addPlayer('pad-1','Second Scout');
  place(other,13618,2443);
  ward(p,2);quest.tickReedwatch(g);quest.tickReedwatch(g);
  const guard=g.enemies.find(a=>a.reedwatchFighter==='trooper');
  expect(guard?.hp>0&&g.enemies.filter(a=>a.reedwatchFighter==='trooper').length===1,'Two scouts share one Night Trooper');
  shot('04-coop-night-trooper',13624,2387,1);
  const {saveCameraSettings}=await load('multiplayer-camera');
  saveCameraSettings({minZoom:1.6,maxZoom:1.65,dynamicSplit:false,reducedMotion:true});
  place(other,13166,2449);
  renderer.cameraOverride=null;
  for(let i=0;i<5;i++)renderer.draw(g,.05);
  expect(renderer.splitViews?.length===2,'Camp and shrine render in separate co-op panes');
  images['06-reedwatch-split']=canvas.toDataURL();
  place(other,13618,2443);
  combat.damageEnemy(guard,1000,'physical',{g,p,secondary:true});g.tickCombatActors(.05);
  expect(t.reedwatch.defeated,'Combat defeat recovers the ward stone');
  talk(p,'talzin','complete');
  const gate=layout.REEDWATCH_GATE;place(p,gate.x-18,gate.y+16);
  for(let i=0;i<11;i++)g.moveActor(p,4,0);
  expect(p.x>gate.x+gate.w,'Walk across the lowered gate');
  talk(p,'talzin','claim');talk(other,'talzin','claim');
  expect(g.players.every(a=>items.count(a,quest.REEDWATCH_REWARD)===1),'Each player receives one ward lantern');
  const restored=session.restoreSession(JSON.parse(JSON.stringify(session.saveSession(g))));
  expect(restored.trainTest.reedwatch.complete&&restored.players.every(a=>a.npcQuests.reedwatch.claimed),'Shared completion and personal claims reload');
  const trial=await load('sister-trial'),gear=await load('reedwatch-gear');
  g.players=[p];p.equipment={...gear.REEDWATCH_OUTFITS.ventress};
  for(let i=0;i<75;i++)g.tickCombatActors(.05);
  g.effects=[];
  place(p,13676,2447);
  const hour=g.sky.elapsed;g.sky.elapsed=365;
  shot('32-reedwatch-night',13450,2446,.71);
  shot('48-swamp-night',13422,2466,.54);
  const child=renderer.splitChild;renderer.splitChild=true;
  shot('54-reedwatch-night',13438,2450,.61);
  renderer.splitChild=child;
  shot('33-shrine-night',13637,2355,1.13);
  g.sky.elapsed=hour;
  talk(p,'daka','open');
  place(p,13646,2362);quest.tickReedwatch(g,.5);
  shot('09-shrine-open',13646,2348,2);
  shot('34-open-terrace',13646,2340,1.27);
  expect(rail.trainInteraction(g,p)&&trial.inTrial(g,p),'The shrine door enters a personal trial');
  const {drawTrialGround}=await load('sister-temple-art');
  const {trialBlocked,props,sealY}=await load('sister-layout');
  const atlas=document.createElement('canvas');atlas.width=720;atlas.height=1730;
  const capture=atlas.getContext('2d');capture.imageSmoothingEnabled=false;capture.translate(-440,18);
  const bounds={left:440,top:-18,right:1160,bottom:1712};
  const recordMap=()=>{
   const layers=drawTrialGround(capture,g,bounds);
   for(const subject of layers.sort((a,b)=>a.depth-b.depth))subject.paint();
  };
  const startBake=performance.now();
  recordMap();
  const bakeMs=Math.round(performance.now()-startBake);
  images['14-temple-plan']=atlas.toDataURL();
  expect(props.every(a=>trialBlocked(t,a.x,a.y,6)),'All pillars and tombs block at their feet');
  expect(!trialBlocked(t,p.x,p.y,7)&&trialBlocked(t,800,1400,7),'Clear entry and blocked spirit well');
  renderer.cameraOverride=null;renderer.trainScene=null;
  renderer.draw(g,.05,{sealCapture:true});images['15-arrival-camera']=canvas.toDataURL();
  shot('16-threshold',800,1556,1);
  for(const [i,cy] of [1400,860,320].entries()){
   place(p,800,cy+150);trial.tickTrial(g);
   expect(!g.enemies.some(e=>e.trialRole&&e.hp>0),'Safe threshold before chamber '+(i+1));
   place(p,800,cy+118);trial.tickTrial(g);
   for(let k=0;k<5;k++)rail.tickTrainTest(g,.05,new Map());
   shot('10-hall-'+i,800,cy,.72);
   if(i===0){
    shot('11-temple',800,860,.21);
    place(p,800,1202);shot('17-sealed',800,1164,1);
    place(p,944,1480);shot('18-behind',944,1480,1.5);
    place(p,944,1516);shot('19-in-front',944,1480,1.5);
   }
   if(i<2)expect(trialBlocked(t,800,sealY(i),7),'Seal '+(i+1)+' blocks the span');
   if(i===2){
    shot('20-mirror-hall',800,275,.61);
    const shadow=g.enemies.find(e=>e.trialRole==='shadow');
    place(p,shadow.x,shadow.y+37);
    p.attack=.34;p.attackClip='swipe_big';
    for(let j=0;j<22&&!shadow.ventressMove;j++)g.tickCombatActors(.05);
    expect(shadow.ventressMove?.echo&&shadow.ventressMove.style==='crosscut','Shadow answers the player’s heavy attack with a spin');
    p.attack=0;
    shot('22-shadow-warning',800,260,1.35);
   }
   if(i===2)shot('12-shadow',800,cy+35,1.24);
   for(const e of g.enemies.filter(e=>e.hp>0))combat.damageEnemy(e,1000,'physical',{g,p,secondary:true});
   g.tickCombatActors(.05);trial.tickTrial(g);
   if(i<2){
    expect(trialBlocked(t,800,sealY(i),7),'Seal holds during the pause in chamber '+(i+1));
    place(p,804,cy-63);
    for(let j=0;j<28;j++)rail.tickTrainTest(g,.05,new Map());
    const spirit=g.enemies.find(e=>e.trialRole==='spirit'&&e.hp>0);
    expect(spirit&&Math.hypot(p.x-spirit.x,p.y-spirit.y)>60,'Spirit enters clear of the player in chamber '+(i+1));
    if(i===0){
     place(p,spirit.x+65,spirit.y);
     for(let j=0;j<24&&!spirit.ventressMove;j++)rail.tickTrainTest(g,.05,new Map());
     expect(spirit.ventressMove?.style==='pulse','Spirit marks the floor under the player');
     shot('23-spirit-warning',800,cy+48,1.35);
    }else{
     shot('24-bone-chant',800,cy,1.05);
     combat.damageEnemy(spirit,12,'physical',{g,p,secondary:true});trial.tickTrial(g);
     expect(!t.reedwatch.trials[d.activeRoom].raise,'Hitting the spirit cancels her resurrection chant');
    }
    for(const e of g.enemies.filter(e=>e.trialRole&&e.hp>0))combat.damageEnemy(e,1000,'physical',{g,p,secondary:true});
    g.tickCombatActors(.05);trial.tickTrial(g);
    expect(!trialBlocked(t,800,sealY(i),7),'Span '+(i+1)+' opens');
    place(p,800,cy-185);
    for(let n=0;n<43;n++)g.moveActor(p,0,-4);
    expect(p.y<cy-346,'Walk across bridge '+(i+1));
    if(i===0)shot('21-open-span',800,1116,1);
   }
  }
  expect(npc.npcDialogueView(g,p).npc?.id==='daka','Daka appears after the shadow falls');
  expect(items.count(p,'shadow_kyber_core')===1,'Shadow awards its Kyber Core');
  items.give(p.inventory,'legendary_essence');
  npc.npcDialogueAction(g,p,'forge');
  npc.npcDialogueAction(g,p,'material:legendary_essence');npc.npcDialogueAction(g,p,'material:shadow_kyber_core');
  npc.npcDialogueAction(g,p,'crystal:Black');
  const picker=document.createElement('div');
  panel.npcDialoguePanel(picker,g,p,label=>Object.assign(document.createElement('button'),{textContent:label}));
  expect(picker.querySelectorAll('[aria-pressed]').length===11,'All eleven crystals render');
  expect(picker.textContent.includes('Eclipse Oath')&&picker.querySelector('[aria-label="Black"][aria-pressed="true"]'),'Black crystal shows its preview and default name');
  npc.npcDialogueAction(g,p,'bind');
  expect(items.count(p,'sister_saber_black')===1,'Bind a black saber');
  p.ui=null;p.equipment.hand1='sister_saber_black';p.energyBladeActive=true;
  place(p,800,255);shot('13-daka',800,235,2.5);
  place(p,800,1560);expect(rail.trainInteraction(g,p)&&!trial.inTrial(g,p),'Return through the front door');
  return {checks,images,bakeMs,wetlandMs};
 }catch(error){return {checks,images,failure:error.stack};}
}
