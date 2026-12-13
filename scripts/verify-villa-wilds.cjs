const path=require('node:path'),fs=require('node:fs'),root=path.resolve(__dirname,'..');
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const child=require('node:child_process').spawnSync(path.join(root,'node_modules/electron/dist/electron.exe'),[__filename,'--mute-audio',...process.argv.slice(2)],{cwd:root,env,encoding:'utf8',timeout:180000});if(child.stdout)process.stdout.write(child.stdout);if(child.stderr)process.stderr.write(child.stderr);process.exit(child.status??1);}
const {app,BrowserWindow}=require('electron'),out=path.join(root,'test-output/wild-review');fs.mkdirSync(out,{recursive:true});app.setPath('userData',path.join(out,'isolated-profile'));app.commandLine.appendSwitch('mute-audio');const deadline=setTimeout(()=>app.exit(1),170000);
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1280,height:850,webPreferences:{backgroundThrottling:false}}),errors=[];w.webContents.setAudioMuted(true);w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
try{await w.loadFile(path.join(process.env.WILDBOUND_VERIFY_APP||root,'index.html'));await w.webContents.executeJavaScript('wildboundBoot.ready');if(process.argv.includes('--treasures'))await w.webContents.executeJavaScript('window.verifyTreasures=true');const result=await w.webContents.executeJavaScript(`(async()=>{
 window.requestAnimationFrame=()=>0;
 const {Game}=await import('./src/core.mjs'),{Assets}=await import('./src/assets.mjs'),{Renderer}=await import('./src/render.mjs'),{generateWorld}=await import('./src/world.mjs');
 const checks=[],images={},ok=(v,m)=>{if(!v)throw Error(m);checks.push(m);};
 const {HOUSE_KEY}=await import('./src/house-design.mjs');
 localStorage.setItem(HOUSE_KEY,JSON.stringify({active:'qa',designs:[{id:'qa',house:(await import('./src/published-garden-villa.mjs')).default}]}));
 window.Worker=undefined;const assets=new Assets();await assets.load();const g=new Game(()=>.5),p=g.addPlayer('keyboard','House QA');g.start();Object.assign(g,generateWorld(42,'house'),{seed:42,environment:'house',generatedEnvironment:'house',phase:'play',openingBoard:false,bloom:3,event:null,weather:null,enemies:[]});g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;
 const canvas=document.createElement('canvas');canvas.style.cssText='width:1280px;height:850px';document.body.append(canvas);const r=new Renderer(canvas,assets);
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{trainInteraction}=await import('./src/train-test.mjs');
 ok(enterWildLands(g,{homeStart:true,persistent:true,finalGame:true}).ok,'enter');
 const t=g.trainTest;t.preparing=false;r.setDynamicShadows(false);
 const tick=(i={})=>g.update(.03,{keyboard:i});
 const move=(x,y)=>{Object.assign(p,{x,y,ui:null,swimming:false,groundHeight:0,jumpHeight:0,jumpVelocity:0});tick();};
 const snap=name=>{r.trainScene=null;r.draw(g,.016);images[name]=canvas.toDataURL();};
 tick();
 const {backyardBall}=await import('./src/backyard-ball.mjs'),ball=backyardBall(g.house);
 move(ball.x-23,ball.y);p.faceX=1;p.faceY=0;const x=ball.x;snap('ball');ok(trainInteraction(g,p),'kick interact');tick();ok(ball.x>x,'ball rolls');
 const home=g.house;
 const {equip}=await import('./src/items.mjs');
 const mount=home.furniture.find(f=>f.kind==='shovel_mount');
 move(mount.x+10,mount.y+29);snap('garage');ok(trainInteraction(g,p)&&mount.opened,'take shovel');
 ok(equip(p,p.inventory.findIndex(a=>a?.type==='shovel')),'equip shovel');
 ok(!g.attack(p),'no concrete digging');
 move(7844,6527);p.faceX=0;p.faceY=-1;
 const sounds=[];g.onSound=id=>sounds.push(id);
 ok(g.attack(p)&&p.digTarget,'start digging');for(let i=0;i<9;i++)tick();snap('dig');for(let i=0;i<10;i++)tick();
 ok(sounds.includes('dig')&&t.digging?.holes.length,'dig impact');
 snap('gem');ok(g.loot.some(a=>a.type==='sapphire'),'gem spawned');
 for(let i=0;i<10;i++)tick();p.faceX=0;p.faceY=-1;g.attack(p);for(let i=0;i<25;i++)tick();
 ok(g.loot.filter(a=>a.type==='sapphire').length===1,'once per game');
 g.stationOwls=[{x:p.x+32,y:p.y+16,owner:p.id,faceX:1,faceY:0,owlHeight:10,owlPhase:'fly'}];
 const {visitDiagonCritters}=await import('./src/diagon-critters.mjs');
 const markers=()=>{const bySite=new Map();visitDiagonCritters(g,a=>{if(a.siteId)bySite.set(a.siteId,a);});return bySite;};
 ok(markers().get('garden-oaks')?.departure,'garden monarch leaves on discovery');
 if(window.verifyTreasures){
  for(let i=0;i<72;i++)tick();
  ok(!markers().has('garden-oaks'),'garden stays cleared');
  t.finalGame.opened=true;tick();
  const {treasureSites}=await import('./src/treasure-sites.mjs');
  const sites=treasureSites(g).filter(s=>s.id!=='garden-oaks');
  ok(sites.length===16,'16 wild treasures');
  for(const site of sites){
   const a=markers().get(site.id);
   ok(a,site.id+' patrolling');
   move(a.x,a.y+21);p.faceX=0;p.faceY=-1;
   ok(g.attack(p)&&p.digTarget,site.id+' dig');
   for(let i=0;i<17;i++)tick();
   ok(t.digging.found[site.id]&&a.departure&&g.loot.some(l=>l.type===site.item&&Math.hypot(l.x-a.x,l.y-a.y)<75),site.id+' loot and flight');
   if(site===sites[0])snap('wild-flight');
   for(let i=0;i<10;i++)tick();
  }
  for(let i=0;i<80;i++)tick();
  ok(markers().size===0,'all markers gone');
  const {restoreWildLands,snapshotWildLands}=await import('./src/wild-lands-session.mjs');
  const {tickDiagonCritters}=await import('./src/diagon-critters.mjs');
  g.trainTest=restoreWildLands(JSON.parse(JSON.stringify(snapshotWildLands(t))));
  tickDiagonCritters(g,.03);
  ok(Object.keys(g.trainTest.digging.found).length===17&&markers().size===0,'save round trip retains all discoveries');
  return {checks,images};
 }
 r.setDynamicShadows(true);g.sky.elapsed=90;snap('pet');g.stationOwls=[];r.setDynamicShadows(false);
 move(8040,6570);snap('chairs');
 const {wildHomesteadDivingBoard}=await import('./src/wild-homestead-pool-board.mjs'),board=wildHomesteadDivingBoard(t.design);
 move(board.baseX+4,board.y+11);ok(p.divingBoardSupport,'lenient board');snap('board');
 move(8426,7294);p.faceX=1;p.faceY=0;ok(trainInteraction(g,p),'chair interact');snap('desk');
 const {activeHouseSeat,houseSeatPose}=await import('./src/house-chair-seating.mjs');
 const chair=activeHouseSeat(g,p);ok(chair&&houseSeatPose(p,chair,48).faceX===1,'east chair');tick({x:-1});
 const door=home.doors.find(a=>a.y===6922&&a.x>8300&&a.x<8400);
 if(door){door.open=true;delete door.transition;}
 move(8410,6980);snap('door');
 move(8350,6790);snap('plant');
 move(8355,6690);snap('trees');
 g.dropLoot(p.x+28,p.y+3,'healing_wand',1,'Christmas surprise',true);r.showLootDetails=true;snap('popup');
 move(7703,7540);g.sky.elapsed=350;snap('fogNight');g.sky.elapsed=90;
 move(7703,7540);snap('fog');
 const {wardPressure}=await import('./src/final-expedition.mjs');
 for(let i=0;i<24;i++)tick({x:-1});const depth=wardPressure(p.x,p.y).x;
 for(let i=0;i<14;i++)tick();ok(depth>0&&depth<=16&&wardPressure(p.x,p.y).x<1,'spring '+depth);
 const {damageStructureProjectile}=await import('./src/structure-destruction.mjs');
 move(7950,6960);
 for(const x of [7905,7945])damageStructureProjectile(g,{x,y:6930,damage:220,structureCharge:1,vx:0,vy:1});
 g.time+=.35;snap('collapse');g.time+=1.1;snap('debris');
 move(7800,6870);snap('gap');
 const mail=home.furniture.find(a=>a.kind==='mailbox');move(mail.x-20,mail.y+10);snap('mail');
 ok(trainInteraction(g,p)&&p.ui?.chestTitle==='Mailbox'&&g.storageFor(p)?.[0]?.type==='santa_letter','mailbox UI');
 move(8580,7440);ok(trainInteraction(g,p)&&p.ui?.panel==='chest'&&g.storageFor(p)[0].type==='potion','site UI');snap('site');
 g.inventoryAction(p,'use');ok(g.storageFor(p)?.every(item=>!item),'take site loot');
 p.ui=null;ok(trainInteraction(g,p)&&g.storageFor(p).every(item=>!item),'reopen empty chest');
 const stop=t.design.wildStops.find(s=>s.id==='house');
 const {wildLandsSurfaceAt:surface}=await import('./src/wild-lands-world.mjs');
 const bank=stop.x+580;
 const positions=[];for(let y=7400;y<7770;y+=5)if(surface(t.design,bank+16,y)==='shallow'&&surface(t.design,bank+75,y)==='water')positions.push(y);
 ok(positions.length>0,'shallow and swim '+bank+' '+positions[0]);
 move(bank+16,positions[Math.floor(positions.length/2)]);snap('river');ok(!p.swimming,'wading');move(bank+75,p.y);ok(p.swimming,'swimming');
 t.finalGame.opened=true;
 const {overlookMazeFor,damageOverlookProjectile}=await import('./src/overlook-maze.mjs');
 const maze=overlookMazeFor(g);move(maze.chest.x,maze.chest.y-35);snap('maze');
 const bush=maze.parts.find(b=>Math.hypot(b.x-p.x,b.y-p.y)<113&&!b.entranceGap);
 ok(damageOverlookProjectile(g,{x:bush.x+5,y:bush.y+5,fire:true,damage:20},2),'light hedge');
 tick();snap('burn');for(let i=0;i<65;i++)tick();ok(maze.state.damage[bush.id]===50,'hedge burns away');snap('ash');
 const {drawBoardMagic}=await import('./src/board-magic.mjs');
 const pen=document.createElement('canvas');pen.width=300;pen.height=240;const ctx=pen.getContext('2d');ctx.translate(150,120);ctx.scale(5,5);
 drawBoardMagic(ctx,2,{energy:'#72ffdc',glow:1,swirlSpeed:1,letters:'#fff',particles:30});images.portal=pen.toDataURL();
 const {railwayStations,stationHardscapeHeightAt}=await import('./src/railway-station.mjs');
 const cargo=railwayStations(t.design).flatMap(w=>w.station.props.filter(a=>['flower_tub','parcels','luggage_cart'].includes(a.kind)));
 ok(cargo.length&&cargo.every(a=>stationHardscapeHeightAt(t.design,a.x,a.y)>0),'station props on paving '+cargo.length);
 for(const kind of ['parcels','flower_tub','luggage_cart']){
  const box=cargo.find(a=>a.kind===kind);if(box){move(box.x-50,box.y+25);snap(kind);}
 }
 const {snapshotWildLands,restoreWildLands}=await import('./src/wild-lands-session.mjs');
 const restored=restoreWildLands(JSON.parse(JSON.stringify(snapshotWildLands(t))));
 ok(restored.digging?.found?.['garden-oaks'],'garden save');
 move(6240,9037);ok(p.swimming,'continuous mouth');snap('mouth');
 move(7048,8652);snap('camp');
 for(let y=8400;y<9900;y+=4)if(surface(t.design,10328,y)==='shallow'&&surface(t.design,10328,y-8)==='grass'){
  move(10328,y-40);snap('surf');
  move(10328,y+170);if(!p.swimming)continue;
  p.equipment.hand1='sword';p.equipment.hand2=null;
  tick({attack:true});tick();ok(p.attack>0,'tap strikes at surface');
  g.stationOwls=[{x:p.x-46,y:p.y+18,owner:p.id,faceX:1,faceY:0,owlHeight:20,owlPhase:'fly'}];
  g.enemies.push({id:4321,kind:'shore_goblin',sprite:'shore_goblin',hp:72,maxHp:72,x:p.x+42,y:p.y,faceX:-1,faceY:0,swimming:true,moving:true,shoreRole:'spear',animationAction:'run'});
  snap('waterFight');ok(r.waterInteractions.stats.kinds?.companion,'pet reflection');break;
 }
 ok(images.waterFight,'ocean test location');
 const {Designer}=await import('./src/designer.mjs'),{EVENTS}=await import('./src/core.mjs'),{creatures}=await import('./src/definitions.mjs'),{ITEMS}=await import('./src/items.mjs');
 const {tickWildBiomeLeash}=await import('./src/wild-biome-spawns.mjs');
 const perfGuards=Array.from({length:24},(_,i)=>{
  const x=10142+(i%6)*60,y=8600+Math.floor(i/6)*65;
  return {id:i+1,kind:'skeleton',hp:60,x,y,homeX:x,homeY:y,wildSpawnKey:'qa-'+i,step:0,speed:60};
 });
 for(const enabled of [false,true]){
  creatures.skeleton.behaviors.roam=enabled;
  const samples=[];let walks=0;
  for(let i=0;i<720;i++){
   const start=performance.now();
   for(const e of perfGuards){tickWildBiomeLeash(g,e,1/60,[]);if(e.moving)walks++;}
   if(i>=120)samples.push(performance.now()-start);
  }
  samples.sort((a,b)=>a-b);
  ok(enabled?walks>0:walks===0,'24 idle skeletons roaming '+enabled+' median/p95/max ms '+[samples[300],samples[570],samples[599]].map(x=>x.toFixed(2)).join('/')+' moving ticks '+walks);
 }
 const designer=new Designer(assets,EVENTS,ITEMS,()=>{});designer.kind='skeleton';designer.open();
 const routine=Array.from(designer.dialog.querySelectorAll('select')).find(el=>el.value==='patrol');
 ok(routine,'skeleton Studio preset');routine.value='sentry';routine.dispatchEvent(new Event('change'));
 ok(creatures.skeleton.wildRoam.routine==='sentry','Studio routine change');designer.dialog.close();return {checks,images};})()`);
for(const [name,data]of Object.entries(result.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));if(errors.length)throw Error(errors.join('\n'));const report={passed:result.checks.length,checks:result.checks,failed:0,errors,muted:w.webContents.isAudioMuted()};fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));clearTimeout(deadline);app.exit(0);
}catch(e){console.error(e.stack,errors);clearTimeout(deadline);app.exit(1);}});
