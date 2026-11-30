const path=require('node:path'),fs=require('node:fs'),root=path.resolve(__dirname,'..');
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const child=require('node:child_process').spawnSync(path.join(root,'node_modules/electron/dist/electron.exe'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:120000});if(child.stdout)process.stdout.write(child.stdout);if(child.stderr)process.stderr.write(child.stderr);process.exit(child.status??1);}
const {app,BrowserWindow}=require('electron'),out=path.join(root,'test-output/storage-refresh');fs.mkdirSync(out,{recursive:true});app.setPath('userData',path.join(out,'isolated-profile'));app.commandLine.appendSwitch('mute-audio');const deadline=setTimeout(()=>app.exit(1),110000);
app.whenReady().then(async()=>{const win=new BrowserWindow({show:false,width:1280,height:850,webPreferences:{backgroundThrottling:false}}),errors=[];win.webContents.setAudioMuted(true);win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
try{await win.loadFile(path.join(process.env.WILDBOUND_VERIFY_APP||root,'index.html'));await win.webContents.executeJavaScript('wildboundBoot.ready');
const result=await win.webContents.executeJavaScript(`(async()=>{
 window.requestAnimationFrame=()=>0;
 const {Game}=await import('./src/core.mjs'),{Assets}=await import('./src/assets.mjs'),{Renderer}=await import('./src/render.mjs'),{HeroUI}=await import('./src/hero-ui.mjs');
 const {interactChicken,throwHeldChicken}=await import('./src/chicken-carry.mjs'),{heldChickenVisual}=await import('./src/chicken-visual.mjs'),{directionVector,playerPose,playerAction}=await import('./src/player-motion.mjs');
 const {drawPortal}=await import('./src/portal-art.mjs');const checks=[],images={},ok=(v,m)=>{if(!v)throw Error(m);checks.push(m);};
 const assets=new Assets();await assets.load();const g=new Game(()=>.5),p=g.addPlayer('keyboard','DAD');g.start();g.openingBoard=false;g.persist=()=>{};g.onSound=()=>{};g.scenery=[];g.terrain.fill('grass');g.weather=null;g.event=null;
 Object.assign(p,{x:400,y:400,color:'#79d7ba',coins:2000,robotRepaired:true,robotIntroduced:true,equipment:{hand1:'sword'}});
 const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=850;const r=new Renderer(canvas,assets);r.camera={x:400,y:400,zoom:1.4};g.spriteLibrary=assets.library;
 const root=document.createElement('div');root.id='hero-overlays';root.style.cssText='position:fixed;inset:0;';document.body.replaceChildren(root);document.body.style.background='#203b31';const ui=new HeroUI(root);
 g.portal(p);const door=g.portals.find(d=>d.owner===p.id);p.x=door.x;p.y=door.y;g.enterRoom(p,door);
 window.storageQA={g,p,r,ui,root,checks,images,ok,paint(){ui.draw(g,r);},shop(type){p.ui=null;g.openShop(p,type);ui.draw(g,r);}};
 ui.draw(g,r);await new Promise(resolve=>setTimeout(resolve,100));ui.draw(g,r);
 const panel=ui.panels.get(p.id);ok(!panel.querySelector('.inventory-progress-row'),'storage omits XP and gold');ok(panel.querySelector('header').textContent==='DAD · STORAGE','compact storage title');ok(getComputedStyle(panel).backgroundImage==='none','storage has simple dark frame');
 const map=panel.querySelector('canvas');ok(map.width>0&&map.height>0,'storage room drawn');images.room=map.toDataURL();
 const sheet=document.createElement('canvas');sheet.width=1280;sheet.height=660;const c=sheet.getContext('2d');c.fillStyle='#384b38';c.fillRect(0,0,1280,660);
 const bird={id:901,kind:'chicken',hp:22,x:410,y:400};g.enemies=[bird];p.room=null;p.x=400;p.y=400;p.faceX=0;p.faceY=1;interactChicken(g,p);
 for(let d=0;d<8;d++){const [faceX,faceY]=directionVector(d);Object.assign(p,{faceX,faceY,x:70+d*155,y:190});const b=heldChickenVisual(p,bird,.2);ok(b.y<p.y-23,'bird held above the head '+d);c.save();c.translate(p.x,p.y);c.scale(3,3);r.animator.draw(c,{...p,x:0,y:0,isPlayer:true,animationAction:'chicken_hold'},.2,43);r.animator.draw(c,{...b,x:b.x-p.x,y:b.y-p.y},.2,47);c.restore();}
 Object.assign(p,{x:400,y:400,faceX:1,faceY:0});throwHeldChicken(g,p);
 for(let n=0;n<6;n++){if(n)g.tickPlayerCombatTimers(p,.08);c.save();c.translate(100+n*200,510);c.scale(3,3);r.animator.draw(c,{...p,x:0,y:0,isPlayer:true},.4,43);if(p.heldChickenId){const b=heldChickenVisual(p,bird,.4);r.animator.draw(c,{...b,x:b.x-p.x,y:b.y-p.y},.4,47);}c.restore();}
 images.chicken=sheet.toDataURL();ok(!p.heldChickenId&&bird.jumpHeight>=30,'native throw releases after wind-up');
 const portals=document.createElement('canvas');portals.width=900;portals.height=420;const pc=portals.getContext('2d');pc.fillStyle='#424b3b';pc.fillRect(0,0,900,420);for(const [i,color]of ['#79d7ba','#e78b6b','#8aa7e9'].entries()){pc.save();pc.translate(150+i*300,330);pc.scale(3,3);drawPortal(pc,{x:0,y:0,owner:1,color},1.1);pc.restore();}images.portals=portals.toDataURL();
 p.room=door.id;p.ui=null;ui.draw(g,r);return {checks,images};})()`);
for(const [name,data]of Object.entries(result.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
for(const [width,height]of [[1280,850],[640,480]]){win.setContentSize(width,height);await new Promise(resolve=>setTimeout(resolve,120));for(const state of ['room','robot','vending','robot-intro']){await win.webContents.executeJavaScript(`(()=>{const q=storageQA;q.p.ui=null;if('${state}'==='robot-intro')q.p.ui={panel:'robot-intro',shop:'robot-intro',index:0};else if('${state}'!=='room')q.g.openShop(q.p,'${state}');q.paint();})()`);await new Promise(resolve=>setTimeout(resolve,70));await win.webContents.executeJavaScript(`(()=>{const q=storageQA;q.paint();const panel=q.ui.panels.get(q.p.id),b=panel.getBoundingClientRect();q.ok(b.right<=innerWidth+1&&b.bottom<=innerHeight+1,'${width}px ${state} panel fits');if('${state}'!=='room'){q.ok(q.root.querySelector('.storage-room-backdrop canvas'),'${width}px ${state} keeps room visible');q.ok(q.p.room!=null,'${width}px ${state} preserves room state');}for(const selector of ['.robot-actions','.vending-slots','.vending-collect-all']){const e=panel.querySelector(selector);if(e){const v=e.getBoundingClientRect();q.ok(v.top>=b.top&&v.bottom<=b.bottom+1,'${width}px ${state} '+selector+' fits');}}})()`);fs.writeFileSync(path.join(out,state+'-'+width+'.png'),(await win.webContents.capturePage()).toPNG());}}
await win.webContents.executeJavaScript(`(()=>{const q=storageQA,room=q.p.room;q.p.ui=null;q.g.openShop(q.p,'robot');q.paint();q.ui.panels.get(q.p.id).querySelector('[data-action="close"]').click();q.paint();q.ok(q.p.room===room&&!q.p.ui,'closing robot returns to the same room');q.ok(!q.root.querySelector('.storage-room-backdrop'),'shop backdrop cleans up on room return');q.g.openShop(q.p,'vending');q.paint();const coins=q.p.coins;q.ui.panels.get(q.p.id).querySelector('[data-action="vend-0"]').click();q.ok(q.p.coins===coins-10&&q.p.vendingOrders.length===1,'vending product click buys exactly one order');q.g.tickHeroVitals(q.p,1.7);q.paint();q.ui.panels.get(q.p.id).querySelector('[data-action="vending-collect-all"]').click();q.ok(!q.p.vendingOrders.length,'collect all delivers the purchased item');q.g.inventoryAction(q.p,'close');q.paint();q.ok(q.p.room===room&&!q.p.ui,'closing vending preserves storage room');})()`);
const cameraImage=await win.webContents.executeJavaScript(`(async()=>{
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs');
 const {trainCarsForService,markRailwayRide}=await import('./src/railway-dual-service.mjs');
 const {trainWorld}=await import('./src/train-track.mjs');
 const {ok,r:base}=storageQA,g=new Game(()=>.5),owner=g.addPlayer('keyboard','Explorer');
 g.start();g.openingBoard=false;g.onSound=()=>{};g.persist=()=>{};g.spriteLibrary=base.assets.library;
 ok(enterWildLands(g,{persistent:true,homeStart:true}).ok,'Wild Lands storage camera fixture enters Homestead');
 const train=g.trainTest;train.streamDisabled=true;train.preparing=false;
 const buildRenderer=()=>{
  const canvas=document.createElement('canvas');canvas.style.cssText='position:fixed;inset:0;width:1280px;height:850px';
  document.body.prepend(canvas);
  const renderer=new Renderer(canvas,base.assets);renderer.setDynamicShadows(false);return renderer;
 };
 const r=buildRenderer(),near=(a,b,epsilon=.001)=>Math.hypot(a.x-b.x,a.y-b.y)<epsilon;
 const open=()=>{
  // Find open ground by the Homestead station using normal portal clearance.
  for(let attempt=0;attempt<16;attempt++){
   const angle=attempt*Math.PI/8,radius=attempt<8?110:180;
   const x=8000+Math.cos(angle)*radius,y=7800+Math.sin(angle)*radius;
   if(g.blocked(x,y,18))continue;
   Object.assign(owner,{x,y});g.portal(owner);
   const door=g.portals.find(door=>door.owner===owner.id);
   if(door){Object.assign(owner,{x:door.x,y:door.y});return door;}
  }
  throw Error('Homestead station storage portal could not open');
 };
 const door=open();r.draw(g,1/60);
 ok(r.canvas.width===1280&&r.canvas.height===850,'camera fixture draws a full 1280 × 850 raster');
 const before={...r.camera},engineBefore=trainCarsForService(train,'A')[0];
 ok(g.enterRoom(owner,door),'solo explorer enters real Wild Lands storage');
 train.distance+=120;
 ok(!near(engineBefore,trainCarsForService(train,'A')[0],20),'the engine moves away while storage is open');
 for(let i=0;i<8;i++)r.draw(g,.1);
 ok(near(r.camera,before)&&r.camera.zoom===before.zoom,'solo storage holds the exact exterior position and zoom');
 const image=r.canvas.toDataURL();
 const fresh=buildRenderer();fresh.draw(g,1/60);
 ok(near(fresh.camera,door),'a first frame inside storage centers on the exterior portal');
 fresh.canvas.remove();
 g.leaveRoom(owner);owner.x+=80;r.draw(g,.3);
 ok(!near(r.camera,before,20),'leaving solo storage restores exterior movement and camera tracking');
 const rider=g.addPlayer('pad:0','Rail rider');
 rider.trainRide=markRailwayRide(train,{car:2,x:0,y:0},'A');
 const placeRider=()=>Object.assign(rider,trainWorld(trainCarsForService(train,'A')[2],0,0));
 placeRider();const secondDoor=open();r.draw(g,1/60);
 ok(r.splitViews?.length===2,'outdoor and onboard players have separate Wild Lands views');
 ok(g.enterRoom(owner,secondDoor),'on-foot player enters storage while the other stays onboard');
 r.draw(g,1/60);
 ok(!r.splitViews&&r.cameraOwnerIds?.length===1&&r.cameraOwnerIds[0]===rider.id,
  'storage leaves the active rider in control of the exterior view');
 const riderBefore={...r.camera};train.distance+=100;placeRider();r.draw(g,.5);
 ok(!near(r.camera,riderBefore,30)&&near(r.camera,rider,80),'exterior camera keeps tracking the rider while storage stays open');
 g.leaveRoom(owner);r.draw(g,1/60);
 ok(r.splitViews?.length===2,'leaving storage restores the split with the moving train');
 return image;
})()`);
fs.writeFileSync(path.join(out,'wild-lands-storage-background.png'),Buffer.from(cameraImage.split(',')[1],'base64'));
const report=await win.webContents.executeJavaScript(`({passed:storageQA.checks.length,checks:storageQA.checks})`);if(errors.length)throw Error(errors.join('\n'));fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...report,failed:0,errors,muted:win.webContents.isAudioMuted()},null,2));console.log(JSON.stringify({...report,failed:0,errors}));clearTimeout(deadline);app.exit(0);
}catch(e){console.error(e.stack,errors);clearTimeout(deadline);app.exit(1);}});



