import test from 'node:test';
import assert from 'node:assert/strict';
import {expeditionActorsFor} from '../src/expedition-player-layers.mjs';
import {Game} from '../src/core.mjs';
import {creatures} from '../src/definitions.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {WILD_LANDS_GATES,WILD_LANDS_EXIT,wildLandsInteract,wildLandsSurfaceAt,wildLandsGround} from '../src/wild-lands-world.mjs';
import {nearestTrainTrack} from '../src/train-track.mjs';
import {WILD_BIOME_GROUPS,rareForestSkunkCell,MAX_WILD_SKUNKS,recordWildBiomeDefeat,tickWildBiomeSpawns,wildBiomeSafe,wildBiomeTargets} from '../src/wild-biome-spawns.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {wildHomesteadBackyardAt} from '../src/wild-homestead-layout.mjs';

function fixture(){
 const g=new Game(()=>.5),p=g.addPlayer('keyboard','Wilds explorer');
 g.start();g.openingBoard=false;g.persist=()=>{};
 assert.ok(enterWildLands(g,{persistent:true}).ok);
 g.trainTest.preparing=false;
 return {g,p,t:g.trainTest};
}
const active=g=>g.enemies.filter(e=>e.wildSpawnKey&&e.hp>0);
const update=(g,n=44)=>{for(let i=0;i<n;i++)g.update(.05,{keyboard:{}});};
const travel=(g,p,x,y,n)=>{Object.assign(p,{x,y,ui:null});update(g,n);};
const serialize=g=>JSON.parse(JSON.stringify(saveSession(g)));
function wakeAt(g,p,x,y){
 Object.assign(p,{x,y,ui:null});g.trainTest.streamDisabled=true;
 for(let i=0;i<19;i++){g.trainTest.time+=.36;tickWildBiomeSpawns(g);}
}

test('surface habitat populations wake around explorers on valid ground, away from the railway and landmarks',()=>{
 const {g,p,t}=fixture();
 for(const [biome,x,y] of [['jungle',4100,2600],['forest',6000,4800],['ice',9050,5380],
  ['graveyard',4550,6600],['house',8800,8100],['beach',11200,8890],['swamp',12800,2600]]){
  travel(g,p,x,y);
  const local=active(g).filter(e=>Math.hypot(e.homeX-x,e.homeY-y)<1020&&e.wildSpawnBiome===biome);
  assert.ok(local.length,biome+' has active native monsters');
  for(const e of local){
   assert.ok(WILD_BIOME_GROUPS[biome].some(group=>group.includes(e.kind)));
   assert.equal(creatures[e.kind].faction,e.kind==='skunk'?'neutral':'enemy');
   assert.equal(wildLandsSurfaceAt(t.design,e.homeX,e.homeY),'grass');
   assert.ok(nearestTrainTrack(t.route,e.homeX,e.homeY).distance>=105);
   assert.ok(!wildBiomeSafe(t,e.homeX,e.homeY));
   assert.ok(!g.blocked(e.homeX,e.homeY,10));
  }
  assert.ok(active(g).length<=24);
 }
});

test('ambient Homestead backyard placements stay clear and the nearby wilderness still spawns',()=>{
 const {g,p,t}=fixture();
 const backyard={x:7900,y:6528},southApproach={x:7900,y:7190};
 assert.ok(wildHomesteadBackyardAt(t.design,backyard.x,backyard.y));
 assert.equal(wildHomesteadBackyardAt(t.design,southApproach.x,southApproach.y),false);
 assert.ok(wildBiomeSafe(t,backyard.x,backyard.y));
 (t.wildBiomeSpawns??={})['surface:15:12:0']={home:backyard,hp:20};
 wakeAt(g,p,southApproach.x,southApproach.y);
 assert.ok(active(g).length>0);
 assert.ok(active(g).every(enemy=>!wildHomesteadBackyardAt(t.design,enemy.homeX,enemy.homeY)));
});

