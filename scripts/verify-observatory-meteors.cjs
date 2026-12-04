const {app,BrowserWindow}=require('electron');
const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..');
const runtime=path.resolve(process.env.WILDBOUND_VERIFY_APP||root);
const output=path.join(root,'test-output','observatory-meteors',runtime===root?'source':require(path.join(runtime,'package.json')).version);
fs.mkdirSync(output,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-star-')));
app.commandLine.appendSwitch('mute-audio');

async function setup(){
 await wildboundBoot.ready;
 const [{Game},{enterWildLands},room,{hogwartsThemedProps},{hogwartsWorldPoint},layers,rail,{Renderer},cast,save,sky,weather,beach]=await Promise.all([
  import('./src/core.mjs'),import('./src/wild-lands.mjs'),import('./src/hogwarts-observatory-room.mjs'),import('./src/hogwarts-castle.mjs'),
  import('./src/hogwarts-layout.mjs'),import('./src/expedition-player-layers.mjs'),import('./src/train-test.mjs'),import('./src/render.mjs'),
  import('./src/hogwarts-cast.mjs'),import('./src/session.mjs'),import('./src/observatory-sky.mjs'),import('./src/observatory-meteors.mjs'),import('./src/fallen-star-beach.mjs')
 ]);
 const qa=wildboundPolishTest,g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Astronomer');
 g.persist=()=>{};g.onSound=()=>{};enterWildLands(g,{persistent:true});g.openingBoard=false;qa.game=g;
 qa.renderer=new Renderer(document.querySelector('#game-canvas'),qa.assets);qa.show('play');
 const floor=room.HOGWARTS_OBSERVATORY_FLOOR;
 layers.enableExpeditionLayers(g);p.wildLandsRoom=floor;Object.assign(p,hogwartsWorldPoint(hogwartsThemedProps(floor).find(s=>s.id===room.HOGWARTS_OBSERVATORY_TELESCOPE).anchor));
 layers.focusExpeditionLayer(g);const atPlayer=fn=>layers.withExpeditionPlayer(g,p,fn);
 if(!atPlayer(()=>rail.trainInteraction(g,p)))throw Error('Physical telescope did not open: '+atPlayer(()=>rail.trainPrompt(g,p))+' / '+g.trainTest.design.activeRoom);
 const d=document.querySelector('#observatory-dialog'),canvas=d.querySelector('canvas');
 const press=k=>d.querySelector('[data-observatory-action="'+k+'"]').click();
 const time=Date.parse('2026-12-04T07:43:00Z'),now=Date.now;Date.now=()=>time;
 try{[...d.querySelectorAll('.observatory-city-list button')].find(b=>b.textContent.includes('Stockton')).click();}finally{Date.now=now;}
 press('settings');const field=d.querySelector('.observatory-calendar input');field.value='2026-12-03 23:43';field.form.requestSubmit();press('settings');
 const s=sky.observeSky({date:time,latitude:37.9577,longitude:-121.29078,height:4,apparent:true});
 const lessons=sky.visibleSkyLessons(s,{limit:24}).filter(q=>q.kind==='constellation');
 const initial=lessons.find(q=>q.alt>=18&&q.alt<=42)||lessons[0];
 window.starQA={g,p,qa,rail,d,canvas,cast,save,atPlayer,layers,s,weather,beach};
 return {az:initial.az,alt:Math.min(40,Math.max(14,initial.alt))};
}
async function verifyAtlas(){
 const [{observeSky},{drawAtlas},{makeEyepieceProjection}]=await Promise.all([import('./src/observatory-sky.mjs'),import('./src/observatory-atlas.mjs'),import('./src/observatory-eyepiece.mjs')]);
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d',{willReadFrequently:true}),seen=new Set();
 for(const latitude of [40,-42])for(const month of [0,3,6,9]){
  const sky=observeSky({latitude,longitude:0,date:new Date(Date.UTC(2026,month,1)),apparent:true});
  for(const group of sky.constellations){
   if(group.alt<16||seen.has(group.id))continue;
   const view=makeEyepieceProjection(group.az,group.alt,84);
   const draw=()=>drawAtlas(ctx,sky,group.id,view,64,62,1);
   ctx.clearRect(0,0,128,128);draw();
   if(!ctx.getImageData(0,0,128,128).data.some((p,i)=>i%4===3&&p>20)){
    await new Promise(r=>setTimeout(r,250));draw();
   }
   if(!ctx.getImageData(0,0,128,128).data.some((p,i)=>i%4===3&&p>20))throw Error('Empty figure '+group.id);
   seen.add(group.id);
  }
 }
 if(seen.size!==88)throw Error('Verified '+seen.size+' figures');
 return seen.size;
}
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1280,height:900,useContentSize:true,webPreferences:{backgroundThrottling:false,offscreen:true}});
 win.webContents.setAudioMuted(true);
 const run=code=>win.webContents.executeJavaScript(code),pause=ms=>new Promise(r=>setTimeout(r,ms));
 const shot=async name=>{win.webContents.invalidate();await pause(200);fs.writeFileSync(path.join(output,name+'.png'),(await win.webContents.capturePage()).toPNG());};
 const watchdog=setTimeout(()=>app.exit(2),180000);
 try{
  await win.loadFile(path.join(runtime,'index.html'),{query:{tools:'1'}});
  let aim=await run('('+setup+')()');await pause(500);
  async function point(next){
   const rect=await run('(()=>{const c=starQA.canvas,r=c.getBoundingClientRect();return [Math.round(r.x+r.width/2),Math.round(r.y+r.height/2),c.clientWidth]})()');
   const [x,y,width]=rect;
   win.webContents.sendInputEvent({type:'mouseMove',x,y});win.webContents.sendInputEvent({type:'mouseDown',button:'left',x,y,clickCount:1});await pause(130);
   await run('starQA.canvas.dispatchEvent(new PointerEvent("pointermove",{pointerId:1,clientX:'+ (x-(next.az-aim.az)*width/84)+',clientY:'+(y+(next.alt-aim.alt)*width/84)+'}))');
   win.webContents.sendInputEvent({type:'mouseUp',button:'left',x,y,clickCount:1});aim=next;await pause(250);
  }
  const assert=(condition,message)=>{if(!condition)throw Error(message);console.log(message);};
  await point(await run('starQA.s.starById.get(36850)'));
  const label=()=>run("starQA.d.querySelector('.observatory-aim').textContent");
  assert(await label()==='Castor\nGemini','Castor and Gemini occupy separate lines.');
  await shot('00-castor-reticle');
  await point(await run(`(()=>{const {s}=starQA,a=s.starById.get(36850);for(let i=1;i<20;i++)for(let j=-8;j<8;j++){const az=a.az+i*.6,alt=a.alt+j*.6;if(s.regionAt(az,alt).symbol==='Gem'&&s.stars.every(p=>p.mag>5.9||Math.hypot((p.az-az)*Math.cos(alt*Math.PI/180),p.alt-alt)>1))return {az,alt};}throw Error('no clear patch')})()`));
  assert(await label()==='Gemini','Between Gemini stars only the constellation appears.');
  await run(`(()=>{const {canvas}=starQA,ctx=canvas.getContext('2d');const pixels=()=>ctx.getImageData(0,0,canvas.width,canvas.height).data;
   const base=pixels();starQA.difference=()=>{const frame=pixels();let n=0;for(let i=0;i<base.length;i+=4)if(Math.abs(frame[i]-base[i])>12)n++;return n;};})()`);
  const pad=pressed=>'starQA.d.stepObservatoryController({axes:[0,0],buttons:Array.from({length:17},(_,i)=>({pressed:i===3&&'+pressed+'}))},[],{confirm:0})';
  await run(pad(true));await pause(1200);const ink=await run('starQA.difference()');assert(ink>100,'Holding the controller face button adds illustrated pixels.');
  await shot('01-gemini-atlas');await run(pad(false));await pause(850);assert(await run('starQA.difference()')<ink*.5,'Releasing the button fades the atlas away.');
  const t=await run(`(()=>{const {weather,g,s}=starQA;const t=g.trainTest,w=weather.observatoryWeather(t);w.q.epoch=t.time-299.6;const target=weather.meteorFrame(t,s);w.q.epoch=t.time-75;return target;})()`);
  assert(await run(`(()=>{const {g,cast,atPlayer}=starQA;g.trainTest.observatoryMeteors.epoch=g.trainTest.time-2;return atPlayer(()=>cast.hogwartsCastSpeech(g)?.text.includes('Meteor shower'));})()`),'Sinistra announces the active shower.');
  await run('starQA.weather.observatoryWeather(starQA.g.trainTest).q.epoch=starQA.g.trainTest.time-299.55');await pause(1200);
  assert(await run('!starQA.g.trainTest.observatoryMeteors.impact'),'Looking away from the final strike leaves the beach untouched.');
  await point({az:t.az,alt:t.alt+7});
  await run('starQA.g.trainTest.observatoryMeteors.epoch=starQA.g.trainTest.time-299.5');await pause(850);
  assert(await run("starQA.weather.meteorStage(starQA.g.trainTest,starQA.p)==='witness'"),'Seeing the treeline strike records the eyewitness.');
  await point(await run("starQA.s.constellations.find(c=>c.id==='Aur')"));
  await run(pad(true));await pause(400);
  assert((await label()).includes('Auriga'),'Auriga is in the eyepiece with figures held.');
  await run("starQA.d.stepObservatoryController({axes:[0,0],buttons:Array.from({length:17},(_,i)=>({pressed:i===1||i===3}))},[],{confirm:0})");
  assert(!await run('starQA.d.open'),'Controller Back closes the telescope with figures held.');
  await run(`(()=>{const {g,p,cast,atPlayer}=starQA;atPlayer(()=>{cast.tickHogwartsCast(g,.016);const teacher=cast.hogwartsCastActors(g).find(a=>a.residentId==='aurora_sinistra');Object.assign(p,{x:teacher.x,y:teacher.y+5,ui:null});const actor=cast.nearbyHogwartsResident(g,p);if(!actor||!cast.openHogwartsResident(g,p,actor))throw Error('Teacher unavailable');const view=cast.hogwartsResidentDialogue(g,p);if(!view.choices.some(c=>c.action==='star-assignment'))throw Error('No eyewitness dialogue');cast.hogwartsResidentDialogueAction(g,p,'star-assignment');if(!cast.hogwartsResidentDialogue(g,p).text.includes('north beach'))throw Error('No beach directions');});})()`);
  await shot('02-assignment');
  await run(`(()=>{const {g,p,beach,rail,layers}=starQA;p.ui=null;p.wildLandsRoom=null;Object.assign(p,{x:beach.STAR_BEACH.x,y:beach.STAR_BEACH.y+28});layers.focusExpeditionLayer(g);if(!rail.trainWorldBlocked(g,beach.STAR_BEACH.x,beach.STAR_BEACH.y,7))throw Error('Meteor not solid');if(!rail.trainPrompt(g,p).includes('FALLEN STAR'))throw Error('Missing search prompt');})()`);
  await pause(1200);await shot('03-beach');
  await run('starQA.p.y=starQA.beach.STAR_BEACH.y-17');await pause(450);await shot('04-behind-star');
  await run('starQA.p.y=starQA.beach.STAR_BEACH.y+28');
  await run(`(()=>{const {g,p,rail,save}=starQA;if(!rail.trainInteraction(g,p)||!p.inventory.some(i=>i?.type==='fallen_star_chunk'))throw Error('No reward');const r=save.restoreSession(JSON.parse(JSON.stringify(save.saveSession(g))));if(r.trainTest.observatoryMeteors.observers[p.id]!=='collected')throw Error('Checkpoint lost assignment');})()`);
  console.log('Teacher assignment, solid beach meteor, search reward and save round-trip passed.');
  console.log('Illustrations rendered across seasonal northern and southern skies:',await run('('+verifyAtlas+')()'));app.exit(0);
 }catch(error){console.error(error);await shot('failure').catch(()=>{});app.exit(1);}finally{clearTimeout(watchdog);}
});

