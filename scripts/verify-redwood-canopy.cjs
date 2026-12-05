const {app,BrowserWindow}=require('electron');
const {mkdirSync,mkdtempSync,writeFileSync}=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');

const root=path.resolve(__dirname,'..');
const source=path.resolve(process.env.WILDBOUND_VERIFY_APP||root);
const releaseFolder=path.basename(path.resolve(source,'../../..'));
const build=/^\d+\.\d+\.\d+$/.test(releaseFolder)?releaseFolder:null;
const output=path.join(root,'test-output','redwood-canopy',source===root?'':build||'packaged');
mkdirSync(output,{recursive:true});
app.setPath('userData',mkdtempSync(path.join(tmpdir(),'wildbound-redwood-')));
app.commandLine.appendSwitch('mute-audio');

app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1260,height:820,useContentSize:true,
  webPreferences:{offscreen:true,backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const errors=[];
 win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 const run=expression=>win.webContents.executeJavaScript(expression);
 const timer=setTimeout(()=>app.exit(2),110000);
 try{
  await win.loadFile(path.join(source,'index.html'),{query:{tools:'1'}});
  await run(`(${playtest})()`);
  for(const [name,stage] of [['01-trail','ground'],['08-forest-floor','groundWide'],['02-raptor','aerial'],['03-rope-bridge','bridge'],['04-treehouse','village'],['05-crown','crown'],['09-bear-and-den','bear'],['06-lake','lake'],['10-starfall-staff','starfallAim'],['11-starfall-over-redwood-lake','starfall']]){
   await run(`redwoodQa.${stage}()`);
   await run('redwoodQa.waitForPaint()');
   writeFileSync(path.join(output,name+'.png'),(await win.webContents.capturePage()).toPNG());
  }
  const report={source,build,muted:win.webContents.isAudioMuted(),errors,checks:await run('redwoodQa.checks')};
  writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));
  if(errors.length)throw Error(errors.join('\n'));
  console.log(JSON.stringify(report));
  app.exit(0);
 }catch(error){console.error(error.stack,errors);app.exit(1);}
 finally{clearTimeout(timer);}
});