test('older backyard snapshots retire ambient birth points and preserve a Gameboard encounter at the same site',()=>{
 const {g,p,t}=fixture();
 const site={x:7900,y:6528};
 const ambientKey='surface:15:12:0',boardKey='homestead-board-encounter';
 const enemy=(kind,key)=>({id:g.nextId++,kind,wildSpawnKey:key,wildSpawnRoom:'surface',faction:'enemy',
  ...site,homeX:site.x,homeY:site.y,hp:20,maxHp:70,speed:100});
 g.enemies.push(enemy('spider',ambientKey),enemy('wolf',boardKey));
 const authored={id:g.nextId++,kind:'beetle',...site,hp:40};
 g.enemies.push(authored);
 t.wildBiomeSpawns={[ambientKey]:{home:site,hp:20}};
 t.homesteadBoard={encounter:{...site,kind:'wolf',biome:'house'}};
 Object.assign(p,{x:site.x-36,y:site.y});
 const loaded=restoreSession(serialize(g)),restored=loaded.trainTest;
 assert.ok(!loaded.enemies.some(actor=>actor.wildSpawnKey===ambientKey));
 assert.deepEqual(restored.wildBiomeSpawns[ambientKey],{hp:20});
 assert.ok(loaded.enemies.some(actor=>actor.id===authored.id));
 const boardEnemy=loaded.enemies.find(actor=>actor.wildSpawnKey===boardKey);
 assert.equal(boardEnemy?.x,site.x);
 assert.deepEqual(wildBiomeTargets(loaded,boardEnemy,loaded.players),loaded.players);

 // The saved board record can also wake through the real population path.
 loaded.enemies=loaded.enemies.filter(actor=>actor.id!==authored.id&&actor!==boardEnemy);
 wakeAt(loaded,loaded.players[0],7900,7190);
 const respawned=loaded.enemies.find(actor=>actor.wildSpawnKey===boardKey);
 assert.deepEqual([respawned?.homeX,respawned?.homeY],[site.x,site.y]);
 assert.ok(active(loaded).every(actor=>actor.wildSpawnKey===boardKey||
  !wildHomesteadBackyardAt(restored.design,actor.homeX,actor.homeY)));
});

test('an occupied train does not wake packs and protected actors are outside the monsters’ target list',()=>{
 const {g,p,t}=fixture();
 Object.assign(p,{x:4100,y:2600,trainRide:{car:2,seat:'test'}});
 for(let i=0;i<20;i++){t.time+=.35;tickWildBiomeSpawns(g);}
 assert.deepEqual(active(g),[]);
 delete p.trainRide;
 update(g);
 const e=active(g)[0];
 assert.ok(e);
 const candidate={...p,x:e.homeX,y:e.homeY,hp:10};
 assert.deepEqual(wildBiomeTargets(g,e,[candidate,{...candidate,trainRide:{car:2}},{...candidate,pirateRide:{}}]),[candidate]);
 assert.deepEqual(wildBiomeTargets(g,e,[{...candidate,x:e.homeX+540}]),[]);
});

test('native wolf packs use nearby homes and a five-wolf pack follows its fifth member as alpha',()=>{
 const {g,p,t}=fixture();wakeAt(g,p,6000,4800);
 const wolves=active(g).filter(e=>e.wildWolfPackSize);
 const packs=Object.values(Object.groupBy(wolves,e=>e.group)),large=packs.find(pack=>pack.length===5);
 assert.ok(large&&packs.some(pack=>pack.length===3));
 for(const pack of packs){
  assert.ok(pack.length>=2&&pack.length<=5);
  for(const e of pack)for(const mate of pack)assert.ok(Math.hypot(e.homeX-mate.homeX,e.homeY-mate.homeY)<=135);
  assert.equal(pack.filter(e=>e.wildAlphaWolf).length,pack.length===5?1:0);
 }
 const alpha=large.find(e=>e.wildAlphaWolf);
 assert.equal(alpha.name,'Alpha Wolf');assert.match(alpha.wildSpawnKey,/:4$/);
 const origin={x:p.x,y:p.y};
 p.x=large.reduce((sum,e)=>sum+e.x,0)/large.length;p.y=large.reduce((sum,e)=>sum+e.y,0)/large.length;
 assert.ok(!wildBiomeSafe(t,p.x,p.y));
 for(let i=0;i<8;i++){g.time+=.05;g.tickCombatActors(.05);}
 assert.ok(large.every(e=>e.alphaId===alpha.id&&e.packTargetId===p.id));
 assert.ok(large.filter(e=>e.state==='windup').length<=1);
 alpha.hp-=10;
 wakeAt(g,p,4100,2600);
 assert.equal(t.wildBiomeSpawns[alpha.wildSpawnKey].hp,alpha.hp);
 const loaded=restoreSession(serialize(g));loaded.trainTest.preparing=false;
 wakeAt(loaded,loaded.players[0],origin.x,origin.y);
 const returned=active(loaded).find(e=>e.wildSpawnKey===alpha.wildSpawnKey);
 assert.equal(returned?.wildAlphaWolf,true);
 assert.equal(returned.hp,alpha.hp);
 assert.deepEqual([returned.homeX,returned.homeY],[alpha.homeX,alpha.homeY]);
});

