const {app,BrowserWindow}=require('electron');
const {mkdirSync,mkdtempSync,writeFileSync}=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');

const root=path.resolve(__dirname,'..'),base=path.resolve(root,process.env.WILDBOUND_VERIFY_APP||'.');
const output=path.resolve(root,process.env.WILDBOUND_HORSE_OUTPUT||'test-output/wildbound-horses');
mkdirSync(output,{recursive:true});
app.setPath('userData',mkdtempSync(path.join(tmpdir(),'wildbound-horses-')));
app.commandLine.appendSwitch('mute-audio');

app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1180,height:770,webPreferences:{offscreen:true,backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const errors=[];
 win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 try{
  await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
  const {checks,images,positions}=await win.webContents.executeJavaScript(`(${verify})()`);
  for(const [name,data]of Object.entries(images))writeFileSync(path.join(output,name+'.png'),Buffer.from(data,'base64'));
  const report={base,title:await win.webContents.getTitle(),muted:win.webContents.isAudioMuted(),errors,checks,positions};
  writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));
  if(errors.length)throw Error(errors.join('\n'));
  console.log(JSON.stringify(report));app.exit(0);
 }catch(error){console.error(error.stack);app.exit(1);}
});

async function verify(){
 await wildboundBoot.ready;
 const nextFrame=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=()=>0;
 await new Promise(resolve=>nextFrame(resolve));
 const {Game}=await import('./src/core.mjs');
 const {Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs');
 const {switchWildLandsLayer}=await import('./src/wild-lands-world.mjs');
 const {isAstralSteed,BROOM_HOVER_HEIGHT}=await import('./src/broom-mount.mjs');
 const {trainInteraction,trainPrompt,tryBoardTrain}=await import('./src/train-test.mjs');
 const {trainCars,trainWorld}=await import('./src/train-track.mjs');
 const {trainSideDoorSpans}=await import('./src/train-design.mjs');
 const {greyhavenCastDialogue,greyhavenCastDialogueAction}=await import('./src/greyhaven-cast.mjs');
 const {inventoryToolbar}=await import('./src/inventory-toolbar.mjs');
 const {drawGreyhavenHorse}=await import('./src/greyhaven-stable-art.mjs');
 const {directionVector}=await import('./src/player-motion.mjs');
 const {ASTRAL_BRIDLE}=await import('./src/museum-relic-items.mjs');
 const {give,freshCharacter}=await import('./src/items.mjs');
 const {Profiles}=await import('./src/profiles.mjs');
 const {hasStableAccess}=await import('./src/greyhaven-stable-access.mjs');
 const {greyhavenStableBlocked}=await import('./src/greyhaven-stables.mjs');
 const {saveSession,restoreSession}=await import('./src/session.mjs');
 const checks=[],images={},positions={};
 const check=(condition,label)=>{if(!condition)throw Error(label);checks.push(label);};
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Mount Test Explorer');
 g.persist=()=>{};g.openingBoard=false;
 check(enterWildLands(g,{persistent:true}).ok&&/^Wildbound\b/.test(document.title),'Loaded the ordinary Wild Lands in native Electron.');
 const t=g.trainTest;
 t.terrainStream?.worker.terminate();delete t.terrainStream;t.streamDisabled=true;t.preparing=false;
 g.sky.elapsed=128;g.spriteLibrary=wildboundPolishTest.assets.library;
 wildboundPolishTest.game=g;wildboundPolishTest.show('play');
 const renderer=new Renderer(document.querySelector('#game-canvas'),wildboundPolishTest.assets);
 wildboundPolishTest.renderer=renderer;renderer.cameraZoomFloor=.25;
 const draw=(name,x=p.x,y=p.y-20,zoom=1.65)=>{
  renderer.camera={x,y,zoom};renderer.cameraOverride={x,y,zoom};renderer.trainScene=null;
  renderer.draw(g,.035,{sealCapture:true});images[name]=renderer.canvas.toDataURL().split(',')[1];
 };
 const step=(frames,input={})=>{for(let i=0;i<frames;i++)g.update(.05,{keyboard:input});};
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const place=(x,y)=>Object.assign(p,{x,y,jumpHeight:0,jumpVelocity:0,swimming:false,groundHeight:0,consumeInput:false,ui:null,faceX:1,faceY:0});
 const pose=()=>({x:p.x,y:p.y,z:p.jumpHeight,walking:p.walking,speed:p.moveSpeed,swimming:!!p.swimming});
 const count=()=>p.inventory.filter(item=>item?.type===ASTRAL_BRIDLE).reduce((n,item)=>n+item.qty,0);
 const bridle=()=>{
  g.openInventory(p);p.ui.panel='pack';p.ui.index=p.inventory.findIndex(item=>item?.type===ASTRAL_BRIDLE);
  return inventoryToolbar(g,p,[]).options?.[0]??inventoryToolbar(g,p,[])[0];
 };

 place(17954,2265);draw('01-stable-pinto',17974,2228,1.8);
 draw('01b-stable-yard-approach',17971,2256,1.18);
 (p.npcQuests??={}).greyhavenStables={stableUnlocked:true};
 place(17994,2258);
 check(/TALK TO KAY/.test(trainPrompt(g,p))&&trainInteraction(g,p)&&greyhavenCastDialogueAction(g,p,'start'),
  'Started the real Greyhaven horse race through Kay.');
 step(65);
 const start=pose();
 step(6,{x:.85,y:.1,jump:true,attack:true});
 positions.pinto=pose();
 check(distance(start,p)>45&&p.jumpHeight>0&&!p.broomMount,'The race horse jumps and gallops toward the next flag.');
 draw('02-grounded-stable-gallop');
 step(1,{interact:true});
 check(!p.broomMount&&!/ATTACK TO GALLOP/.test(trainPrompt(g,p)),'Interact dismounts from the stable horse.');
 step(1);

 place(17994,2258);trainInteraction(g,p);
 check(greyhavenCastDialogue(g,p).choices.some(c=>c.action==='ride-pinto'),'A stable key unlocks riding before a race win.');
 p.ui=null;place(17964,2254);
 check(/MOUNT STABLE PINTO/.test(trainPrompt(g,p))&&trainInteraction(g,p)&&p.stableHorseId,'Interact directly saddles the pinto without winning the race.');
 step(1);const begin=pose();step(8,{y:1});const walk=pose();
 check(walk.speed>85&&walk.speed<100&&distance(walk,begin)>30,'The pinto walks at full stick displacement.');
 draw('07-free-ride-walk');
 step(1,{x:1,horseSpur:true});step(4,{x:1});check(p.moveSpeed>230,'A tap on the left face button starts a gallop.');
 step(5,{x:1,jump:true});check(p.jumpHeight>4,'Jump raises the horse and its rider.');
 draw('08-pinto-jump');step(40);
 step(1,{interact:true});const parked=Object.values(t.greyhavenHorses)[0],stop={...parked};
 check(!p.stableHorseId&&distance(parked,p)<=32,'Dismount leaves the horse beside its rider.');
 step(12,{x:-1});check(distance(stop,parked)<.001&&!/Mount Stable Pinto/.test(trainPrompt(g,p)),'The horse waits while its rider walks away.');
 draw('09-parked-pinto',parked.x,parked.y-12);
 const parkedCopy=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 check(distance(parkedCopy.trainTest.greyhavenHorses[parked.id],stop)<.001,'The parked position survives reopening the expedition.');
 place(parked.x-14,parked.y);check(trainInteraction(g,p)&&p.stableHorseId===parked.id,'Interact remounts the parked horse away from the yard.');
 step(1);step(1,{interact:true});step(1);
 check(give(p.inventory,ASTRAL_BRIDLE)&&count()===1,'Prepared one reusable Astral Bridle in an isolated backpack.');
 place(17994,2258);trainInteraction(g,p);
 check(greyhavenCastDialogueAction(g,p,'ride-astral')&&p.stableHorseId,'The bridle unlocks the winged horse in the yard.');
 step(40,{jump:true,y:1});const hover=p.jumpHeight;
 check(p.horseFlight&&hover>=40,'Holding Jump flaps the stable steed’s wings and sustains flight.');
 draw('10-winged-flight');step(30,{jump:true});check(Math.abs(p.jumpHeight-hover)<2,'The wingbeats hold altitude.');
 step(30);check(!p.horseFlight&&p.jumpHeight===0,'Releasing Jump lands the winged horse.');
 step(1,{interact:true});step(1);
 switchWildLandsLayer(g,'castle-greyhaven-1');
 const indoor=bridle();
 g.inventoryAction(p,indoor.action);
 check(!p.broomMount&&/on foot in the open/.test(p.ui.notice),'The normal item action blocks an indoor summon.');
 p.ui=null;switchWildLandsLayer(g,null);
 place(9070,-1575);
 const outdoor=bridle();
 check(outdoor.action==='summon-astral-steed'&&/Summon steed/.test(outdoor.label),'Backpack shows the explicit steed action.');
 g.inventoryAction(p,outdoor.action);
 check(isAstralSteed(p)&&count()===1&&!p.ui,'Summoned the winged horse from the backpack without consuming the bridle.');
 step(25);
 positions.idle=pose();
 check(isAstralSteed(p)&&p.jumpHeight===0&&!p.swimming&&!p.moving,'The summoned winged horse stands on land.');
 draw('03-astral-grounded',p.x,p.y-35,1.8);
 const walkStart=pose();
 step(10,{x:.6});
 positions.walk=pose();
 check(p.x>walkStart.x+15&&p.walking&&p.jumpHeight===0&&isAstralSteed(p),'The mounted rider can walk on the ground before taking off.');

 step(1,{jump:true});
 let shortPeak=p.jumpHeight;
 for(let frame=0;frame<45&&p.jumpHeight>0;frame++){
  step(1);
  shortPeak=Math.max(shortPeak,p.jumpHeight);
 }
 check(shortPeak>0&&p.jumpHeight===0&&isAstralSteed(p),'Tapping Jump gives the mounted rider a short hop.');
 const launch=pose();
 let longPeak=0,longPeakPose=launch,capturedWingJump=false,testedTrainBoarding=false;
 for(let frame=0;frame<65;frame++){
  step(1,{x:1,jump:true});
  if(p.jumpHeight>longPeak){longPeak=p.jumpHeight;longPeakPose=pose();}
  if(p.jumpHeight>40&&!testedTrainBoarding){
   const cars=trainCars(t),car=cars[2],door=trainSideDoorSpans(car)[0];
   const doorX=(door.min+door.max)/2;
   const doorway=trainWorld(car,doorX,car.width/2-3);
   const approach=trainWorld(car,doorX,car.width/2+3);
   const rider={...p,...doorway,trainGround:0,jumpHeight:car.z+25};
   const walker={...rider,broomMount:null};
   check(tryBoardTrain(g,walker,cars,approach)&&!tryBoardTrain(g,rider,cars,approach)&&!rider.trainRide,
    'A raised doorway that admits a jumping explorer still blocks a mounted steed.');
   testedTrainBoarding=true;
  }
  if(p.jumpHeight>40&&p.jumpVelocity<=0&&!capturedWingJump){
   draw('04-astral-long-jump',p.x,p.y-75,1.8);
   capturedWingJump=true;
  }
  if(longPeak>0&&p.jumpHeight===0)break;
 }
 positions.jump={launch,shortPeak,longPeak,apex:longPeakPose,landing:pose()};
 check(longPeak>=shortPeak*2&&longPeak>55&&p.x>launch.x+100&&capturedWingJump,'Holding Jump gives a higher, longer wing-assisted jump.');
 check(p.jumpHeight>=42&&isAstralSteed(p),'The summoned horse sustains flight while Jump stays held.');
 step(40);check(!p.jumpHeight&&!p.swimming&&isAstralSteed(p),'The summoned steed lands after release.');
 const landing=pose();
 let autoJump=false;
 for(let frame=0;frame<14;frame++){
  step(1,{x:-.6});
  autoJump||=p.jumpHeight>0;
 }
 positions.walkAfterLanding=pose();
 check(!autoJump&&p.x<landing.x-15&&p.walking&&isAstralSteed(p),'Ground travel resumes after releasing Jump and landing.');
 draw('05-astral-walking-after-landing',p.x,p.y-35,1.8);
 step(1);
 step(1,{jump:true});
 check(p.jumpHeight>0&&isAstralSteed(p),'Releasing and pressing Jump again starts a new jump.');
 step(30);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));
 const copy=restored.players[0];
 check(copy.inventory.filter(item=>item?.type===ASTRAL_BRIDLE).length===1&&(!copy.broomMount||isAstralSteed(copy)),
  'Saving and reopening retains exactly one usable bridle.');
 step(1,{loot:true});
 step(35);
 positions.landing=pose();
 check(!p.broomMount&&count()===1&&p.jumpHeight===0,'Loot dismisses the steed and the explorer lands with the same bridle.');
 draw('06-astral-landed');
 place(9070,-1575);
 check(give(p.inventory,'flying_broom'),'Prepared a standard broom to check its ordinary mount action.');
 g.openInventory(p);p.ui.panel='pack';p.ui.index=p.inventory.findIndex(item=>item?.type==='flying_broom');
 g.inventoryAction(p,'use');
 step(25);
 positions.broom=pose();
 check(p.broomMount&&!isAstralSteed(p)&&Math.abs(p.jumpHeight-BROOM_HOVER_HEIGHT)<2,'A regular broom still hovers with no Jump input.');
 step(1,{loot:true});
 const lineup=document.createElement('canvas');
 lineup.width=1450;lineup.height=800;
 const pen=lineup.getContext('2d');pen.imageSmoothingEnabled=false;
 pen.fillStyle='#263b38';pen.fillRect(0,0,lineup.width,lineup.height);
 const labels=['S','SW','W','NW','N','NE','E','SE'];
 const poses=[
  {name:'Stable pinto · standing',coat:'pinto',moving:false,flightHeight:0,phase:0},
  {name:'Stable pinto · gallop',coat:'pinto',moving:true,flightHeight:0,phase:.32},
  {name:'Winged steed · walking',coat:'astral',moving:true,flightHeight:0,phase:.82},
  {name:'Winged steed · long jump',coat:'astral',moving:true,flightHeight:85,phase:1.43},
 ];
 for(const [row,{name,coat,moving,flightHeight,phase}]of poses.entries()){
  const bottom=174+row*194;
  pen.fillStyle=row%2?'#728264':'#5f795f';pen.fillRect(16,bottom-139,1418,151);
  pen.fillStyle='#ead9b5';pen.font='bold 15px system-ui';pen.fillText(name,30,bottom-118);
  for(let d=0;d<8;d++){
   const [faceX,faceY]=directionVector(d),x=120+d*170;
   pen.save();pen.translate(x,bottom-36);pen.scale(1.28,1.28);
   const lift=flightHeight?18+(row%2)*6:0;
   const horse={x:0,y:lift,faceX,faceY,coat,moving,moveSpeed:moving?260:0,winged:!!flightHeight,
    flightBlend:flightHeight?1:0,flightHeight:lift};
   drawGreyhavenHorse(pen,horse,phase,'pinto',row===0?null:{...p,broomMount:null,faceX,faceY},renderer.animator);
   pen.restore();
   pen.fillStyle='#ded4b9';pen.font='13px system-ui';pen.fillText(labels[d],x-6,bottom+3);
  }
 }
 images['07-all-native-horse-views']=lineup.toDataURL().split(',')[1];
 // Character storage uses an isolated real profile in this muted test process.
 const profiles=new Profiles();profiles.save=async()=>{};
 profiles.data.heroes=[freshCharacter('stable-key-test','Keyed'),freshCharacter('stable-locked-test','Locked')];
 const oldGame=new Game(()=>.5,{deferWorld:true}),oldPlayer=oldGame.addPlayer('keyboard','Keyed');
 profiles.assign(oldPlayer,profiles.data.heroes[0]);oldPlayer.npcQuests.greyhavenStables={stableUnlocked:true,dayStep:3};
 await profiles.capture(oldGame);
 const newer=new Game(()=>.5,{deferWorld:true}),keyed=newer.addPlayer('keyboard','Keyed'),locked=newer.addPlayer('gamepad-0','Locked');
 profiles.assign(keyed,profiles.data.heroes[0]);profiles.assign(locked,profiles.data.heroes[1]);
 check(enterWildLands(newer,{persistent:true}).ok,'A new expedition starts with separately selected characters.');
 newer.trainTest.terrainStream?.worker.terminate();delete newer.trainTest.terrainStream;newer.trainTest.streamDisabled=true;newer.trainTest.preparing=false;
 keyed.invuln=locked.invuln=999;
 check(hasStableAccess(keyed)&&!hasStableAccess(locked)&&!greyhavenStableBlocked(newer,17964,2236,6),'The key and open gate survive new expeditions without unlocking another character.');
 Object.assign(keyed,{x:17964,y:2254,jumpHeight:0,swimming:false,ui:null});
 Object.assign(locked,{x:17969,y:2254,jumpHeight:0,swimming:false,ui:null});
 check(!/MOUNT STABLE PINTO/i.test(trainPrompt(newer,locked)),'An unkeyed co-op player cannot mount the available pinto.');
 check(/MOUNT STABLE PINTO/i.test(trainPrompt(newer,keyed))&&trainInteraction(newer,keyed)&&keyed.stableHorseId,'A newly loaded keyed character mounts before racing Kay.');
 for(let i=0;i<86;i++)newer.update(.05,{keyboard:{y:1,horseSpur:i%38===0}});
 check(keyed.y>2543,'Free riding crosses the old race-course boundary using ordinary movement.');
 newer.update(.05,{keyboard:{interact:true}});
 check(!keyed.stableHorseId,'Dismount returns the keyed explorer to outdoor movement.');
 const roundTrip=restoreSession(JSON.parse(JSON.stringify(saveSession(newer))));
 check(hasStableAccess(roundTrip.players.find(q=>q.profileId==='stable-key-test'))&&!hasStableAccess(roundTrip.players.find(q=>q.profileId==='stable-locked-test')),'Checkpoint restore keeps each character’s own key.');
 return {checks,images,positions};
}
