const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync} = require('node:child_process');

const root = path.resolve(__dirname, '..');
const base = path.resolve(process.env.WILDBOUND_VERIFY_APP || root);

if (!process.versions.electron) {
 const env = {...process.env};
 delete env.ELECTRON_RUN_AS_NODE;
 const executable = process.platform === 'win32' ? 'electron.exe' : 'electron';
 const child = spawnSync(path.join(root, 'node_modules', 'electron', 'dist', executable), [__filename, '--mute-audio'], {
  cwd: root, env, encoding: 'utf8', timeout: 240000, windowsHide: true,
 });
 process.stdout.write(child.stdout || '');
 process.stderr.write(child.stderr || '');
 if (child.error) console.error(child.error);
 process.exit(child.status ?? 1);
}

const {app, BrowserWindow} = require('electron');
const output = path.join(root, 'test-output', 'brinebell', base === root ? 'source' : 'packaged');
fs.mkdirSync(output, {recursive: true});
app.setPath('userData', fs.mkdtempSync(path.join(os.tmpdir(), 'wildbound-brinebell-')));
app.commandLine.appendSwitch('mute-audio');
const timer = setTimeout(() => app.exit(1), 230000);

app.whenReady().then(async () => {
 const win = new BrowserWindow({show: false, width: 1240, height: 800, webPreferences: {backgroundThrottling: false}});
 win.webContents.setAudioMuted(true);
 const errors = [];
 win.webContents.on('console-message', event => {
  if (event.level === 'error') errors.push(event.message);
 });
 try {
  await win.loadFile(path.join(base, 'index.html'), {query: {tools: '1'}});
  const {images, ...result} = await win.webContents.executeJavaScript(`(${survey})()`);
  for (const [name, image] of Object.entries(images)) {
   fs.writeFileSync(path.join(output, name + '.png'), Buffer.from(image.split(',')[1], 'base64'));
  }
  const report = {base, ...result, errors, muted: win.webContents.isAudioMuted()};
  fs.writeFileSync(path.join(output, 'report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
  app.exit(report.failure || errors.length || !report.muted ? 1 : 0);
 } catch (error) {
  console.error(error.stack);
  app.exit(1);
 } finally {
  clearTimeout(timer);
 }
});

async function survey() {
 await wildboundBoot.ready;
 const tools=wildboundPolishTest,load=name=>import('./src/'+name+'.mjs');
 const [{Game},{Renderer},{enterWildLands},town,layout,boats,terrain,items,{saveSession,restoreSession},{RIG_SUBJECTS}]=await Promise.all([
  'core','render','wild-lands','brinebell','brinebell-layout','brinebell-boats','wild-lands-world','items','session','rig-subjects'].map(load));
 const requestFrame=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=()=>0;
 await new Promise(resolve=>requestFrame(resolve));
 window.Worker=undefined;
 const g=new Game(()=>.5,{deferWorld:true});const p=g.addPlayer('keyboard','Brinebell scout');
 g.persist=g.onSound=()=>{};g.spriteLibrary=tools.assets.library;tools.game=g;
 enterWildLands(g,{persistent:true});tools.show('play');
 const t=g.trainTest,d=t.design;t.preparing=false;g.sky.elapsed=140;
 const canvas=document.getElementById('game-canvas'),renderer=new Renderer(canvas,tools.assets);tools.renderer=renderer;
 const checks=[],images={},samples={};
 const expect=(v,label)=>{if(!v)throw Error(label);checks.push(label);};
 const place=(x,y)=>{Object.assign(p,{x,y,ui:null,trainRide:null,swimming:false,invuln:999,trainGround:0,trainVisualLift:0,jumpHeight:0,groundHeight:0,moving:false});delete p.brinebellBoat;t.previous.clear();};
 const shot=(name,x,y,zoom)=>{t.noticeUntil=0;renderer.trainScene=null;renderer.cameraZoomFloor=.02;renderer.cameraOverride={x,y,zoom};renderer.draw(g,.05,{sealCapture:true});images[name]=canvas.toDataURL();};
 try {
  await Promise.all(['village','harbor','outskirts'].map((await load('brinebell-cast-art')).readyBrinebellCast));
  await (await load('brinebell-chartmaker')).readyChartmaker();
  const S=layout.surveyPoint;
  const at=(u,v)=>{const q=S(u,v);place(q.x,q.y);};
  const view=(name,u,v,zoom)=>{const q=S(u,v);shot(name,q.x,q.y,zoom);};
  town.tickBrinebell(g,.05);
  at(484,297);
  expect(terrain.wildLandsSurface(d,p.x,p.y)==='grass','Brinebell is on the extended northern continent');
  view('01-extended-coast',435,278,.17);
  view('02-brinebell-town',476,293,.385);
  const bell=(await load('brinebell-bell')).townBell(g);
  place(bell.x+bell.w/2,bell.y+bell.h+13);expect(town.brinebellPrompt(g,p).includes('RING'),'Bell rope has its own interaction');
  const sounds=[];g.onSound=(cue)=>sounds.push(cue);town.interactBrinebell(g,p);t.time+=.29;
  shot('18-ringing-the-bell',p.x,p.y-35,1.8);t.time+=.6;
  Object.assign(p,{faceX:0,faceY:-1});g.resolveMelee(p,0,{damage:1});
  expect(sounds.filter(s=>s==='brinebellToll').length===2,'Hand and melee contact both sound the bell');g.onSound=()=>{};
  const hearth=layout.brinebellHearth(d);place(hearth.landing.x,hearth.landing.y);
  shot('19-iri-hearth',p.x,p.y-23,1.4);
  at(748,125);view('30-witch-garden',730,118,1.25);
  at(302,464);view('31-boat-repair',286,447,1.6);
  for(const house of layout.brinebellBuildings(d)){
   place(house.x,house.y-30);
   const f=house.base;
   shot('home-'+house.key,f.x+f.w*.55,f.y+f.h*.47,Math.min(1.68,429/f.w,288/f.h));
  }
  const day=g.sky.elapsed;
  g.sky.elapsed=352;at(479,243);view('32-lanterns',484,230,.76);
  place(hearth.x,hearth.y-6);view('33-floo-night',648,91,1.24);g.sky.elapsed=day;
  at(485,294);
  view('20-pocket-gardens',360,245,.85);
  const field=layout.BRINEBELL_FIELD;
  const {buildTrainRoute,nearestTrainTrack}=await load('train-track');
  const croft=layout.brinebellSite('croft');
  samples.railGap=Math.min(...d.routes.map(({id})=>{
   const track=buildTrainRoute(d,id);
   let gap=Infinity;
   for(const box of [field,croft.base])for(let i=0;i<=20;i++)for(const j of [0,1]){
    gap=Math.min(gap,nearestTrainTrack(track,box.x+box.w*i/20,box.y+box.h*j).distance,
     nearestTrainTrack(track,box.x+box.w*j,box.y+box.h*i/20).distance);
   }
   return gap;
  }));
  expect(samples.railGap>80,'Croft and pasture clear every rail route');
  for(const [mode,lift] of [['walk',0],['wingHover',42],['broomMount',38]]){
   place(field.x-40,field.y+field.h/2);
   p.wingHover=mode==='wingHover';p.broomMount=mode==='broomMount'?{}:null;p.jumpHeight=lift;
   g.moveActor(p,80,0);
   expect(lift?p.x>field.x+35:p.x<field.x,mode+' at the west pasture fence');
  }
  p.broomMount=null;
  place(layout.BRINEBELL_GATE.x,layout.BRINEBELL_GATE.y+18);
  shot('03-sheep-field',field.x+70,field.y+40,.57);
  let lavender;
  {
   const houses=layout.brinebellBuildings(d),scope=houses.find(h=>h.key==='beacon').furniture.find(f=>f.brinebellPart==='starScope');
   place(scope.x+scope.w/2,scope.y+scope.h+26);
   expect(town.brinebellPrompt(g,p).includes('TELESCOPE')&&town.interactBrinebell(g,p),'Beacon telescope opens');
   const viewer=document.querySelector('#observatory-dialog[open]');
   expect(viewer?.querySelector('canvas'),'Shared observatory eyepiece');
   viewer.close();await new Promise(resolve=>setTimeout(resolve,60));
   at(840,500);view('beacon-shore',840,500,.86);
   at(915,318);view('east-bank',915,318,.88);
   at(910,45);view('north-stream',910,45,.83);
   lavender=houses.flatMap(h=>h.trees).find(s=>s.kind==='tide_lavender'&&!layout.brinebellBlocked(d,s.x,s.y,12));
   place(lavender.x-20,lavender.rootY);g.moveActor(p,20,0);
   expect(Math.abs(p.x-lavender.x)<1,'Walk into lavender');
   shot('lavender-part',p.x,p.y,1.4);
   place(lavender.x,lavender.rootY+16);
   const hand=p.equipment.hand1;
   Object.assign(p,{faceX:0,faceY:-1});p.equipment.hand1='sword';g.resolveMelee(p,0,{damage:1});p.equipment.hand1=hand;
   expect(t.cutHarborPlants?.[lavender.id],'Melee cuts lavender');
   shot('lavender-cut',p.x,p.y,1.4);
   const ewe=town.brinebellState(g).sheep[0];
   const moving=ewe.moving;ewe.moving=true;
   const walker={...town.brinebellSheep(g)[0]};ewe.moving=moving;
   expect((await load('creature-pack-animation-routing')).creaturePackVisualActor(walker).animationAction==='walk','Grazing flock selects walk instead of run');
   const sheet=document.createElement('canvas');sheet.width=13*48;sheet.height=8*2*44;
   const pen=sheet.getContext('2d');pen.fillStyle='#627e48';pen.fillRect(0,0,sheet.width,sheet.height);
   for(let dir=0;dir<8;dir++)for(let i=0;i<26;i++){
    const a=dir*Math.PI/4;
    renderer.animator.draw(pen,{...walker,x:24+i%13*48,y:32+(dir*2+Math.floor(i/13))*44,faceX:-Math.sin(a),faceY:Math.cos(a),step:i*14/26,woolGrowth:dir%2},0,38);
   }
   images['flock-walk']=sheet.toDataURL();
  }
  at(443,480);view('04-working-harbor',410,496,.63);
  at(130,262);view('09-town-hall-interior',124,240,1.4);
  at(450,170);view('10-orchard-lane',238,105,.74);
  shot('21-wreck-on-the-slip',S(277,452).x,S(277,452).y,.95);
  const {drawCreationPreview}=await load('creation-preview');
  await (await load('brinebell-hairstyles')).readyHarborHair();
  const {buildCreationMenu}=await load('creation-menu');
  const {HAIR_STYLES,DEFAULT_APPEARANCE}=await load('appearance');
  const panel=document.createElement('div'),state={focus:0},saved=[];
  buildCreationMenu({panel,state,profiles:{data:{heroes:[]}},presets:[{...DEFAULT_APPEARANCE}],onCreate:(_name,look)=>saved.push({...look}),onBack:()=>{}});
  const openStyle=label=>panel.querySelector('[aria-label^="'+label+',"]').click();
  const nextStyle=(label,n)=>{for(let i=0;i<n;i++)panel.querySelector('[aria-label="Next '+label+'"]').click();};
  const doneStyle=label=>panel.querySelector('[role="group"][aria-label="'+label+'"] .creation-inline-done').click();
  openStyle('Height');expect(state.creationLook.heightLevel==='3','Character creation opens at standard height');
  nextStyle('height',2);expect(state.creationLook.heightLevel==='5','The height carousel reaches Tall');
  nextStyle('height',1);expect(state.creationLook.heightLevel==='1','The height carousel reaches Short');doneStyle('Height');
  openStyle('Hair style');nextStyle('hair style',Object.keys(HAIR_STYLES).indexOf('orchard_braid')-Object.keys(HAIR_STYLES).indexOf('crop'));doneStyle('Hair style');
  openStyle('Face details');panel.querySelector('[aria-label="Previous face details"]').click();doneStyle('Face details');
  panel.querySelector('.creation-primary').click();
  expect(saved[0]?.heightLevel==='1'&&saved[0].hair==='orchard_braid'&&saved[0].face==='brinebell_high','Create and join passes the selected height, hair and face');
  const styles=['orchard_braid','fiddler_curls','salt_ringlets','pilot_coil','netmaker_plait','marsh_sweep'];
  const swatches=document.createElement('canvas');swatches.width=960;swatches.height=225;
  const sc=swatches.getContext('2d');sc.fillStyle='#243b31';sc.fillRect(0,0,960,225);
  styles.forEach((hair,i)=>{
   sc.save();sc.translate(i*160,0);
   drawCreationPreview(sc,{...DEFAULT_APPEARANCE,face:['brinebell_soft','brinebell_broad','brinebell_high'][i%3],hair,
    skin:['#d9ab76','#b97850','#865437','#865437','#d9ab76','#b97850'][i],hairColor:['#995737','#503835','#d6c8bd','#d6c8bd','#d6c8bd','#453731'][i]},
    {width:160,height:186,mode:'hair',direction:[7,1,7,3,4,7][i],time:0});
   sc.restore();sc.fillStyle='#f3e6c9';sc.font='15px Georgia';sc.textAlign='center';sc.fillText(HAIR_STYLES[hair],i*160+80,211);
  });images['14-shared-hair-and-faces']=swatches.toDataURL();
  const heights=document.createElement('canvas');heights.width=950;heights.height=238;const hc=heights.getContext('2d');
  hc.fillStyle='#23382d';hc.fillRect(0,0,950,238);hc.font='16px Georgia';hc.fillStyle='#f2e2b7';
  for(let i=1;i<=5;i++){hc.save();hc.translate((i-1)*190,0);drawCreationPreview(hc,{...p.appearance,heightLevel:String(i)},{width:190,height:199,direction:7,time:0});hc.restore();hc.fillText(['1 · Short','2 · Slightly short','3 · Standard','4 · Slightly tall','5 · Tall'][i-1],(i-1)*190+31,222);}
  images['13-height-range']=heights.toDataURL();
  const board=document.createElement('canvas');board.width=1200;board.height=1140;const c=board.getContext('2d');
  c.fillStyle='#e7dcc0';c.fillRect(0,0,1200,930);c.textAlign='center';c.fillStyle='#354d40';c.font='bold 22px Georgia';c.fillText('Brinebell · native Wildbound character rigs',600,34);
  town.brinebellActors(g).forEach((a,i)=>{
   const x=120+i%5*240,y=190+Math.floor(i/5)*210;
   renderer.animator.draw(c,{...a,x,y,faceX:1,faceY:1,moving:false,animationAction:'idle'},g.time,150);
   c.fillStyle='#354d40';c.font='16px Georgia';c.fillText(a.name,x,y+32);c.font='12px sans-serif';c.fillText(a.title,x,y+52);
  });
  [0,.35,.7,1].forEach((w,i)=>{renderer.animator.draw(c,{kind:'sheep',sprite:'brinebell_sheep',x:170+i*220,y:1030,faceX:1,faceY:1,woolGrowth:w,animationAction:'freeze'},0,120);c.fillStyle='#354d40';c.font='15px sans-serif';c.fillText(Math.round(w*100)+'% fleece',170+i*220,1070);});
  renderer.animator.draw(c,{kind:'sheep',sprite:'brinebell_black_sheep',x:1050,y:1030,faceX:1,faceY:1,animationAction:'freeze'},0,120);
  images['00-native-character-concepts']=board.toDataURL();
  const study=document.createElement('canvas');study.width=850;study.height=280;const pen=study.getContext('2d');
  pen.fillStyle='#e7dcc0';pen.fillRect(0,0,850,280);pen.fillStyle='#354d40';pen.font='18px Georgia';pen.fillText('Fenna Rusk · face and braid study',22,32);
  for(const [i,[fx,fy]] of [[0,1],[1,1],[1,0],[0,-1]].entries()){
   renderer.animator.draw(pen,{...town.brinebellActors(g)[0],faceStudy:true,x:120+i*195,y:240,faceX:fx,faceY:fy,moving:false,animationAction:'idle'},0,223);
  }
  images['11-fenna-study']=study.toDataURL();
  const cast=town.brinebellActors(g),{directionVector}=await load('player-motion');
  for(let group=0;group<Math.ceil(cast.length/5);group++){
   const turns=document.createElement('canvas');turns.width=1080;turns.height=Math.min(5,cast.length-group*5)*157+25;
   const tc=turns.getContext('2d');tc.fillStyle='#e8dec8';tc.fillRect(0,0,turns.width,turns.height);
   for(let row=0;row<5&&group*5+row<cast.length;row++){
    const actor=cast[group*5+row],signatures=new Set();
    tc.fillStyle='#344b3c';tc.font='17px Georgia';tc.fillText(actor.name,12,85+row*157);
    for(let facing=0;facing<8;facing++){
     const [faceX,faceY]=directionVector(facing),x=220+facing*113,y=153+row*157;
     renderer.animator.draw(tc,{...actor,faceX,faceY,x,y,animationAction:'idle',playerFrame:0},0,155);
     const pix=tc.getImageData(x-54,y-139,108,139).data;
     let hash=2166136261,n=0;for(let i=0;i<pix.length;i+=4)if(pix[i]!==232){hash=Math.imul(hash^pix[i],16777619);n++;}
     expect(n>1400,actor.name+' renders in '+['S','SW','W','NW','N','NE','E','SE'][facing]);
     signatures.add(hash);
    }
    expect(signatures.size===8,actor.name+' has eight distinct rendered facings');
   }
   images['15-turnarounds-'+(group+1)]=turns.toDataURL();
  }
  {
  const {tradeAction}=await load('brinebell-trade-motion');
  const study=document.createElement('canvas');study.width=1280;study.height=1040;
  const pen=study.getContext('2d');pen.fillStyle='#e5dfca';pen.fillRect(0,0,1280,780);
  for(const [i,actor] of cast.entries()){
   const key=actor.brinebellSpec.key,rig=RIG_SUBJECTS[actor.id],job=key==='jory'?'play_violin':key==='tam'?'scull_oar':tradeAction(key);
   expect(!!rig.data.clips[job],actor.name+' has editable trade grips');
   const col=i%5,row=Math.floor(i/5),ox=col*256+59,oy=row*260+178;
   for(let poseIndex=0;poseIndex<2;poseIndex++){
    pen.save();pen.translate(ox+poseIndex*108,oy);pen.scale(3.5,3.5);
    rig.draw(pen,{...actor,faceX:poseIndex?-.7:.7,faceY:1,animationAction:poseIndex?job:'walk',moving:!poseIndex,playerFrame:poseIndex?4:2},.5);
    pen.restore();
   }
   pen.fillStyle='#364a40';pen.font='16px Georgia';pen.fillText(actor.name,col*256+16,oy+29);
  }
  images['23-villager-work-poses']=study.toDataURL();
  }
  const {captureLayers,releaseLayers,capturedLayers}=await load('render-order');
  const rig=RIG_SUBJECTS.brinebell_fenna,editModel=rig.defaults(),preview=document.createElement('canvas');
  preview.width=preview.height=256;const surface=preview.getContext('2d');surface.translate(104,190);surface.scale(4,4);
  const actor={...cast[0],faceX:0,faceY:1,playerFrame:0};
  captureLayers(editModel);
  try{rig.draw(surface,actor,0,editModel);}finally{releaseLayers(editModel);}
  const selected=capturedLayers(editModel,0);
  samples.rigLayers=selected.map(q=>[q.id,q.bones,q.sprite?.pixels?.some(Boolean)]);
  expect(selected.length>10&&['head','handL','handR','footL','footR'].every(j=>selected.some(part=>part.bones?.includes(j)&&part.sprite.pixels.some(Boolean))),'Studio exposes separate painted head, hand, foot, clothing and gear layers');
  const mask=selected.find(part=>part.id==='Head and headwear')?.id||selected.find(part=>part.bone==='head').id;editModel.boneSprites={[mask]:{0:{x:0,y:0,width:1,height:1,palette:['transparent','#ff00ff'],pixels:[1]}}};
  surface.clearRect(-26,-47.5,64,64);rig.draw(surface,actor,0,editModel);
  const sample=surface.getImageData(0,0,256,256).data;
  expect(sample.some((v,i)=>i%4===0&&v===255&&sample[i+1]===0&&sample[i+2]===255),'A painted Studio head override reaches the cast renderer');
  const [{Designer},{EVENTS}]=await Promise.all([load('designer'),load('core')]);
  const studioUI=new Designer(tools.assets,EVENTS,items.ITEMS,()=>{});studioUI.tab='Players';studioUI.open();
  const studio=studioUI.playerStudio,picker=studio.$('.ps-subject');
  picker.value='brinebell_jory';picker.dispatchEvent(new Event('change'));
  studio.clip='play_violin';studio.frame=6;studio.bones=false;studio.refresh();studio.animate(0);
  expect(studio.subject==='brinebell_jory'&&studio.model.clips.play_violin&&studio.surface.width===384,'Animation Studio opens Jory’s violin clip at four-times working density');
  images['17-animation-studio']=studio.$('.ps-canvas').toDataURL();studioUI.dialog.close();
  expect(town.brinebellActors(g).length===17,'All seventeen villagers are native actors');
  expect(Object.keys(RIG_SUBJECTS).filter(id=>id.startsWith('brinebell')).length===20,'Studio exposes seventeen villagers and three sheep forms');
  expect(town.brinebellState(g).sheep.filter(s=>s.blackWool).length===1,'The flock contains exactly one black sheep');
  const talk=key=>{
   const npc=town.brinebellActors(g).find(a=>a.id==='brinebell_'+key);
   place(npc.x,npc.y+30);g.update(.05,{keyboard:{interact:true}});g.update(.05,{keyboard:{}});
   expect(p.ui?.brinebell===npc.id,'Normal Interact opens '+npc.name+'’s dialogue');
  };
  const choose=action=>{
   const view=town.brinebellDialogue(g,p),i=view.choices.findIndex(c=>c.action===action);
   expect(i>=0,'Dialogue offers '+action);
   g.inventoryAction(p,'choice:'+i);
  };
  const rowan=cast.find(a=>a.id==='brinebell_rowan');
  const native=cast.find(a=>a.id==='brinebell_rowan_native');
  expect(native.y===rowan.y&&native.x-rowan.x>30&&native.x-rowan.x<40,'Both Rowans stand side by side in Bell Square');
  place(native.x+64,native.y+19);
  shot('rowan-square',rowan.x+17,rowan.y-12,1.85);
  const pair=document.createElement('canvas');pair.width=520;pair.height=254;
  const pairPen=pair.getContext('2d');pairPen.fillStyle='#e8dec8';pairPen.fillRect(0,0,520,254);
  for(const [i,npc] of [rowan,native].entries()){
   renderer.animator.draw(pairPen,{...npc,x:130+i*260,y:205,faceX:0,faceY:1,animationAction:'idle',playerFrame:0},0,200*npc.brinebellSpec.scale);
   pairPen.fillStyle='#344b3c';pairPen.font='17px Georgia';pairPen.textAlign='center';pairPen.fillText(i?'Wildbound':'Original',130+i*260,237);
  }
  images['rowan-pair']=pair.toDataURL();
  for(const variant of [rowan,native]){
  const walk=document.createElement('canvas'),frames=RIG_SUBJECTS[rowan.id].data.clips.walk.length;
  walk.width=frames*52;walk.height=8*76;
  const wc=walk.getContext('2d');wc.fillStyle='#7eb965';wc.fillRect(0,0,walk.width,walk.height);
  for(let i=0;i<8;i++)for(let f=0;f<frames;f++){
   const [faceX,faceY]=directionVector(i);
   renderer.animator.draw(wc,{...variant,x:26+f*52,y:66+i*76,faceX,faceY,walking:true,moving:true,animationAction:'walk',playerFrame:f},0,65);
  }
  images[variant.id+'-walk']=walk.toDataURL();
  }
  talk('rowan_native');choose('household-story');
  expect(town.brinebellDialogue(g,p).text.includes('window'),'Wildbound Rowan has separate dialogue');
  town.brinebellDialogueAction(g,p,'close');
  talk('rowan');choose('household-story');
  expect(town.brinebellDialogue(g,p).text.includes('Copper Gull'),'Rowan shares an inn story');
  town.brinebellDialogueAction(g,p,'close');
  const jory=town.brinebellActors(g).find(a=>a.id==='brinebell_jory');
  talk('jory');let sound=null;g.onSound=event=>{sound=event;};
  choose('fiddle');const songStart=g.sky.elapsed;town.tickBrinebell(g,.02);
  expect(jory.animationAction==='play_violin'&&sound?.files?.[0].endsWith('brinebell-fiddle.wav'),'Jory starts the animated and audible original fiddle reel');
  const {GameAudio}=await load('audio'),mixer=new GameAudio();
  mixer.unlock();mixer.listeners=[p];mixer.game=g;
  const voice=await mixer.play(sound,jory);
  expect(voice&&Math.abs(voice.buffer.duration-10)<.001&&voice.playbackRate.value===1,'The real desktop mixer decodes and plays the ten-second fiddle recording at concert pitch');
  await mixer.ctx.close();
  p.x+=39;shot('12-jory-plays',jory.x,jory.y-15,1.35);
  const strokes=document.createElement('canvas');strokes.width=924;strokes.height=226;const vc=strokes.getContext('2d');
  vc.fillStyle='#e8dec8';vc.fillRect(0,0,924,226);const poses=new Set();
  for(const [i,frame] of [0,2,4,6,8,10].entries()){
   renderer.animator.draw(vc,{...jory,x:77+i*154,y:198,faceX:0,faceY:1,playerFrame:frame},0,199);
   const px=vc.getImageData(i*154+31,55,92,90).data;let h=5381;for(let k=0;k<px.length;k+=4)h=Math.imul(h,33)^px[k];poses.add(h);
  }
  expect(poses.size>=4,'The bowing arm travels through distinct downstroke and upstroke frames');images['16-jory-bowing']=strokes.toDataURL();
  g.sky.elapsed+=9.9;town.tickBrinebell(g,.02);
  expect(jory.animationAction==='play_violin','The fiddle performance continues through 9.9 seconds');
  g.sky.elapsed+=.11;town.tickBrinebell(g,.02);
  const music=await load('brinebell-fiddle');
  expect(music.fiddleExperience(g,p,20)===21,'Nearby player gains five percent more XP after the tune');
  expect(music.fiddleExperience(g,{id:'unbuffed'},20)===20,'A listener without the buff has normal XP');
  const orb={x:p.x,y:p.y,amount:3,readyAt:0},previousXP=p.xp;g.xpOrbs.push(orb);g.collectXP(p,orb);
  expect(Math.abs(p.xp-previousXP-3.15)<.000001,'The standard XP pickup awards the complete fractional five percent bonus');
  g.sky.elapsed+=181;expect(music.fiddleExperience(g,p,20)===20,'The lighthearted buff expires');
  g.sky.elapsed=songStart;delete p.npcQuests.brinebell.happyUntil;
  talk('pip');choose('lost');choose('shears');
  expect(items.count(p,'brinebell_shears')===1,'Pip grants usable sheep shears');
  const lost=town.brinebellState(g).lost;
  place(lost.x,lost.y+20);items.take(p.inventory,'apple',items.count(p,'apple'));
  town.interactBrinebell(g,p);expect(!lost.following,'The lost sheep requires an apple');
  talk('fenna');choose('apple');choose('crush');
  shot('05-fenna-dialogue',p.x,p.y,.72);
  const apples=items.count(p,'apple');
  place(lost.x,lost.y+20);g.update(.05,{keyboard:{interact:true}});g.update(.05,{keyboard:{}});
  expect(lost.following&&items.count(p,'apple')===apples-1,'Offering an apple consumes one and starts following');
  expect(Math.abs(lost.followUntil-t.time-180)<.2,'The apple follow contract lasts three minutes');
  const followedX=lost.x;
  place(lost.x+160,lost.y+35);t.time+=3;
  for(let i=0;i<20;i++){t.time+=.05;town.tickBrinebell(g,.05);}
  expect(lost.x>followedX+10,'The sheep walks after the explorer');
  shot('06-lost-sheep-following',lost.x,lost.y,.8);
  t.time=lost.followUntil+.01;town.tickBrinebell(g,.05);
  expect(!lost.following,'The sheep stops following after the timer expires');
  place(lost.x,lost.y+20);town.interactBrinebell(g,p);expect(lost.following,'A fresh apple restarts following');
  Object.assign(lost,layout.BRINEBELL_GATE);place(lost.x,lost.y+20);town.tickBrinebell(g,.05);
  expect(town.brinebellState(g).returned&&p.npcQuests.brinebell.lost==='returned','Returning the sheep to the field completes recovery');
  talk('pip');choose('lost-reward');
  expect(items.count(p,'brinebell_wool')===2,'The shepherd awards recovery fleece once');
  const sheep=town.brinebellState(g).sheep[0];
  p.equipment.hand1='brinebell_shears';place(sheep.x,sheep.y+16);
  g.update(.05,{keyboard:{interact:true}});g.update(.05,{keyboard:{}});
  expect(sheep.shornAt!=null&&items.count(p,'brinebell_wool')===3,'Normal Interact shears fleece into the backpack');
  const before=items.count(p,'brinebell_wool');town.interactBrinebell(g,p);
  expect(items.count(p,'brinebell_wool')===before,'Freshly shorn sheep cannot produce repeated fleece');
  const savedClock=g.sky.elapsed;g.sky.elapsed=sheep.shornAt+480*1.5;
  expect(Math.abs(town.sheepWool(g,sheep)-.5)<.001,'Wool reaches half thickness in one and a half game days');
  g.sky.elapsed=sheep.shornAt+480*3;expect(town.sheepWool(g,sheep)===1,'Wool fully regrows in three game days');g.sky.elapsed=savedClock;
  const pack=p.inventory;p.inventory=Array.from({length:32},()=>({type:'stone',qty:999}));
  const other=town.brinebellState(g).sheep[1];place(other.x,other.y+15);town.interactBrinebell(g,p);
  expect(other.shornAt==null,'A full backpack preserves the unsheared fleece');p.inventory=pack;
  talk('ada');choose('ship-start');choose('ship-repair-0');
  expect(p.npcQuests.brinebell.ship==='repair','A ship stays locked until all repair materials are earned');
  talk('dessa');choose('errand-start');choose('errand-finish');
  talk('nella');choose('errand-start');choose('errand-finish');
  talk('fenna');for(let i=0;i<6;i++)choose('apple');
  talk('pell');choose('errand-start');choose('errand-finish');
  talk('bram');choose('errand-start');choose('errand-finish');
  talk('ada');
  for(let stage=0;stage<5;stage++){choose('ship-repair-'+stage);expect(p.npcQuests.brinebell.repairStage===stage+1,'Ada completes repair '+(stage+1));
   const loc=stage<3?S(277,452):{x:layout.OWNED_PIER.seaX,y:layout.OWNED_PIER.seaY};shot('repair-'+(stage+1),loc.x,loc.y-28,1.3);}
  expect(items.count(p,'brinebell_deed')===1,'Ada hands over the schooner deed');
  expect(p.npcQuests.brinebell.ship==='owned','The fifth repair transfers the finished schooner');
  const explorerId=p.id,explorerName=p.name;
  place(layout.OWNED_PIER.x,layout.OWNED_PIER.y);expect(boats.interactBrinebellBoat(g,p)&&p.brinebellBoat,'The earned skiff can be boarded from the harbor');
  const boat=boats.brinebellBoats(g).find(b=>b.id===p.brinebellBoat),start=boat.x;
  g.update(.05,{keyboard:{x:1}});g.update(.05,{keyboard:{x:1}});
  expect(boat.x>start,'Native movement input drives the owned boat');
  shot('07-owned-skiff-sailing',boat.x,boat.y,.65);
  const checkpoint=JSON.parse(JSON.stringify(saveSession(g))),restored=restoreSession(checkpoint);
  expect(restored.players[0].brinebellBoat===boat.id&&restored.trainTest.brinebell.boats.some(b=>b.id===boat.id),'Saving aboard preserves boat ownership and position');
  expect(town.brinebellActors(restored).filter(a=>a.id===rowan.id).length===1,'The chartmaker survives an expedition checkpoint');
  expect(town.brinebellActors(restored).filter(a=>a.id===native.id).length===1,'Native Rowan survives a checkpoint');
  expect(restored.trainTest.cutHarborPlants?.[lavender.id],'Cut lavender survives a checkpoint');
  expect(restored.trainTest.brinebell.sheep[0].shornAt===sheep.shornAt,'Fleece growth survives the expedition checkpoint');
  expect(restored.players[0].npcQuests.brinebell.lost==='done','Quest completion survives saving');
  boats.interactBrinebellBoat(g,p);
  expect(!p.brinebellBoat&&!p.swimming,'Interact at the dock disembarks safely');
  for(const id of ['westhaven','islebell','southbank']){
   const home=layout.BRINEBELL_DOCKS[0];place(home.x,home.y);
   expect(boats.startBrinebellVoyage(g,p,id),'The ferry accepts the '+id+' crossing');
   const ferry=boats.brinebellBoats(g).find(b=>b.ferry);
   const {deepHull}=await load('brinebell-schooner');
   const points=[{x:ferry.x,y:ferry.y},...ferry.route],dry=[];
   for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],steps=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/32);
    for(let j=0;j<=steps;j++){const x=a.x+(b.x-a.x)*j/steps,y=a.y+(b.y-a.y)*j/steps;if(!deepHull((x,y)=>terrain.wildLandsSurface(d,x,y),x,y,Math.atan2(b.y-a.y,b.x-a.x)))dry.push({x,y});}
   }
   samples[id+'DryRoutePoints']=dry.slice(0,4);
   if(id==='westhaven'){for(let i=0;i<142;i++)boats.tickBrinebellBoats(g,.1);shot('22-reedwake-under-sail',ferry.x,ferry.y-30,1.7);}
   expect(dry.length===0,'The '+id+' ferry route stays on water');
   for(let i=0;i<2200&&ferry.route;i++)boats.tickBrinebellBoats(g,.1);
   expect(ferry.dock===id&&!p.brinebellBoat&&!p.swimming,'The ferry arrives and disembarks at '+id);
   shot('08-ferry-'+id,p.x,p.y,.55);
   expect(boats.startBrinebellVoyage(g,p,'brinebell'),'The ferry offers a return from '+id);
   for(let i=0;i<2200&&ferry.route;i++)boats.tickBrinebellBoats(g,.1);
   expect(ferry.dock==='brinebell','The return ferry reaches Brinebell');
   expect(p.id===explorerId&&p.name===explorerName,'Returning from '+id+' preserves the explorer and their deed');
  }
  const {deepHull}=await load('brinebell-schooner');
  for(const dock of layout.BRINEBELL_DOCKS){
   const x=dock.pierX??dock.x,y=dock.pierY??dock.y;
   const positions=[];
   for(let dy=-105;dy<=105;dy+=15)for(let dx=-115;dx<=115;dx+=15)positions.push({x:x+dx,y:y+dy});
   const near=positions.find(q=>deepHull((x,y)=>terrain.wildLandsSurface(d,x,y),q.x,q.y,0));
   expect(!!near,dock.name+' has a deep approach');
   // A network/save tick may replace the runtime boat list with restored records.
   const moored=boats.brinebellBoats(g).find(b=>b.id===boat.id);
   Object.assign(moored,{dock:dock.id,berthVersion:0,speed:0});boats.brinebellBoats(g);
   expect(deepHull((xx,yy)=>terrain.wildLandsSurface(d,xx,yy),moored.x,moored.y,moored.heading),dock.name+' moors the entire owned hull in navigable water');
   place(x,y);const boarded=boats.interactBrinebellBoat(g,p);
   samples[dock.id+'Owned']={boarded,aboard:p.brinebellBoat,owner:moored.owner,dock:moored.dock,point:[moored.x,moored.y]};
   expect(boarded&&p.brinebellBoat===moored.id,dock.name+' boards the deed holder');
   boats.interactBrinebellBoat(g,p);expect(!p.brinebellBoat&&moored.dock===dock.id&&Math.hypot(p.x-x,p.y-y)<1,dock.name+' disembarks onto its pier');
  }
  for(const dock of layout.BRINEBELL_DOCKS){samples[dock.id]={land:terrain.wildLandsSurface(d,dock.x,dock.y),sea:terrain.wildLandsSurface(d,dock.seaX+50,dock.seaY+50)};}
  const {BRINEBELL_DETAILS,referencePoint}=await load('brinebell-reference-plan');
  const {drawBrinebellFixture}=await load('brinebell-fixture-art');
  const {drawHarborBuilding}=await load('brinebell-buildings-art');
  const {drawBrinebellGround,brinebellSubjects}=await load('brinebell-art');
  const {drawHarborTree}=await load('brinebell-ground-art');
  const {drawSchooner}=await load('brinebell-schooner');
  const houses=layout.brinebellBuildings(d);
  const gallery=document.createElement('canvas');gallery.width=7*150;gallery.height=6*123;
  const galleryPen=gallery.getContext('2d'),tile=document.createElement('canvas');tile.width=146;tile.height=99;
  const brush=tile.getContext('2d',{willReadFrequently:true});
  // Test all new designs through the same cached painter as Live Edit.
  const marks=new Set();
  for(const obj of houses.flatMap(h=>h.furniture).filter(f=>f.harborTrade)){
   const paint=(done=false)=>{
    brush.reset();brush.scale(Math.min(1,140/obj.w),Math.min(1,95/(obj.h+obj.artLift)));
    drawBrinebellFixture(brush,{...obj,x:1,y:obj.artLift+1},{players:done?[{npcQuests:{brinebell:{crush:'done',ship:'owned',lost:'done'}}}]:[]});
    return tile.toDataURL();
   };
   const mark=paint();
   expect(!marks.has(mark)&&mark.length>540,'Distinct painted furnishing · '+obj.brinebellPart);
   marks.add(mark);
   if(['scarfChest','shipModel','lambSampler'].includes(obj.brinebellPart))
    expect(mark!==paint(true),'Earned keepsake changes · '+obj.brinebellPart);
  }
  expect(marks.size===60,'All fifteen households have four original pieces');
  for(const [i,detail] of BRINEBELL_DETAILS.entries()){
   if(i%42===0){galleryPen.fillStyle='#e8e1cf';galleryPen.fillRect(0,0,gallery.width,gallery.height);}
   brush.reset();brush.imageSmoothingEnabled=false;
   const building=houses.find(o=>o.referenceId===detail.id);
   const obj=houses.flatMap(h=>h.furniture).find(o=>o.referenceId===detail.id);
   const tree=houses.flatMap(h=>h.trees).find(o=>o.referenceId===detail.id);
   const frame=(x,y,w,h)=>{const z=Math.min(142/w,95/h,2);brush.translate(73,49);brush.scale(z,z);brush.translate(-x,-y);};
   if(obj){
    frame(obj.x+obj.w/2,obj.y+(obj.h-obj.artLift)/2,obj.w,obj.h+obj.artLift);drawBrinebellFixture(brush,obj,g);
   }else if(building){
    const f=building.base;frame(f.x+f.w/2,f.y+f.h/2-52,f.w+32,f.h+145);drawHarborBuilding(brush,building);
   }else if(tree){
    frame(tree.x,tree.y-63,140,142);drawHarborTree(brush,tree,g,true);
   }else if(detail.number>=113&&detail.number<=118&&detail.number!==116){
    const ferry=[114,116,118].includes(detail.number),heading=ferry?-.27:.16;
    frame(0,-36,149,108);drawSchooner(brush,{x:0,y:0,heading,ferry,dock:detail.number===115?'brinebell':null},2);
   }else{
    const h=houses.find(h=>h.key===detail.owner);
    const home=layout.BRINEBELL_DOCKS[0];
    const overrides={1:S(317,160),2:layout.BRINEBELL,3:S(870,165),6:S(800,348),7:S(72,493),8:S(302,500),
     9:S(440,510),10:S(211,510),11:S(54,525),14:S(383,2),16:S(131,149),17:town.brinebellState(g).sheep.find(s=>s.shornAt==null),
     116:{x:(home.x+home.seaX)/2,y:(home.y+home.seaY)/2},121:layout.BRINEBELL,125:S(991,144)};
    let q=overrides[detail.number]||referencePoint(detail.u,detail.v);
    if(detail.number===17){brush.fillStyle='#718746';brush.fillRect(0,0,tile.width,tile.height);}
    if(detail.number===72)q={x:h.base.x+h.base.w*.18,y:h.base.y+.4*h.base.h-51};
    if(detail.number===93)q={x:h.base.x+h.base.w*.76,y:h.base.y-45};
    if(detail.number===107)q={x:h.base.x+h.base.w*.5,y:h.base.y+h.base.h-113};
    if(detail.number===84)q={x:h.x,y:h.y};
    if(detail.number===126){const bakery=houses.find(h=>h.key==='bakery');q={x:bakery.x,y:bakery.y-50};}
    const w=detail.number===116?340:detail.number===125?230:detail.number===14?180:125,H=w*tile.height/tile.width;
    const bounds={left:q.x-w/2,right:q.x+w/2,top:q.y-H/2,bottom:q.y+H/2};
    frame(q.x,q.y,w,H);drawBrinebellGround(brush,g,bounds);
    if([2,121].includes(detail.number))drawBrinebellFixture(brush,bell,g);
    for(const subject of brinebellSubjects(g,bounds,renderer.animator,[p.id]).sort((a,b)=>a.depth-b.depth))subject.brinebellPaint(brush);

   }
   const pixels=brush.getImageData(0,0,tile.width,tile.height).data;
   let painted=0;for(let k=3;k<pixels.length;k+=4)if(pixels[k])painted++;
   expect(painted>8,'Reference '+detail.number+' renders · '+detail.name);
   const ix=(i%7)*150,iy=Math.floor((i%42)/7)*123;
   galleryPen.drawImage(tile,ix+2,iy+2);galleryPen.fillStyle='#35403a';galleryPen.font='12px monospace';
   galleryPen.fillText(String(detail.number).padStart(3,'0')+' '+detail.kind,ix+4,iy+116);
   if(i%42===41)images['survey-'+String(i-40).padStart(3,'0')+'-'+(i+1)]=gallery.toDataURL();
  }
  return {checks,images,samples};
 } catch(e){return {checks,images,samples,failure:e.stack};}
}