test('ambient slimes use native enemy rigs and habitat colors across the Wild Lands',()=>{
 const habitatRoutes=[['forest',6000,4800,'forest'],['jungle',4100,2600,'forest'],['ice',9050,5380,'ice'],
  ['graveyard',4550,6600,'graveyard'],['swamp',12800,2600,'graveyard'],['beach',11200,8890,'beach']];
 for(const [biome,x,y,palette] of habitatRoutes){
  const {g,p,t}=fixture();wakeAt(g,p,x,y);
  const slimes=active(g).filter(e=>e.kind==='slime'&&e.wildSpawnBiome===biome);
  assert.ok(slimes.length,biome+' spawns slimes');
  for(const slime of slimes){
   assert.equal(slime.slimeBiome,palette);assert.equal(slime.faction,'enemy');
   assert.ok(!wildBiomeSafe(t,slime.homeX,slime.homeY));
   assert.equal(wildLandsSurfaceAt(t.design,slime.homeX,slime.homeY),'grass');
  }
 }
});

test('Bayou ambient elementals are occasional and recorded individuals still wake at their old home',()=>{
 const place=(seed)=>{
  const state=fixture(),{p,t}=state;
  t.design.seed=seed;
  t.streamDisabled=true;
  Object.assign(p,{x:12800,y:2600,ui:null});
  return state;
 };
 const wake=({g,t})=>{
  for(let i=0;i<20;i++){t.time+=.36;tickWildBiomeSpawns(g);}
  return active(g).filter(enemy=>enemy.wildSpawnBiome==='swamp'&&enemy.kind==='water_elemental');
 };
 const rare=place(4);
 assert.equal(wake(rare).length,1);
 assert.ok(active(rare.g).some(enemy=>enemy.wildSpawnBiome==='swamp'&&enemy.kind==='zombie'));

 const saved=place(7);
 assert.deepEqual(wake(saved),[]);
 const key='surface:23:4:1',home={x:12053,y:2224};
 (saved.t.wildBiomeSpawns??={})[key]={home,hp:43};
 const restored=wake(saved).find(enemy=>enemy.wildSpawnKey===key);
 assert.equal(restored?.kind,'water_elemental');
 assert.equal(restored.hp,43);
 assert.deepEqual({x:restored.homeX,y:restored.homeY},home);
});

test('the Bayou has one wild Anaconda and preserves its twenty-minute replacement limit across a save',()=>{
 const {g,p,t}=fixture();
 const bayou={x:12800,y:2600},snakes=game=>active(game).filter(e=>e.kind==='anaconda');
 wakeAt(g,p,6000,4800);
 assert.equal(snakes(g).length,0);
 wakeAt(g,p,bayou.x,bayou.y);
 const [snake]=snakes(g);
 assert.equal(snakes(g).length,1);
 assert.equal(snake.wildSpawnBiome,'swamp');
 assert.equal(snake.anacondaBody.segments.length,40);
 snake.hp-=15;
 const spawnTime=t.wildBiomeSpawns[snake.wildSpawnKey].spawnedAt;
 wakeAt(g,p,6000,4800);
 wakeAt(g,p,bayou.x,bayou.y);
 const [returned]=snakes(g);
 assert.equal(snakes(g).length,1);
 assert.deepEqual([returned.homeX,returned.homeY,returned.hp],[snake.homeX,snake.homeY,snake.hp]);
 assert.equal(t.wildBiomeSpawns[returned.wildSpawnKey].spawnedAt,spawnTime);
 t.time+=1200;
 wakeAt(g,p,bayou.x,bayou.y);
 assert.equal(snakes(g).length,1);
 returned.hp=0;
 recordWildBiomeDefeat(g,returned);
 const defeatedAt=t.time;
 const loaded=restoreSession(serialize(g));
 loaded.trainTest.time=defeatedAt+1180;
 wakeAt(loaded,loaded.players[0],bayou.x,bayou.y);
 assert.equal(snakes(loaded).length,0);
 loaded.enemies=[];
 loaded.trainTest.time=defeatedAt+1200;
 wakeAt(loaded,loaded.players[0],bayou.x,bayou.y);
 assert.equal(snakes(loaded).length,1);
});

