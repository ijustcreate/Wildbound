// Run with Node. To inspect a numbered package, set MOONVEIL_CAPTURE_APP to its resources/app folder.
const {app,BrowserWindow}=require('electron');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const output=path.join(root,'test-output','campsite-feedback');
fs.mkdirSync(output,{recursive:true});
if(!process.versions.electron){
 const {spawnSync}=require('node:child_process'),env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const exe=path.join(root,'node_modules','electron','dist',process.platform==='win32'?'electron.exe':'electron');
 const result=spawnSync(exe,[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:140000,windowsHide:true});
 process.stdout.write(result.stdout||'');process.stderr.write(result.stderr||'');process.exit(result.status??1);
}
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-void-moonveil-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1130,height:780,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 try{
  await win.loadFile(path.join(process.env.MOONVEIL_CAPTURE_APP||root,'index.html'),{query:{tools:'1'}});
  await win.webContents.executeJavaScript('wildboundBoot.ready');
  win.webContents.sendInputEvent({type:'keyDown',keyCode:'Space'});win.webContents.sendInputEvent({type:'keyUp',keyCode:'Space'});
  await win.webContents.executeJavaScript(`window.moonveilWalkthrough=(async function*(){
   const tools=wildboundPolishTest,core=await import('./src/core.mjs'),renderer=await import('./src/render.mjs'),world=await import('./src/wild-lands.mjs'),sites=await import('./src/void-moonveil-quest.mjs'),cam=await import('./src/multiplayer-camera.mjs');cam.saveCameraSettings({...cam.cameraSettings(),minZoom:.25,maxZoom:.48});
   const canvas=document.getElementById('game-canvas'),draw=new renderer.Renderer(canvas,tools.assets),game=new core.Game(()=>.5);
   game.addPlayer('keyboard','Moonveil Explorer');
   await world.enterWildLands(game,{persistent:true,homeStart:true});
   const t=game.trainTest,p=game.players[0],site=sites.FOSSIL_HOLLOW;t.time=13;t.noticeUntil=0;t.notice='';
   game.persist=game.onSound=()=>{};t.preparing=false;t.wildLandsOverview=false;t.design.activeRoom=null;tools.game=game;tools.renderer=draw;tools.show('play');
   const {NOSE,CAMP}=await import('./src/fossil-hollow-art.mjs'),{trainInteraction}=await import('./src/train-test.mjs');
   const {tickMoonveilSanctuary}=await import('./src/wild-runic-sanctuary.mjs'),{MOONVEIL_CIRCLE}=await import('./src/wild-runic-sanctuary-site.mjs');
   const {tickSmokeMonster}=await import('./src/smoke-monster.mjs'),{collectNearbyWorldLoot}=await import('./src/inventory-world.mjs');
   const {snapshotWildLands,restoreWildLands}=await import('./src/wild-lands-session.mjs');
   const {drawTrainTest}=await import('./src/train-world-art.mjs');
   const check=(ok,label)=>{if(!ok)throw Error(label);},images={};
   const {enableExpeditionLayers,focusExpeditionLayer}=await import('./src/expedition-player-layers.mjs');enableExpeditionLayers(game);
   const plane=v=>{p.twilightReality=v;focusExpeditionLayer(game);};
   const at=(point,dx=0,dy=0)=>Object.assign(p,{x:point.x+dx,y:point.y+dy,hp:p.maxHp,ui:null});
   const snap=(name,point={x:site.x+25,y:site.y+6},zoom=.56,elapsed=0)=>{
    draw.cameraOverride={x:point.x,y:point.y,zoom};Object.assign(draw.camera,draw.cameraOverride);draw.cameraZoomFloor=.25;
    // Use the expedition scene directly so the multiplayer camera does not reframe the close-up.
    drawTrainTest(draw,game,elapsed);images[name]=canvas.toDataURL();
   };

   const campApi=await import('./src/wild-campsite.mjs'),motion=await import('./src/player-motion.mjs');
   plane(false);at(CAMP,0,15);check(trainInteraction(game,p),'light');
   const fire=t.fossilCamp;check(motion.playerAction(p)==='interact','native interact pose');
   for(const [dx,dy,name] of [[-61,-29,'left-tent'],[-7,-61,'middle-tent'],[46,-37,'right-tent']]){
    at(CAMP,dx,dy);p.interactAnimation=0;snap(name,CAMP,2.4);
   }
   for(const [dx,dy,name] of [[-29,30,'left-log'],[34,36,'right-log']]){
    at(CAMP,dx,dy);check(trainInteraction(game,p),'sit '+name);
    check(campApi.activeCampLog(game,p),'active '+name);
    check(motion.playerAction(campApi.campLogActor(game,p))==='train_sit','seated clip');
    snap(name,CAMP,2.4);check(campApi.tickCampLog(game,p,{},true,false),'stand');
   }
   at(CAMP,0,18);p.equipment.hand1='sword';check(trainInteraction(game,p),'poke');
   for(const elapsed of [0,.15,.3,.65,1.5]){
    t.time=13+elapsed;p.interactAnimation=Math.max(0,.35-elapsed);
    check((campApi.campsiteFlare(fire,t.time).strength>0)===(elapsed<1.4),'flare timing');
    snap('fire-'+elapsed,CAMP,2.4);
   }
   canvas.style.width='390px';canvas.style.height='844px';draw.resize();snap('portrait',CAMP,2.4);
   return images;
  })();void 0`);
  const result=await win.webContents.executeJavaScript('moonveilWalkthrough.next()');
  for(const [name,data] of Object.entries(result.value))fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
  console.log('PASS: tent approaches, both log seats, stand, interact clip, flare decay and portrait render. Muted isolated Electron.');
  app.exit(0);
 }catch(error){console.error(error.stack);app.exit(1);}
});
