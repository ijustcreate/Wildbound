const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const result=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{env,stdio:'inherit',windowsHide:true,timeout:240000});
 process.exit(result.status??1);
}
const {app,BrowserWindow}=require('electron');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'rainwheel-test-')));
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1280,height:820,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const out=path.join(root,'test-output','rainwheel-terrain');
 fs.mkdirSync(out,{recursive:true});
 let code=0;
 try{
  await win.loadFile(path.join(process.env.RAINWHEEL_APP||root,'index.html'),{query:{tools:'1'}});
  await win.webContents.executeJavaScript('wildboundBoot.ready');
  console.log(await win.webContents.executeJavaScript('('+walkthrough.toString()+')()'));
 }catch(e){console.error(e.stack);code=1;}
 const shots=await win.webContents.executeJavaScript('Object.keys(globalThis.rainwheelShots||{})');
 for(const name of shots){
  const image=await win.webContents.executeJavaScript('rainwheelShots['+JSON.stringify(name)+']');
  fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(image.split(',')[1],'base64'));
 }
 app.exit(code);
});
async function walkthrough(){
 const {Game}=await import('./src/core.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs');
 const {tickTrainTest,trainPrompt,trainWorldBlocked}=await import('./src/train-test.mjs');
 const {rainwheelSite,rainwheelHeight,rainwheelOpen,templeFoot}=await import('./src/rainwheel-site.mjs');
 const {ARCHIVE,CROWN,EYE,tickSurfaceTemple}=await import('./src/rainwheel-temple.mjs');
 const {saveSession,restoreSession}=await import('./src/session.mjs');
 const {Renderer}=await import('./src/render.mjs'),{drawTrainTest}=await import('./src/train-world-art.mjs');
 const {streamRegion}=await import('./src/railway-stream.mjs');
 const {nearbyWildSite}=await import('./src/wild-lands-content.mjs');
 const checks=[],shots=globalThis.rainwheelShots={};
 const ok=(value,label)=>{if(!value)throw Error(label);checks.push(label);};
 const g=new Game(()=>.45);g.addPlayer('keyboard','Explorer');await enterWildLands(g,{persistent:true});
 const t=g.trainTest,p=g.players[0],d=t.design,site=rainwheelSite(d);
 const view=document.createElement('canvas');document.body.appendChild(view);
 view.style.cssText='position:fixed;left:0;top:0;width:1260px;height:800px';
 const renderer=new Renderer(view,wildboundPolishTest.assets);
 Object.assign(p,{x:3300,y:3225,hp:1500,maxHp:1500,ui:null});
 g.persist=g.onSound=()=>{};g.phase='play';t.wildLandsOverview=false;
 const tick=(input={})=>tickTrainTest(g,.05,{keyboard:input});
 const use=()=>{tick();tick({interact:true});};
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 async function shot(name,override){
  renderer.cameraOverride=override||null;renderer.trainScene=null;
  for(let i=0;i<240;i++){drawTrainTest(renderer,g,.016);const loaded=[[3100,2790],[3400,2790],[3100,3240],[3400,3240]].every(([x,y])=>streamRegion(t,x,y,90));if(i>4&&!t.preparing&&loaded&&!t.streamCoverage?.groundPending&&!t.streamCoverage?.propMissing)break;await sleep(90);}
  await sleep(160);drawTrainTest(renderer,g,.016);shots[name]=view.toDataURL();
 }
 async function walk(x,y){
  for(let i=0;i<220;i++){
   const dx=x-p.x,dy=y-p.y,n=Math.hypot(dx,dy);
   if(n<5){tick();return;}
   const startX=p.x,startY=p.y;tick({x:dx/n,y:dy/n});
   if(i>8&&Math.hypot(startX-p.x,startY-p.y)<.1){
    await shot('blocked');throw Error('Walk stopped at '+[Math.round(p.x),Math.round(p.y)]+', heading to '+[x,y]+', support '+p.trainGround+', blocked '+g.blocked(p.x+dx/n*3,p.y+dy/n*3,7,false,true,false,0,0,false,p)+' inputs '+JSON.stringify([p.ui,p.stun,p.rooted,p.swimming,t.preparing]));
   }
  }
  throw Error('Walk timed out heading to '+[x,y]);
 }
 const coffer=templeFoot(site.focus.coffer),desk=templeFoot(site.focus.lectern);
 g.sky.elapsed=95;t.noticeUntil=0;await shot('approach',{x:3300,y:2800,zoom:.43});
 await walk(3300,3160);ok(p.trainGround===7&&!p.room,'South stairs climb from jungle soil to court');
 await shot('waterfall-court');
 await walk(3300,2990);await walk(3300,2930);
 ok(p.trainGround===24&&!p.room,'Central stairs climb onto the outdoor archive');
 ok(nearbyWildSite(g,p)?.id==='jade-court','Original courtyard supply cache remains reachable');
 use();ok(t.wildExploration.opened.has('jade-court'),'Courtyard supply cache still pays out');
 // The site cache now opens the shared chest panel. Close it before walking.
 p.ui=null;
 await walk(3300,2910);await walk(desk.x,2910);await walk(desk.x,desk.y+17);
 for(let i=0;i<4;i++)use();
 ok(p.rainwheelClamp&&p.rainwheelNote.includes('Data'),'Outdoor archive lectern teaches the clamp');
 await walk(desk.x,desk.y+30);await walk(coffer.x,desk.y+30);await walk(coffer.x,coffer.y+20);
 ok(trainPrompt(g,p).includes('ritual chest'),'Native chest has a reachable prompt');use();
 ok(!p.room&&p.ui?.storage==='temple','Dagger chest opens on terrain');
 g.inventoryAction(p,'use');p.ui=null;p.equipment.hand1='ritual_dagger';p.equipment.hand2=null;
 const cats=g.ghosts.filter(a=>a.ritualTiger);
 ok(cats.length===2&&cats.every(a=>!a.room&&Math.hypot(a.x-coffer.x,a.y-coffer.y)<100),'Taking dagger wakes both jaguars beside the altar');
 t.noticeUntil=0;await shot('echo-archive');
 const gate=templeFoot(site.focus.seal);
 ok(trainWorldBlocked(g,gate.x,gate.y-2,7,false,false,0,false,p),'Paw gate blocks the stair with living guardians');
 const strike=e=>{const dx=e.x-p.x,dy=e.y-p.y,n=Math.hypot(dx,dy)||1;
   Object.assign(p,{faceX:dx/n,faceY:dy/n});tick({attack:true,aimX:dx/n,aimY:dy/n});tick({aimX:dx/n,aimY:dy/n});
   for(let j=0;j<10;j++)tick();};
 for(const cat of cats){for(let n=0;n<40&&cat.hp>0;n++)strike(cat);}
 ok(rainwheelOpen(g),'Outdoor melee releases both paw seals');
 await walk(coffer.x+48,coffer.y+18);await walk(coffer.x+48,coffer.y-24);await walk(gate.x,coffer.y-35);
 await walk(gate.x,gate.y-45);ok(p.trainGround===44&&!p.room,'Climb to the summit without a room transition');
 const boss=g.ghosts.find(a=>a.rainwright);
 ok(boss?.hp===230&&!boss.room,'Rainwright wakes on upper terrace');
 const valve=templeFoot(site.focus.valve);
 await walk(valve.x,gate.y-45);await walk(valve.x,valve.y+19);for(let n=0;n<90&&!boss.windup;n++)tick();
 use();ok(boss.clamped,'Working outdoor bypass valve');
 t.noticeUntil=0;await shot('rain-crown');
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 ok(!restored.players[0].room&&restored.ghosts.find(a=>a.rainwright)?.hp===boss.hp,'Outdoor encounter survives save and restore');
 await walk(valve.x+44,valve.y+19);await walk(boss.x,boss.y+28);
 for(let n=0;n<90&&!boss.windup;n++)tick();strike(boss);
 ok(boss.hp<230&&p.rainwheelNote.includes('jade blade'),'Dagger interrupts world boss');
 for(let n=0;n<35&&boss.hp>0;n++)strike(boss);
 const eye=g.loot.find(l=>l.type===EYE);
 ok(g.rainwheelTemple?.defeated&&eye&&Math.hypot(eye.x-boss.x,eye.y-boss.y)<65,'Single Eye lands at the defeated boss');
 await walk(eye.x,eye.y+6);use();
 ok(p.inventory.some(i=>i?.type===EYE),'Rainwheel Eye collected from the terrain');
 await shot('temple-overview',{x:3300,y:2804,zoom:.43});
 ok(rainwheelHeight(d,2900,2900)===0&&rainwheelHeight(d,3680,2900)===0,'Outside the original lot the temple contributes no surface height');
 const older=restoreSession(JSON.parse(JSON.stringify(saveSession(g)))),q=older.players[0];
 older.portals.push({id:ARCHIVE,temple:true});q.room=CROWN;q.roomX=160;q.roomY=118;
 older.templeLoot=[{id:older.nextId++,room:ARCHIVE,type:'potion',qty:2,x:120,y:140,manualPickup:true}];
 tickSurfaceTemple(older);tickSurfaceTemple(older);
 ok(!q.room&&rainwheelHeight(older.trainTest.design,q.x,q.y)===44&&older.loot.filter(l=>l.type==='potion'&&l.id===older.nextId-1).length===1,'Old chamber occupant and loose items move outdoors once');
 Object.assign(p,{x:2988,y:2886,ui:null});tick();await walk(3070,2886);
 ok(p.trainGround===24&&!p.room,'West approach from Jungle Ruins reaches archive');
 await walk(2988,2886);ok(p.trainGround===0,'West staircase returns to forest ground');
 Object.assign(p,{x:3615,y:2846});tick();await walk(3539,2846);
 ok(p.trainGround===24,'Eastern side stair reaches the same paving');
 Object.assign(p,{x:3300,y:3168});g.sky.elapsed=340;t.noticeUntil=0;tick();
 await shot('torchlit-gate');
 return checks;
}
