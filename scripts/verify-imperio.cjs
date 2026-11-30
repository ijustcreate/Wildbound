const {app,BrowserWindow}=require('electron');
const {mkdirSync,mkdtempSync,writeFileSync}=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');

const root=path.resolve(__dirname,'..');
const source=path.resolve(process.env.WILDBOUND_VERIFY_APP||root);
const releaseFolder=path.basename(path.resolve(source,'../../..'));
const build=/^\d+\.\d+\.\d+$/.test(releaseFolder)?releaseFolder:null;
const output=path.join(root,'test-output','imperio',source===root?'':build||'packaged');
mkdirSync(output,{recursive:true});
app.setPath('userData',mkdtempSync(path.join(tmpdir(),'wildbound-imperio-')));
app.commandLine.appendSwitch('mute-audio');

app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1260,height:820,useContentSize:true,
  webPreferences:{offscreen:true,backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const errors=[];
 win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 const run=script=>win.webContents.executeJavaScript(script);
 const timer=setTimeout(()=>app.exit(2),100000);
 try{
  await win.loadFile(path.join(source,'index.html'),{query:{tools:'1'}});
  await run(`(${playtest})()`);
  for(const stage of ['cast','flee']){
   await run(`imperioQa.${stage}()`);
   await run('imperioQa.waitForPaint()');
   writeFileSync(path.join(output,stage+'.png'),(await win.webContents.capturePage()).toPNG());
  }
  const report={source,build,muted:win.webContents.isAudioMuted(),errors,checks:await run('imperioQa.checks')};
  writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));
  if(errors.length)throw Error(errors.join('\n'));
  console.log(JSON.stringify(report));app.exit(0);
 }catch(error){console.error(error.stack,errors);app.exit(1);}
 finally{clearTimeout(timer);}
});

async function playtest(){
 await wildboundBoot.ready;
 const raf=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=()=>0;
 await new Promise(resolve=>raf(resolve));
 const loading=document.querySelector('#creature-motion-loading');
 if(loading&&!loading.hidden)await new Promise(resolve=>{
  const observer=new MutationObserver(()=>{if(loading.hidden){observer.disconnect();resolve();}});
  observer.observe(loading,{attributes:true,attributeFilter:['hidden']});
 });
 const {Game}=await import('./src/core.mjs');
 const {Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs');
 const {switchWildLandsLayer}=await import('./src/wild-lands-world.mjs');
 const {hogwartsCastActors}=await import('./src/hogwarts-cast.mjs');
 const {hogwartsWorldPoint}=await import('./src/hogwarts-coordinates.mjs');
 const {clearShot}=await import('./src/navigation.mjs');
 const {rangedLaunchOrigin,rangedRenderSize}=await import('./src/ranged-launch.mjs');
 const tools=wildboundPolishTest,checks=[];
 const check=(condition,message)=>{if(!condition)throw Error(message);checks.push(message);};
 const game=new Game(()=>.42,{deferWorld:true});
 game.addPlayer('pad:0','Wand Explorer');
 game.phase='play';game.openingBoard=false;game.persist=()=>{};
 game.spriteLibrary=tools.assets.library;
 check(enterWildLands(game,{persistent:true}).ok,'Normal Wild Lands entry');
 const player=game.players[0],train=game.trainTest;
 train.terrainStream?.worker.terminate();
 delete train.terrainStream;
 train.streamDisabled=true;train.preparing=false;train.noticeUntil=0;
 switchWildLandsLayer(game,'hogwarts-floor-1');
 const actorSnapshots=hogwartsCastActors(game);
 const visibleActor=actorSnapshots.find(actor=>actor.hp>0);
 check(visibleActor,'Scheduled Hogwarts residents are present');
 let target=null,aim=null;
 player.equipment.hand1='dark_lord_wand';player.mana=100;
 for(const actor of actorSnapshots){
  for(let i=0;i<16&&!target;i++){
   const angle=i*Math.PI/8,x=Math.cos(angle),y=Math.sin(angle);
   Object.assign(player,{x:actor.x-x*67,y:actor.y-y*67,faceX:x,faceY:y});
   if(game.blocked(player.x,player.y,9,false,false,false,0))continue;
   const origin=rangedLaunchOrigin(player,game.time,'magic',{slot:'hand1',size:rangedRenderSize(game)});
   if(clearShot(game,origin,actor)){target=actor;aim={aimX:x,aimY:y};}
  }
  if(target)break;
 }
 check(target,'Clear line from a walkable position to the resident');
 tools.game=game;tools.show('play');
 const renderer=new Renderer(document.querySelector('#game-canvas'),tools.assets);
 tools.renderer=renderer;
 const draw=()=>{
  renderer.trainScene=null;
  for(let frame=0;frame<3;frame++)renderer.draw(game,1/30);
  tools.heroUI.draw(game,renderer);
 };
 const update=input=>game.update(1/60,{'pad:0':input});
 const waitForPaint=()=>new Promise(resolve=>raf(()=>raf(()=>setTimeout(resolve,70))));
 let actual;
 window.imperioQa={checks,waitForPaint,
  cast(){
   for(let n=0;n<15;n++)update({block:true,attack:true,...aim});
   update({block:true,attack:false,...aim});
   const curse=game.spells.find(bolt=>bolt.imperioTarget!==undefined);
   check(curse,'Simulated aim and cast inputs create an Imperio bolt');
   actual=train.imperioResidents.find(actor=>actor.id===curse.imperioTarget);
   check(player.imperioTextUntil>game.time,'Caster speech is active');
   for(let n=0;n<24;n++)update({});
   check(actual.imperio?.phase==='bound','The existing resident joins as a temporary ally');
   const pose=hogwartsWorldPoint(actual);
   check(Math.hypot(pose.x-player.x,pose.y-player.y)<77,'Bound actor follows in the same castle map');
   draw();
  },
  flee(){
   const former=hogwartsWorldPoint(actual);
   game.time=actual.imperio.until;
   for(let n=0;n<5;n++)update({});
   check(actual.imperio?.phase==='flee','One-minute expiration starts the flee');
   check(Math.hypot(actual.x+10500-former.x,actual.y+11000-former.y)>1,'Resident runs away in the regular floor collision');
   draw();
  },
 };
}
