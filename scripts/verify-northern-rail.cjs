const {app,BrowserWindow}=require('electron');
const {existsSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync}=require('node:fs');
const {createHash}=require('node:crypto');
const {tmpdir}=require('node:os');
const path=require('node:path');

const root=path.resolve(__dirname,'..');
const base=path.resolve(root,process.env.WILDBOUND_VERIFY_APP||'.');
const output=path.resolve(root,process.env.WILDBOUND_NORTHERN_OUTPUT||path.join('test-output','northern-rail'));
const runtimeFiles=[
 'northern-rail-art.mjs','northern-rail-layout.mjs','northern-rail.mjs','northern-reef-art.mjs',
 'northern-reef-assets.mjs','northern-reef-caustics.mjs','northern-reef-layout.mjs','northern-reef-life.mjs',
 'northern-squid.mjs','northern-squid-water.mjs','northern-squid-art.mjs',
 'railway-dual-service.mjs','train-test.mjs','train-conductor.mjs',
];
const runtimeHashes=()=>Object.fromEntries(runtimeFiles.flatMap(name=>{
 const file=path.join(base,'src',name);
 return existsSync(file)?[[name,createHash('sha256').update(readFileSync(file)).digest('hex')]]:[];
}));
mkdirSync(output,{recursive:true});
app.setPath('userData',mkdtempSync(path.join(tmpdir(),'wildbound-northern-rail-')));
app.commandLine.appendSwitch('mute-audio');

app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1170,height:756,useContentSize:true,
  webPreferences:{offscreen:true,backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const errors=[];
 win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 const timer=setTimeout(()=>app.exit(2),100000);
 try{
  const sourceHashes=runtimeHashes();
  await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
  const result=await win.webContents.executeJavaScript(`(${playtest})().catch(error=>({failure:error.stack}))`);
  if(result.failure)throw Error(result.failure);
  if(JSON.stringify(sourceHashes)!==JSON.stringify(runtimeHashes()))throw Error('Northern rail runtime changed during capture. Run again with a stable snapshot.');
  for(const [name,data]of Object.entries(result.captures))writeFileSync(path.join(output,`${name}.png`),Buffer.from(data,'base64'));
  const report={base,title:result.title,checks:result.checks,cameras:result.cameras,behavior:result.behavior,muted:win.webContents.isAudioMuted(),errors,
   artSHA256:sourceHashes['northern-rail-art.mjs'],runtimeSHA256:sourceHashes};
  writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));
  if(errors.length)throw Error(errors.join('\n'));
  console.log(JSON.stringify(report));app.exit(0);
 }catch(error){console.error(error.stack,errors);app.exit(1);}
 finally{clearTimeout(timer);}
});