async function playtest(){
 await wildboundBoot.ready;
 const raf=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=()=>0;
 await new Promise(resolve=>raf(resolve));
 const {Game}=await import('./src/core.mjs');
 const {Renderer}=await import('./src/render.mjs');
 const {drawTrainTest}=await import('./src/train-world-art.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs');
 const {wildLandsSurface,wildLandsTravel}=await import('./src/wild-lands-world.mjs');
 const {trainPrompt}=await import('./src/train-test.mjs');
 const {ITEMS}=await import('./src/items.mjs');
 const {wildBiomeTargets}=await import('./src/wild-biome-spawns.mjs');
 const {drawRedwoodSkyBird,redwoodBearActor,redwoodSkyBirds}=await import('./src/redwood-fauna-art.mjs');
 const {REDWOOD_BOULDERS,REDWOOD_ELDER,REDWOOD_GUIDE,REDWOOD_HOLLOWS,REDWOOD_LAKE,REDWOOD_RELIC,REDWOOD_SHARDS,REDWOOD_SITE}=await import('./src/redwood-layout.mjs');
 const {redwoodGuideActor}=await import('./src/redwood-traversal.mjs');
 const tools=wildboundPolishTest,checks=[];
 const check=(condition,label)=>{if(!condition)throw Error(label);checks.push(label);};
 const game=new Game(()=>.42,{deferWorld:true});
 game.addPlayer('keyboard','Redwood Explorer');
 game.phase='play';game.openingBoard=false;game.persist=()=>{};
 game.spriteLibrary=tools.assets.library;
 check(enterWildLands(game,{persistent:true}).ok,'Normal Wild Lands entry');
 const player=game.players[0],train=game.trainTest;
 train.terrainStream?.worker.terminate();
 delete train.terrainStream;
 train.streamDisabled=true;train.preparing=false;train.noticeUntil=0;
 game.sky.elapsed=89;
 tools.game=game;tools.show('play');
 const loading=document.querySelector('#creature-motion-loading');
 if(loading&&!loading.hidden)await new Promise(resolve=>{
  const observer=new MutationObserver(()=>{if(loading.hidden){observer.disconnect();resolve();}});
  observer.observe(loading,{attributes:true,attributeFilter:['hidden']});
 });
 const renderer=new Renderer(document.querySelector('#game-canvas'),tools.assets);
 tools.renderer=renderer;
 const draw=()=>{
  renderer.trainScene=null;
  for(let frame=0;frame<3;frame++)renderer.draw(game,1/30);
  tools.heroUI.draw(game,renderer);
 };
 const update=(input={})=>game.update(1/60,{keyboard:input});
 const use=()=>{update({interact:true});update();};
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const walk=target=>{
  for(let frame=0;frame<185&&distance(player,target)>5;frame++){
   const dx=target.x-player.x,dy=target.y-player.y,norm=Math.max(2.4,Math.hypot(dx,dy));
   update({x:dx/norm,y:dy/norm});
  }
  check(distance(player,target)<7,`Walk to ${target.x}, ${target.y}`);
 };
 const place=({x,y,tier},redwoodTier=tier||0)=>Object.assign(player,{x,y,redwoodTier,jumpHeight:0,jumpVelocity:0,
  trainGround:[0,100,196,288,366][redwoodTier],trainVisualLift:[0,100,196,288,366][redwoodTier]});
 const waitForPaint=()=>new Promise(resolve=>raf(()=>raf(()=>setTimeout(resolve,70))));
 const frameAt=(x,y,zoom)=>{
  renderer.cameraOverride={x,y,zoom};renderer.trainScene=null;
  try{drawTrainTest(renderer,game,1/30);}
  finally{renderer.cameraOverride=null;}
 };
 const route=tier=>REDWOOD_GUIDE.filter(point=>point.tier===tier);
 window.redwoodQa={checks,waitForPaint,
  ground(){
   check(wildLandsTravel(game,REDWOOD_SITE.id).ok,'Redwood travel selector destination');
   walk(REDWOOD_GUIDE[0]);
   for(let i=0;i<50;i++)update();
   check(redwoodGuideActor(train,player)?.x===REDWOOD_GUIDE[1].x,'Squirrel reaches the next waypoint and waits');
   draw();
  },
  groundWide(){
   renderer.cameraOverride={x:REDWOOD_SITE.x+128,y:REDWOOD_SITE.y+34,zoom:1.18};
   renderer.trainScene=null;
   try{drawTrainTest(renderer,game,1/30);}
   finally{renderer.cameraOverride=null;}
  },
  aerial(){
   const normalTime=game.time;
   game.time=7.8;
   const [raptor,magical]=redwoodSkyBirds(game.time);
   check(raptor.height>288&&magical.height>366,'Raptor and magical bird use separate flights at canopy height');
   const trail=document.createElement('canvas').getContext('2d');
   for(let face=0;face<8;face++){
    const angle=face*Math.PI/4,dots=[];
    trail.fillRect=(x,y)=>{if(['#a6d8b9','#f9e7a3'].includes(trail.fillStyle))dots.push(x*Math.sin(angle)-y*Math.cos(angle));};
    drawRedwoodSkyBird(trail,{...magical,angle,x:0,y:0,height:0},game.time);
    check(dots.length===7&&Math.max(...dots)<0,'All bird motes trail the tail in facing '+face);
   }
   renderer.cameraOverride={x:raptor.x,y:raptor.y-raptor.height*.44,zoom:.73};
   renderer.trainScene=null;
   try{drawTrainTest(renderer,game,1/30);}
   finally{renderer.cameraOverride=null;game.time=normalTime;}
  },
  bridge(){
   for(const point of route(0).slice(1))walk(point);
   check(trainPrompt(game,player).includes('CLIMB UP'),'Hollow interaction prompt');
   use();check(player.redwoodTier===1,'Interaction reaches first canopy tier');
   const visitor={...player,id:99,redwoodTier:0};
   const targets=wildBiomeTargets(game,{x:player.x,y:player.y},[player,visitor]);
   check(targets.length===1&&targets[0]===visitor,'The bear can track a ground visitor while the explorer climbs');
   const waypoints=route(1);
   for(const point of waypoints.slice(1,-2))walk(point);
   draw();
  },
  village(){
   for(const point of route(1).slice(-2))walk(point);
   use();check(player.redwoodTier===2,'Second hollow reaches upper branches');
   for(const point of route(2).slice(1))walk(point);
   use();check(player.redwoodTier===3,'Third hollow reaches the village route');
   for(const point of route(3).slice(1,-1))walk(point);
   walk({x:REDWOOD_ELDER.x+17,y:REDWOOD_ELDER.y+12});
   use();check(player.npcQuests.redwoodCanopy.phase==='seek-shards','Elder starts the six-shard quest through the normal interaction');
   draw();
  },
  crown(){
   for(const shard of REDWOOD_SHARDS){place(shard);use();}
   place(REDWOOD_ELDER);use();
   check(player.npcQuests.redwoodCanopy.phase==='seek-frame','Six shards become the incomplete crystal');
   walk(REDWOOD_HOLLOWS[3].a);
   use();check(player.redwoodTier===4,'Fourth hollow reaches the pinnacle canopy');
   walk(REDWOOD_RELIC);use();
   check(player.npcQuests.redwoodCanopy.phase==='bring-frame','Ancient staff found in the mystic cache');
   draw();
   place(REDWOOD_ELDER);use();
   check(player.inventory.some(item=>item?.type==='redwood_starfall_staff'),'Elder awards the Starfall Staff');
  },
  bear(){
   const den=REDWOOD_BOULDERS.find(rock=>rock.kind==='den');
   const normalTime=game.time;game.time=27;
   const bear=redwoodBearActor(game.time);
   check(distance(bear,den)<70,'Redwood brown bear patrol reaches its stone den');
   place({x:den.x-83,y:den.y+32});
   try{frameAt(den.x-19,den.y+12,1.64);}
   finally{game.time=normalTime;}
  },
  lake(){
   check(wildLandsTravel(game,REDWOOD_LAKE.id).ok,'Redwood Lake travel selector destination');
   walk(REDWOOD_LAKE);
   check(ITEMS.arthur_crown&&ITEMS.excalibur,'Museum crown and sword are registered');
   check(!trainPrompt(game,player).includes('LADY OF THE LAKE'),'Lady does not appear without the crown');
   player.equipment.head='arthur_crown';
   check(trainPrompt(game,player).includes('LADY OF THE LAKE'),'Wearing the crown reveals the Lady');
   use();
   check(player.inventory.some(item=>item?.type==='excalibur'),'Lady delivers Excalibur');
   draw();
  },
  starfallAim(){
   train.time+=8;
   const shot={x:REDWOOD_LAKE.x+10,y:REDWOOD_LAKE.y-14};
   const firingPosition={x:shot.x-76,y:shot.y};
   check(wildLandsSurface(train.design,firingPosition.x,firingPosition.y)!=='water','Starfall is demonstrated from the real Redwood Lake bank');
   place(firingPosition);
   const {x,y}=shot;
   game.enemies=[{id:9991,kind:'lion',faction:'enemy',x,y,hp:240,maxHp:240,faceX:-1,faceY:0,step:0}];
   player.equipment={hand1:'redwood_starfall_staff'};
   Object.assign(player,{faceX:1,faceY:0,charge:.9,bowAiming:true,mana:100,swimming:false,attack:0,consumeInput:false});
   frameAt(x-27,y-2,1.58);
  },
  starfall(){
   const dummy=game.enemies[0];
   check(game.attack(player,1.2),'Awarded Starfall Staff casts through the ordinary attack action at Redwood Lake');
   player.charge=0;player.bowAiming=false;
   for(let frame=0;frame<12;frame++){game.time+=.04;game.tickProjectiles(.04);}
   frameAt(dummy.x-19,dummy.y-12,1.58);
   for(let frame=0;frame<23;frame++){game.time+=.04;game.tickProjectiles(.04);}
   check(dummy.hp<240,'Charged falling shards deal impact damage at Redwood Lake');
  },
 };
}