test('hibernation preserves a wounded pack member and checkpointed defeats do not immediately respawn',()=>{
 const {g,p,t}=fixture();
 travel(g,p,4100,2600);
 const enemy=active(g).find(e=>e.wildSpawnBiome==='jungle');
 const origin={x:p.x,y:p.y},key=enemy.wildSpawnKey,hp=enemy.hp-11;
 enemy.hp=hp;
 travel(g,p,9050,5380,18);
 assert.ok(!active(g).some(e=>e.wildSpawnKey===key));
 assert.equal(t.wildBiomeSpawns[key].hp,hp);
 const saved=restoreSession(serialize(g)),hero=saved.players[0],restored=saved.trainTest;
 restored.preparing=false;
 travel(saved,hero,origin.x,origin.y,62);
 const same=active(saved).find(e=>e.wildSpawnKey===key);
 assert.equal(same?.hp,hp);assert.equal(same?.homeX,enemy.homeX);assert.equal(same?.homeY,enemy.homeY);
 same.hp=0;saved.tickCombatActors(.05);
 assert.equal(restored.wildBiomeSpawns[key].defeatedAt,restored.time);
 travel(saved,hero,origin.x,origin.y,45);
 assert.ok(!active(saved).some(e=>e.wildSpawnKey===key));
 assert.ok(serialize(saved).wilds.progress.wildBiomeSpawns[key].defeatedAt>0);
});

test('Caverns and Shadow Realm have their own packs and preserve surface actors and drops across travel',()=>{
 const {g,p,t}=fixture();
 travel(g,p,6000,4800);
 const surface=active(g)[0],outdoors={id:g.nextId++,x:6000,y:4800,type:'fruit',qty:1};
 g.loot.push(outdoors);
 for(const room of ['caverns','shadow']){
  const gate=WILD_LANDS_GATES.find(point=>point.id===room);
  Object.assign(p,{x:gate.x,y:gate.y});
  assert.ok(wildLandsInteract(g,p));
  assert.equal(t.design.activeRoom,room);
  assert.ok(!g.loot.includes(outdoors));
  update(g,66);
  const monsters=active(g);
  assert.ok(monsters.length>0);
  assert.ok(monsters.every(e=>e.wildSpawnRoom===room&&e.wildSpawnBiome===room));
  assert.ok((expeditionActorsFor(g,null)??t.wildBiomeRoomActors.surface).enemies.includes(surface));
  const indoors={id:g.nextId++,x:8040,y:5380,type:'potion',qty:1};
  g.loot.push(indoors);
  Object.assign(p,WILD_LANDS_EXIT);assert.ok(wildLandsInteract(g,p));
  assert.ok(g.loot.includes(outdoors)&&!g.loot.includes(indoors));
  assert.ok((expeditionActorsFor(g,room)??t.wildBiomeRoomActors[room]).loot.includes(indoors));
  assert.ok(g.enemies.includes(surface));
 }
});

test('wild residents notice each explorer locally and forget them after a broken chase',()=>{
 const {g,p}=fixture();wakeAt(g,p,6000,4800);
 const resident=active(g).find(e=>!e.merlockCamp);assert.ok(resident);
 const visitor=(id,dx)=>({...p,id,x:resident.homeX+dx,y:resident.homeY});
 const eligible=(...targets)=>wildBiomeTargets(g,resident,targets).map(p=>p.id);
 assert.deepEqual(eligible(visitor(1,200)),[]);
 assert.deepEqual(eligible(visitor(1,110),visitor(2,160)),[1]);
 assert.deepEqual(eligible(visitor(1,175),visitor(2,160)),[1]);
 assert.deepEqual(eligible(visitor(1,235)),[]);
 assert.deepEqual(eligible(visitor(1,175)),[]);
 resident.wildRetaliation={owner:2,until:g.time+8};
 assert.deepEqual(eligible(visitor(2,245)),[2]);
});

