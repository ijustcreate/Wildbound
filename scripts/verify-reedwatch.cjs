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
const output=path.join(root,'test-output','reedwatch',base===root?'source':'packaged');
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
  const {images,...verification}=await win.webContents.executeJavaScript(`(${survey})()`);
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

async function survey(){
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
 const shot=(name,x,y,zoom)=>{renderer.trainScene=null;renderer.cameraZoomFloor=.02;g.trainTest.noticeUntil=0;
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
  const t=g.trainTest,d=t.design;t.preparing=false;g.sky.elapsed=118;
  expect(wildLandsTravel(g,'bayou-camp').ok,'Arrive at the existing Reedwatch map destination');
  const route=[[13262,2444],[13411,2444],[13411,2606],[13569,2606],[13569,2464],[13634,2464],[13647,2365]];
  for(const [x,y] of route){
   for(let i=0;i<150&&Math.hypot(x-p.x,y-p.y)>.05;i++){
    const dx=x-p.x,dy=y-p.y,k=Math.min(1,4/Math.hypot(dx,dy));g.moveActor(p,dx*k,dy*k);
   }
   expect(Math.hypot(x-p.x,y-p.y)<.05&&!p.swimming&&wildLandsSurface(d,x,y)==='grass','Walk dry to '+x+', '+y);
  }
  shot('01-reedwatch-overview',13450,2447,.79);
  shot('02-flooded-shrine',13615,2375,1);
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
  return {checks,images};
 }catch(error){return {checks,images,failure:error.stack};}
}
