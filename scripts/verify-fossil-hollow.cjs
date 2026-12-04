// Run with Node. To inspect a numbered package, set MOONVEIL_CAPTURE_APP to its resources/app folder.
const {app,BrowserWindow}=require('electron');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const output=path.join(root,'test-output','void-moonveil');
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
   const showPanel=(name,selector,expected)=>{
    tools.updateHud();tools.heroUI.draw(game,draw);
    const el=document.querySelector(selector);
    check(el?.textContent.includes(expected),'visible '+name);
    return name;
   };
   const showItem=(name,type,label)=>{
    const index=p.inventory.findIndex(item=>item?.type===type);check(index>=0,label+' in backpack');
    p.ui={panel:'pack',index};tools.updateHud();tools.heroUI.draw(game,draw);
    const slot=document.querySelector('[data-mode="pack"][data-index="'+index+'"]');
    check(slot?.getAttribute('aria-label')?.includes(label),'selected '+label);
    slot.dispatchEvent(new Event('pointerenter'));slot.showItemTooltip();
    return showPanel(name,'.item-tooltip',label);
   };
   plane(false);at(CAMP,10,10);check(trainInteraction(game,p),'light campfire');
   check(t.fossilCamp.fireUntil===t.time+120,'120 second fire');
   p.equipment.hand1=p.equipment.hand2=null;check(!sites.hollowCampPrompt(game,p),'no empty-handed poke');t.time+=114;snap('dying-campfire',CAMP,1.35);
   p.equipment.hand1='sword';check(trainInteraction(game,p)&&t.fossilCamp.fireUntil===t.time+120,'poke');
   snap('northwind-camp',CAMP,1.35);at(site,-30,130);
   const {streamRegion,prepareRailwayView}=await import('./src/railway-stream.mjs');
   const readyGround=async()=>{
    prepareRailwayView(t,{left:site.x-400,top:site.y-250,right:site.x+400,bottom:site.y+250},[p]);
    const end=performance.now()+45000;
    while(!streamRegion(t,p.x,p.y,100)&&performance.now()<end)await new Promise(resolve=>setTimeout(resolve,50));
    check(streamRegion(t,p.x,p.y,100),'collision terrain loaded');
   };
   const walk=(steps,dx,dy)=>{for(let i=0;i<steps;i++)game.moveActor(p,dx,dy);};
   const fadeLevel=()=>Math.min(1,...draw.fossilHollowFade.values());
   at(site,-59,130);await readyGround();walk(60,0,-2.5);
   check(Math.abs(p.y-site.y+20)<5,'walk through the missing rib');snap('fossil-hollow');
   at(site,-36,130);walk(48,0,-2.5);
   check(p.y-site.y>48&&p.y-site.y<90,'grounded rib tip stops the player');
   at(site,-48,42);snap('behind-fossil-ribs',{x:site.x-32,y:site.y+6},1.55,.9);
   check(fadeLevel()<.4,'overlapping fossil layer fades '+fadeLevel());
   at(site,-36,130);snap('in-front-of-fossil-ribs',{x:site.x-32,y:site.y+6},1.55,1.4);
   check(fadeLevel()>.95,'fossil returns to full opacity');
   t.time+=121;check(sites.hollowCampPrompt(game,Object.assign(p,{x:CAMP.x,y:CAMP.y})).includes('LIGHT FIRE'),'fire expires');
   plane(true);at(site,-90,-132);await readyGround();walk(24,0,2.5);
   check(Math.abs(p.y-site.y+72)<4,'walk behind the giant');
   snap('behind-living-moonveil',{x:site.x+42,y:site.y+12},.68,.9);
   check(fadeLevel()<.4,'living coat fades behind player '+fadeLevel());
   const owners=draw.cameraOwnerIds;
   draw.cameraOwnerIds=[-1];drawTrainTest(draw,game,1.4);draw.cameraOwnerIds=owners;
   check(fadeLevel()>.95,'a player outside the current camera does not fade the giant');
   const before=p.y;walk(55,0,2.5);check(p.y>=before&&p.y<site.y-32,'resting flank stops the player');
   at(site,177,-66);drawTrainTest(draw,game,1.4);
   check(fadeLevel()>.95,'open sky between antler branches stays clear');
   at(site,-90,110);snap('in-front-of-living-moonveil',{x:site.x+42,y:site.y+12},.68,1.4);
   check(fadeLevel()>.95,'living coat restores in front');
   at(NOSE,3,78);await readyGround();walk(43,0,-2.5);
   check(p.y>NOSE.y&&p.y<NOSE.y+50,'approach grounded muzzle');snap('sleeping-giant');
   check(trainInteraction(game,p)&&p.ui?.voidMoonveil,'boop from the foot of the muzzle');
   yield showPanel('first-conversation','.npc-dialogue-text','quiet side of my own bones');
   game.inventoryAction(p,'down');check(p.ui.index===1,'dialogue selection');game.inventoryAction(p,'use');check(p.ui.node==='story','lore');
   game.inventoryAction(p,'use');game.inventoryAction(p,'choice:0');check(t.voidMoonveilQuest.stage==='hunt','accept');
   yield showPanel('ritual-instructions','.npc-dialogue-text','inside the ribcage');
   game.inventoryAction(p,'close');t.time+=1;at(NOSE,70,35);snap('awake-giant');
   plane(false);at(MOONVEIL_CIRCLE,0,22);tickMoonveilSanctuary(game);const cat=game.enemies.find(e=>e.runeboundCat&&e.hp>0);
   check(cat,'circle cat');cat.hp=0;cat.killedBy=p.id;game.tickCombatActors(.016);check(t.voidMoonveilQuest.stage==='waiting_wraith','cat defeat hook');
   t.time+=2;tickMoonveilSanctuary(game);
   const early=game.enemies.find(e=>e.smokeMonsterRole==='core'&&e.ritualTrail);
   early.hp=0;game.tickCombatActors(.016);check(t.voidMoonveilQuest.stage==='hunt'&&!game.loot.some(l=>l.type==='void_moonshard'),'failed ritual leaves no shard');
   tickMoonveilSanctuary(game);const retry=game.enemies.find(e=>e.runeboundCat&&e.hp>0);
   check(retry,'cat returns after a misplaced kill');retry.hp=0;retry.killedBy=p.id;game.tickCombatActors(.016);
   t.time+=2;tickMoonveilSanctuary(game);const coreActor=game.enemies.find(e=>e.smokeMonsterRole==='core'&&e.ritualTrail);check(coreActor,'quest wraith');
   const limb=game.enemies.find(e=>e.smokeMonsterCoreId===coreActor.id);Object.assign(limb,{x:site.x,y:site.y,hp:0});game.tickCombatActors(.016);check(t.voidMoonveilQuest.stage==='waiting_wraith','defeating a limb alone cannot complete the ritual');
   const dx=site.x-coreActor.x,dy=site.y-coreActor.y,len=Math.hypot(dx,dy),start={x:coreActor.x,y:coreActor.y};
   for(let i=0;i<3800;i++){
    const f=Math.min(1,i*5.8/len);at({x:start.x+dx*f,y:start.y+dy*f});game.time+=.05;t.time+=.05;
    tickSmokeMonster(game,coreActor,.05);if(f===1&&Math.hypot(coreActor.x-site.x,coreActor.y-site.y)<30)break;
   }
   check(Math.hypot(coreActor.x-site.x,coreActor.y-site.y)<30,'wraith crossed to Northwind');snap('wraith-in-ribcage');
   coreActor.hp=0;game.tickCombatActors(.016);const shard=game.loot.find(l=>l.type==='void_moonshard');
   check(shard&&shard.x===coreActor.x&&shard.y===coreActor.y&&t.voidMoonveilQuest.fossilLit,'core death and shard');snap('awakened-ribs');
   at(shard);check(collectNearbyWorldLoot(game,p),'pick up shard');check(p.inventory.some(i=>i?.type==='void_moonshard'),'shard in backpack');
   yield showItem('cinder-shard-backpack','void_moonshard','Cinder Shard');
   plane(true);at(NOSE,8,8);check(trainInteraction(game,p),'turn in');
   draw.cameraOverride={x:site.x+25,y:site.y+6,zoom:.56};
   yield showPanel('shard-hand-in','.npc-dialogue-text','all the way home');
   game.inventoryAction(p,'choice:0');check(t.voidMoonveilQuest.stage==='done','reward');
   yield showPanel('quest-reward','.npc-dialogue-text','travel beside you');
   game.inventoryAction(p,'close');p.ui={panel:'pack',index:p.inventory.findIndex(i=>i?.type==='void_crystal')};
   yield showItem('void-crystal-backpack','void_crystal','Moonveil Familiar Crystal');
   const crystalSlot=document.querySelector('[data-mode="pack"][aria-label="Moonveil Familiar Crystal"]');
   const icon=crystalSlot.querySelector('canvas');
   const halo=icon.getContext('2d').getImageData(icon.width/2,Math.floor(icon.height/10),1,1).data;
   check(halo[3]>0&&halo[3]<255&&halo[2]>halo[0],'translucent violet halo behind the crystal');
   images['moonveil-familiar-crystal-icon']=icon.toDataURL();
   game.inventoryAction(p,'use');check(p.hunterPet?.voidFamiliar,'summon kit');game.inventoryAction(p,'use');check(!p.hunterPet,'dismiss kit');
   game.inventoryAction(p,'use');p.ui=null;at(NOSE,12,72);Object.assign(p.hunterPet,{x:p.x-43,y:p.y+7,faceX:1,faceY:.4});
   snap('moonveil-kit',{x:p.x-26,y:p.y-12},3.4);
   check(restoreWildLands(snapshotWildLands(t)).voidMoonveilQuest.stage==='done','quest checkpoint');
   at(NOSE,11,15);trainInteraction(game,p);game.inventoryAction(p,'choice:1');check(p.ui.node==='heartbeat','Void heartbeat');
   tools.updateHud();tools.heroUI.draw(game,draw);
   check(document.querySelector('.npc-dialogue-text')?.textContent.includes('heartbeats'),'rendered dialogue');

   yield 'conversation';
   return images;
  })();true`);
  const pages=[];
  for(;;){
   const step=await win.webContents.executeJavaScript('moonveilWalkthrough.next()');
   if(step.done){
    for(const [name,data] of Object.entries(step.value))fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
    console.log('Captured '+[...Object.keys(step.value),...pages].join(', ')+' · audio muted · isolated profile');
    break;
   }
   await win.webContents.executeJavaScript('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
   // The hidden Chromium window can present the previous dialogue for one compositor frame.
   win.webContents.invalidate();
   await new Promise(resolve=>setTimeout(resolve,500));
   if(step.value==='shard-hand-in'){
    // This step changes the map layer and closes the backpack in the same frame.
    await win.webContents.capturePage();
    await win.webContents.executeJavaScript('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
    await new Promise(resolve=>setTimeout(resolve,1400));
   }
   fs.writeFileSync(path.join(output,step.value+'.png'),(await win.webContents.capturePage()).toPNG());
   pages.push(step.value);
  }
  app.exit(0);
 }catch(error){console.error(error.stack);app.exit(1);}
});