test('Silkfall guards occupy grass off the road, respect defeats and can notice explorers',async()=>{
 const {DEN_GATE}=await import('../src/spider-den.mjs');
 const {wildLandsPathAt}=await import('../src/wild-lands-geography.mjs');
 const {g,p,t}=fixture();
 const guards=()=>active(g).filter(e=>e.group==='silkfall-sentries');
 const {x,y}=DEN_GATE.approach;
 wakeAt(g,p,x,y);
 assert.equal(guards().length,3);
 for(const e of guards()){
  assert.equal(e.kind,'spider');
  assert.ok(!wildLandsPathAt(e.x,e.y));
  assert.ok(wildBiomeSafe(t,e.x,e.y));
  assert.ok(!wildBiomeSafe(t,e.x,e.y,e.wildSpawnKey));
  Object.assign(p,{x:e.x,y:e.y+30});
  assert.ok(wildBiomeTargets(g,e,[p]).includes(p));
 }
 const victim=guards()[0];
 victim.hp=0;recordWildBiomeDefeat(g,victim);
 wakeAt(g,p,x,y);
 assert.equal(guards().length,2);
});


test('rare neutral skunks use deterministic forest plans, real population limits and hibernation',()=>{
 const {g,p,t}=fixture(),d=t.design,forest=[];
 for(let y=1;y<Math.floor(d.height/512);y++)for(let x=1;x<Math.floor(d.width/512);x++){
  if(wildLandsGround(d,(x+.5)*512,(y+.5)*512)==='forest')forest.push([x,y]);
  else assert.equal(rareForestSkunkCell(d,x,y),false);
 }
 const selected=forest.filter(([x,y])=>rareForestSkunkCell(d,x,y));
 assert.ok(selected.length>0&&selected.length<forest.length*.23,'rare minority of woodland cells');
 assert.deepEqual(selected,forest.filter(([x,y])=>rareForestSkunkCell({...d},x,y)));
 assert.equal(rareForestSkunkCell({...d,activeRoom:'caverns'},...selected[0]),false);
 let skunk;
 for(const [x,y]of selected){
  wakeAt(g,p,(x+.5)*512,(y+.5)*512-670);
  const live=active(g).filter(e=>e.kind==='skunk');
  assert.ok(live.length<=MAX_WILD_SKUNKS);
  skunk=live[0];if(skunk)break;
 }
 assert.ok(skunk,'at least one natural skunk wakes from a selected woodland cell');
 assert.equal(skunk.faction,'neutral');assert.equal(skunk.damage,0);
 assert.equal(skunk.group,skunk.wildSpawnKey,'solitary wildlife is not added to the wolf/spider combat pack');
 assert.equal(wildLandsGround(d,skunk.homeX,skunk.homeY),'forest');
 assert.ok(!wildBiomeSafe(t,skunk.homeX,skunk.homeY));
 const key=skunk.wildSpawnKey,home={x:skunk.homeX,y:skunk.homeY};
 wakeAt(g,p,home.x>8000?1000:13500,home.y>4500?1500:8000);
 assert.ok(!active(g).some(e=>e.wildSpawnKey===key),'hibernated out of range');
 assert.deepEqual(t.wildBiomeSpawns[key]?.home,home);
 wakeAt(g,p,home.x,home.y-650);
 const revived=active(g).find(e=>e.wildSpawnKey===key);
 assert.ok(revived);assert.deepEqual({x:revived.homeX,y:revived.homeY},home);
});

test('a streamed neutral skunk flees a predator through Game combat update before the ordinary home leash',()=>{
 const {g,p}=fixture();
 p.x=5000;p.y=5000;
 const skunk={id:g.nextId++,kind:'skunk',x:5600,y:5000,homeX:5600,homeY:5000,wildSpawnKey:'surface:test:skunk',wildSpawnRoom:'surface',hp:40,maxHp:40,speed:54,faction:'neutral',damage:0,flash:0,faceX:0,faceY:1};
 const wolf={id:g.nextId++,kind:'wolf',x:5680,y:5000,homeX:5680,homeY:5000,hp:40,maxHp:40,speed:54,faction:'enemy',damage:0,flash:0,faceX:0,faceY:1,practiceTarget:true};
 g.enemies=[skunk,wolf];
 g.moveActor=(actor,dx,dy)=>{actor.x+=dx;actor.y+=dy;return Math.hypot(dx,dy);};
 g.tickCombatActors(.1);
 assert.ok(skunk.x<5600,'flees wolf even though there are no close player targets');
 assert.equal(skunk.animationAction,'scurry');assert.equal(skunk.faction,'neutral');
 assert.equal(skunk.attack,0);assert.equal(skunk.skunkCloud,undefined);
});