async function playtest(){
 await wildboundBoot.ready;
 const nextFrame=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=()=>0;
 await new Promise(resolve=>nextFrame(resolve));
 const {Game}=await import('./src/core.mjs');
 const {Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs');
 const {trainCars,trainWorld,nearestTrainTrack,sampleTrainRoute}=await import('./src/train-track.mjs');
 const {trainPrompt,trainInteraction,trainInteriorBlocked}=await import('./src/train-test.mjs');
 const {trainConductor}=await import('./src/train-conductor.mjs');
 const {npcDialogueAction,npcDialogueView}=await import('./src/npc-quests.mjs');
 const {NORTH_RAIL_GATE,NORTH_RAIL_ROUTE,SQUID_HOME,WILDS_JUNCTION_STOPS}=await import('./src/northern-rail-layout.mjs');
 const {trainRouteStations}=await import('./src/train-autostop.mjs');
 const {trainSideDoorway}=await import('./src/train-design.mjs');
 const {railStateFor,trainCarsForService,withRailService}=await import('./src/railway-dual-service.mjs');
 const {tickNorthernRail,tickNorthernSwimmer,tryStrikeNorthernSquid}=await import('./src/northern-rail.mjs');
 const {canSquidReach}=await import('./src/northern-squid.mjs');
 const {northernSquidCrossing,squidWaterBlocked}=await import('./src/northern-squid-water.mjs');
 const {reefSchoolPositions,tickReefSchools}=await import('./src/northern-reef-life.mjs');
 const Tools=wildboundPolishTest,game=new Game(()=>.37,{deferWorld:true}),hero=game.addPlayer('keyboard','Island Passenger');
 const checks=[],captures={},cameras={},behavior={};
 const check=(value,label)=>{if(!value)throw Error(label);checks.push(label);};
 game.openingBoard=false;
 check(enterWildLands(game,{persistent:true}).ok,'Entered normal Wild Lands.');
 const t=game.trainTest;t.terrainStream?.worker.terminate();delete t.terrainStream;t.streamDisabled=true;t.preparing=false;
 Tools.game=game;game.persist=()=>{};Tools.show('play');
 game.sky.elapsed=160;
 const renderer=new Renderer(document.querySelector('#game-canvas'),Tools.assets);Tools.renderer=renderer;
 const draw=(name,x,y,zoom)=>{
  renderer.cameraOverride={x,y,zoom};renderer.camera={x,y,zoom};renderer.trainScene=null;
  renderer.draw(game,.032,{sealCapture:true});
  captures[name]=renderer.canvas.toDataURL().split(',')[1];
  cameras[name]={x,y,zoom,width:renderer.canvas.width,height:renderer.canvas.height};
 };
 check(/^Wildbound\b/.test(document.title),'Loaded the Wildbound title and native renderer.');
 const aPlatform=WILDS_JUNCTION_STOPS[0],start=nearestTrainTrack(t.route,aPlatform.x,aPlatform.y);
 t.distance=start.s-23;t.speed=23;t.engine=true;t.throttle=.4;
 let cars=trainCarsForService(t,'A'),conductor=trainConductor(game,cars);
 hero.trainRide={service:'A',car:conductor.car.index,x:conductor.local.x,y:conductor.local.y};
 Object.assign(hero,trainWorld(conductor.car,conductor.local.x,conductor.local.y));
 check(trainInteraction(game,hero,cars),'Spoke with the mainland seated-car conductor.');
 npcDialogueAction(game,hero,'stations');
 check(npcDialogueView(game,hero).choices.some(choice=>choice.action==='stations:B'),'The conductor offers a destination directory for the other track.');
 npcDialogueAction(game,hero,'stations:B');npcDialogueAction(game,hero,'station:B:north-school');
 check(hero.ui?.node==='transfer-arranged'&&hero.railTransfer?.service==='B'&&t.conductorDestination?.stationId==='jungle',
  'Choosing Castle Island on Train A requests its own Wilds Junction platform and a real train change.');
 npcDialogueAction(game,hero,'close');
 for(let i=0;i<90&&t.conductorDestination;i++)game.update(.05,{keyboard:{}});
 check(t.route.id!==NORTH_RAIL_ROUTE&&t.lastStationStop?.id==='jungle'&&Math.abs(t.distance-start.s)<.05,
  'Train A arrives on its own track and keeps its mainland route fixed.');
 const northCoach=trainCarsForService(t,'B')[2],side=-1;
 const entries=Array.from({length:Math.floor(northCoach.length)},(_,i)=>i-northCoach.length/2)
  .filter(x=>trainSideDoorway(northCoach,x)&&!trainInteriorBlocked(t,northCoach,x,side*(northCoach.width/2-4),null,5));
 const entry=entries[Math.floor(entries.length/4)];
 delete hero.trainRide;
 Object.assign(hero,trainWorld(northCoach,entry,side*(northCoach.width/2+2)),{jumpHeight:27+northCoach.z,jumpVelocity:1,
  trainGround:0,groundHeight:0,consumeInput:false,underBridge:false,swimming:false});
 for(let i=0;i<4&&!hero.trainRide;i++)game.update(.03,{keyboard:{x:side*Math.sin(northCoach.a),y:-side*Math.cos(northCoach.a)}});
 check(hero.trainRide?.service==='B'&&railStateFor(t,'B').route.id===NORTH_RAIL_ROUTE,'A physical jump enters the separate northern train at Platform B.');
 draw('00-wilds-junction',3000,1545,.65);
 return withRailService(t,'B',()=>{
 cars=trainCarsForService(t,'B');conductor=trainConductor(game,cars);
 Object.assign(hero.trainRide,{car:conductor.car.index,x:conductor.local.x,y:conductor.local.y});
 Object.assign(hero,trainWorld(conductor.car,conductor.local.x,conductor.local.y),{jumpHeight:0,jumpVelocity:0,consumeInput:false});
 check(trainInteraction(game,hero,cars)&&npcDialogueView(game,hero).choices.some(choice=>choice.action==='station:B:north-school'),
  'The separate B conductor recognizes the Castle Island transfer.');
 npcDialogueAction(game,hero,'station:B:north-school');
 check(!hero.railTransfer&&t.conductorDestination?.stationId==='north-school'&&trainRouteStations(t).some(stop=>stop.id==='north-school'),
  'Continuing aboard B requests the direct Castle Island stop from its own conductor.');
 t.speed=80;t.engine=true;
 const seek=(x,y)=>{const point=nearestTrainTrack(t.route,x,y);t.distance=point.s-t.routeSegments.at(-1).offset;return trainCars(t);};
 const onCoach=(car,localY=32)=>{hero.trainRide={service:'B',car:car.index,x:0,y:localY};Object.assign(hero,trainWorld(car,0,localY),{consumeInput:false,swimming:false,jumpHeight:0});};
 cars=seek(2540,-1280);onCoach(cars[2]);t.conductorSpeech=null;t.noticeUntil=0;draw('01-north-suspension',2630,-1340,.65);
 delete hero.trainRide;Object.assign(hero,NORTH_RAIL_GATE);t.time+=1;
 tickNorthernRail(game,cars,.032);check(hero.northernVeilAt===t.time,'Crossed the shimmering veil on foot.');
 draw('02-veil',NORTH_RAIL_GATE.x,NORTH_RAIL_GATE.y-55,1.1);
 cars=seek(5990,-4760);onCoach(cars[2]);t.time+=.7;draw('03-pass',6110,-4775,1.0);
 cars=seek(7430,-4208);onCoach(cars[2]);tickNorthernRail(game,cars,.032);
 check(cars[2].z<-45&&/Open swim hatch/.test(trainPrompt(game,hero)),'Reached the deep track and surfaced the swim hatch prompt.');
 draw('04-glass-aquarium',cars[2].x+20,cars[2].y,.9);
 draw('04b-aquarium-wide',cars[2].x-90,cars[2].y+32,.72);
 draw('04c-glass-and-seabed',cars[2].x+160,cars[2].y+47,.78);
 const aquariumDistance=t.distance, aquariumTime=t.time;
 const trackingSamples=[];
 for(let frame=0;frame<5;frame++){
  t.distance=aquariumDistance+frame*14;
  t.time=aquariumTime+frame*.16;
  cars=trainCars(t);
  onCoach(cars[2]);
  tickNorthernRail(game,cars,.032);
  const car=cars[2];
  trackingSamples.push({x:car.x,y:car.y,z:car.z});
  draw('04-track-'+String(frame+1).padStart(2,'0'),car.x+20,car.y,.9);
 }
 check(trackingSamples.every(point=>point.z<-18)&&Math.hypot(trackingSamples.at(-1).x-trackingSamples[0].x,trackingSamples.at(-1).y-trackingSamples[0].y)>20,
  'The camera follows the coach through five submerged rail positions.');
 t.distance=aquariumDistance;t.time=aquariumTime;
 cars=trainCars(t);onCoach(cars[2],-32);
 check(trainInteraction(game,hero,cars)&&hero.swimming&&!hero.trainRide,'Opened swim hatch and left the coach into water.');
 const squid=game.enemies.find(enemy=>enemy.northernSquid);
 check(squid,'Giant squid appeared in the aquarium.');
 const step=(moveTrain=true)=>{
  t.time+=.05;game.time+=.05;
  if(moveTrain)t.distance+=t.speed*.05;
  cars=trainCars(t);tickNorthernRail(game,cars,.05);
 };
 for(let frame=0;frame<32&&!canSquidReach(t,squid,hero);frame++)step();
 check(canSquidReach(t,squid,hero)&&/Let the squid lift/.test(trainPrompt(game,hero)),
  'Actual near-side hatch exit is in reach of the squid without repositioning the swimmer.');
 draw('05-swimmer-and-squid',squid.x,squid.y-22,1.58);
 draw('05b-swimmer-wide',squid.x-45,squid.y-12,1.14);
 draw('05c-swim-height-glass',squid.x+116,squid.y+20,.98);
 check(trainInteraction(game,hero,cars),'Accepted the squid’s return lift.');
 const from={x:hero.x,y:hero.y},firstLanding=trainCars(t)[squid.lift.car];
 behavior.rescue=[];
 for(let frame=0;frame<17;frame++){
  step();
  tickNorthernSwimmer(game,hero,cars,.05);
  if([0,5,10,15].includes(frame)){
   const car=cars[hero.trainRide?.car??squid.lift.car];
   behavior.rescue.push({time:t.time,mode:squid.mode,player:{x:hero.x,y:hero.y,...hero.northernSquidLift},coachX:car.x});
   draw('05-lift-'+String(frame+1).padStart(2,'0'),firstLanding.x+50,firstLanding.y-25,.98);
  }
 }
 check(hero.trainRide&&!hero.swimming&&Math.hypot(hero.x-from.x,hero.y-from.y)>10&&
  Math.hypot(cars[hero.trainRide.car].x-firstLanding.x,cars[hero.trainRide.car].y-firstLanding.y)>20,'Squid returned swimmer to a still-moving coach.');

 t.distance=aquariumDistance;cars=trainCars(t);onCoach(cars[2],32);
 const crossing=northernSquidCrossing(t);
 check(trainInteraction(game,hero,cars)&&hero.swimming&&!canSquidReach(t,squid,hero),
  'Opened the opposite-side hatch without crossing glass or snapping the swimmer to the squid.');
 behavior.crossing=[];
 for(let frame=0;frame<120&&!canSquidReach(t,squid,hero);frame++){
  step();
  if(frame%6===0){
   behavior.crossing.push({x:squid.x,y:squid.y,mode:squid.mode,depth:squid.submergence||0,under:!!squid.underTube});
   draw('05-crossing-'+String(frame+1).padStart(2,'0'),crossing.center.x,crossing.center.y-30,1.03);
  }
  if(!squid.underTube&&squidWaterBlocked(t,squid.x,squid.y))throw Error('The squid touched solid glass or reef at swim height.');
 }
 check(canSquidReach(t,squid,hero)&&behavior.crossing.some(point=>point.under)&&squid.submergence===0,
  'Approached the opposite swimmer through the deeper channel and resurfaced without intersecting glass or reef.');
 check(trainInteraction(game,hero,cars)&&squid.lift?.id===hero.id,'Opposite-side swimmer can ask to return to a moving coach.');
 for(let frame=0;frame<17;frame++){step();tickNorthernSwimmer(game,hero,cars,.05);}
 check(hero.trainRide&&!hero.swimming,'Both hatch sides allow a clean moving-coach return.');

 const guest=game.addPlayer('gamepad0','Peaceful Swimmer');
 const stageSwimmer=(player,dx,dy)=>{
  delete player.trainRide;
  const x=squid.x+dx,y=squid.y+dy,length=Math.hypot(dx,dy)||1;
  Object.assign(player,{x,y,northernAquarium:true,swimming:true,faceX:-dx/length,faceY:-dy/length,invuln:0,consumeInput:false});
 };
 stageSwimmer(guest,16,18);
 const hitPoint=[[0,24],[20,12],[-20,12],[0,-24]].find(([dx,dy])=>!squidWaterBlocked(t,squid.x+dx,squid.y+dy,1));
 stageSwimmer(hero,...hitPoint);
 const hp=hero.hp,guestHp=guest.hp;
 check(tryStrikeNorthernSquid(game,hero,{attack:true},{}),'An aimed attack provoked the squid.');
 behavior.retaliation=[];
 const squeezeCamera={x:squid.x,y:squid.y-26};
 for(let frame=0;frame<13;frame++){
  step(false);
  behavior.retaliation.push({mode:squid.mode,targetId:squid.targetId,reach:squid.reach,depth:squid.submergence||0,
   crossing:squid.crossing?.stage,heroHp:hero.hp,guestHp:guest.hp});
  if(frame%3===0)draw('06-windup-'+String(frame+1).padStart(2,'0'),squeezeCamera.x,squeezeCamera.y,1.45);
 }
 if(!behavior.retaliation.some(phase=>phase.mode==='windup'&&phase.targetId===hero.id&&phase.reach>0))
  throw Error('No wind-up reach aimed at the provocateur. '+JSON.stringify(behavior.retaliation));
 check(true,'Wind-up presented live arm aim toward the provoking player.');
 check(hero.hp<hp&&guest.hp===guestHp&&squid.victim===hero.id&&hero.stun>=.7,
  `Retaliation visibly squeezed and hurt only the provocateur (${hp} → ${hero.hp}).`);
 draw('06-squid-retaliation',squid.x,squid.y-26,1.45);
 const after=hero.hp;
 for(let frame=0;frame<29;frame++)step(false);
 check(hero.hp===after&&guest.hp===guestHp&&!squid.victim&&squid.mode==='approach'&&squid.targetId===guest.id,
  'Squeeze releases once, then returns to assisting the peaceful swimmer.');
 const shoalCenter=group=>{
  const {fish}=group;
  return {x:fish.reduce((sum,body)=>sum+body.x,0)/fish.length,
   y:fish.reduce((sum,body)=>sum+body.y,0)/fish.length};
 };
 const startFish=reefSchoolPositions(t);
 behavior.fish=[];
 for(let frame=0;frame<=126;frame++){
  if(frame%42===0){
   const beforePaint=reefSchoolPositions(t);
   draw('07-schooling-'+String(frame/42+1).padStart(2,'0'),7150,-4390,1.38);
   check(JSON.stringify(reefSchoolPositions(t))===JSON.stringify(beforePaint),'Reef frame '+(frame/42+1)+' leaves the independent fish simulation unchanged.');
   behavior.fish.push({time:t.time,schools:beforePaint.map(shoalCenter)});
  }
  if(frame<126)step(false);
 }
 const endFish=reefSchoolPositions(t);
 const motionTotal=endFish.map((group,i)=>behavior.fish.slice(1).reduce((sum,frame,k)=>{
  const before=behavior.fish[k].schools[i],after=frame.schools[i];
  return sum+Math.hypot(after.x-before.x,after.y-before.y);
 },0));
 check(startFish.length===6&&endFish.every(group=>group.fish.every(body=>Math.abs(body.x-group.x)<=group.rx&&Math.abs(body.y-group.y)<=group.ry))&&
  motionTotal.filter(distance=>distance>16).length>=5,'Six boid schools stay in the reef and move as groups in a stationary camera.');
 const measureSchool=()=>{
  const groups=reefSchoolPositions(t),school=groups[2],center=shoalCenter(school),n=school.fish.length;
  return {...center,spread:school.fish.reduce((sum,b)=>sum+Math.hypot(b.x-center.x,b.y-center.y)/n,0),
   alarm:school.fish.reduce((sum,b)=>sum+b.alarm/n,0),
   turns:groups.flatMap(group=>group.fish).filter(b=>b.turning>0).length,
   intersections:groups.flatMap(group=>group.fish).filter(b=>squidWaterBlocked(t,b.x,b.y,2)).length};
 };
 const advanceSchools=(frames,predator)=>{
  for(let i=0;i<frames;i++){
   t.time+=1/30;game.time+=1/30;squid.phase+=1/30;
   tickReefSchools(t,1/30,predator);
  }
 };
 advanceSchools(105,null);
 const calm=measureSchool(),oldSquid={...squid};
 const focus={x:calm.x-14,y:calm.y-5};
 draw('08-fish-before-squid',focus.x,focus.y,1.55);
 Object.assign(squid,{x:calm.x+15,y:calm.y-6,mode:'windup',underTube:false,submergence:0});
 advanceSchools(42,squid);
 const scatter=measureSchool();
 draw('08b-squid-scatters-fish',focus.x,focus.y,1.55);
 Object.assign(squid,oldSquid);
 advanceSchools(180,null);
 const recovered=measureSchool();
 draw('08c-fish-reconverge',focus.x,focus.y,1.55);
 behavior.squidAndFish={calm,scatter,recovered};
 check([calm,scatter,recovered].every(state=>state.intersections===0)&&calm.turns>0,
  'The schools sample ahead and steer around solid native reef and glass at swim height.');
 check(scatter.alarm>.33&&scatter.spread>calm.spread*1.45&&recovered.alarm<.01&&recovered.spread<scatter.spread*.8,
  'The displayed squid disperses the fish, and the schools gather after it leaves. '+JSON.stringify(behavior.squidAndFish));
 return {title:document.title,checks,captures,cameras,behavior};
 });
}
