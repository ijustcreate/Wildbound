import test from 'node:test';
import assert from 'node:assert/strict';
import {requestCampSleep,tickCampSleep} from '../src/camp-sleep.mjs';
import {tentBlocked,campsiteProps} from '../src/wild-campsite.mjs';
import {wildClockReading} from '../src/wild-clock.mjs';
import {createForestScenery} from '../src/forest-landscape.mjs';
import {PORTAL_ISLAND} from '../src/wild-lands-geography.mjs';
import {nativeWaterRuns} from '../src/wild-lands-art.mjs';
import {wildLandsSurfaceAt,wildLandsGround} from '../src/wild-lands-world.mjs';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {tickTracks} from '../src/environment.mjs';
import {damageEnemy} from '../src/enemy-damage.mjs';
import {wildBiomeTargets,tickWildBiomeLeash} from '../src/wild-biome-spawns.mjs';
import {MERLOCK_CAMPS} from '../src/wild-merlock-camps.mjs';
import {pelicanRavenPose} from '../src/pelican-raven.mjs';
import {feedAlleyCat,gardenCatsFor,tickGardenCats} from '../src/diagon-garden-cats.mjs';
import {wallCatFor} from '../src/diagon-wall-cat.mjs';

test('Garden and wall cats accept one meat, approach and release beyond the feeding area',()=>{
 for(const catFor of [g=>gardenCatsFor(g)[0],wallCatFor]){
  const p={id:1,hp:10,inventory:[{type:'meat',qty:1}]};
  const g={time:2,trainTest:{design:{activeRoom:'diagon'}},players:[p]};
  const cat=catFor(g);Object.assign(p,{x:cat.x+25,y:cat.y+25});
  assert.ok(feedAlleyCat(g,p));assert.ok(!p.inventory.some(i=>i?.type==='meat'));
  const start=catFor(g).x;
  for(let i=0;i<16;i++){g.time+=.05;tickGardenCats(g,.05,()=>false);}
  assert.ok(catFor(g).x>start);assert.ok(catFor(g).treatHearts>0);
  p.x+=400;tickGardenCats(g,.05,()=>false);assert.ok(!catFor(g).treatFollow);
 }
});

test('All tent footprints are solid and generated tree roots clear the tents',()=>{
 const floor=Array(2500).fill('grass'),plan={landmarks:[],cover:[],routeField:new Float32Array(10000).fill(200)};
 const [site]=campsiteProps(74,floor,plan);
 for(const [x,y] of [[-54,-44],[0,-76],[53,-52]])assert.ok(tentBlocked(site,site.x+x,site.y+y,6));
 assert.ok(!tentBlocked(site,site.x,site.y,6));
 for(const tree of createForestScenery(74,floor,plan).filter(p=>p.kind==='tree'||p.kind==='palm'))
  assert.ok(!tentBlocked(site,tree.x,tree.rootY,tree.size*.22));
});

test('One rejection cancels camp sleep, every yes advances the sky exactly once without moving players',()=>{
 const g={time:80,phase:'play',sky:{elapsed:330},scenery:[{kind:'wild_campsite',x:100,y:100}],players:[
  {id:1,name:'A',device:'keyboard',hp:10,x:93,y:38},{id:2,name:'B',device:'pad:1',hp:10,x:400,y:400}]};
 const original=g.players.map(p=>[p.x,p.y]);
 const tick=inputs=>tickCampSleep(g,.05,inputs);
 assert.ok(requestCampSleep(g,g.players[0]));tick({keyboard:{interact:true}});tick({});
 tick({keyboard:{interact:true}});assert.equal(g.sky.elapsed,330);
 tick({'pad:1':{attack:true}});tick({});assert.ok(!g.campSleep);assert.equal(g.sky.elapsed,330);
 assert.ok(requestCampSleep(g,g.players[0]));tick({});tick({keyboard:{interact:true},'pad:1':{interact:true}});
 for(let i=0;i<30;i++)tick({});
 assert.equal(g.sky.days,1);assert.equal(wildClockReading(g).time,'06:00');assert.ok(!g.campSleep);
 assert.deepEqual(g.players.map(p=>[p.x,p.y]),original);
});

test('Island surf includes the shoreline on the sea side of tile seams',()=>{
 const d={wildLands:true},tiles=new Set();
 for(let i=0;i<PORTAL_ISLAND.length;i++){
  const [ax,ay]=PORTAL_ISLAND[i],[bx,by]=PORTAL_ISLAND[(i+1)%PORTAL_ISLAND.length];
  for(let u=0;u<1;u+=.12)tiles.add([Math.floor((ax+(bx-ax)*u)*500)*32,Math.floor((ay+(by-ay)*u)*300)*32].join(','));
 }
 let wetEdges=0;
 for(const tile of tiles){
  const [x,y]=tile.split(',').map(Number),mask=nativeWaterRuns(d,x,y);
  const shore=new Set(mask.shore.map(([x,y])=>x+','+y));
  for(let j=1;j<32;j+=2)for(let i=1;i<32;i+=2){
   const px=x+i,py=y+j;
   if(wildLandsSurfaceAt(d,px,py)==='grass')continue;
   if([[2,0],[-2,0],[0,2],[0,-2]].some(([dx,dy])=>wildLandsSurfaceAt(d,px+dx,py+dy)==='grass')){
    wetEdges++;assert.ok(shore.has(px+','+py),'Missing crest at '+px+','+py);
   }
  }
 }
 assert.ok(wetEdges>100);
});

test('Grounded actors stamp beach sand and a returning guard retaliates against its attacker',()=>{
 const g=new Game(()=>.5,{deferWorld:true});g.addPlayer('keyboard','Explorer');g.phase='play';g.persist=()=>{};
 assert.ok(enterWildLands(g).ok);const d=g.trainTest.design,p=g.players[0];
 const camp=MERLOCK_CAMPS.find(c=>c.key.endsWith('emberbank'));
 let spot;
 for(let y=camp.y-80;y<=camp.y+80&&!spot;y+=8)for(let x=camp.x-80;x<=camp.x+80&&!spot;x+=8){
  if([0,24,38].every(dx=>wildLandsGround(d,x+dx,y)==='beach'&&wildLandsSurfaceAt(d,x+dx,y)==='grass'))spot={x,y};
 }
 assert.ok(spot);Object.assign(p,spot);
 const e={...spot,id:711,kind:'shore_goblin',hp:50,maxHp:50,speed:40,faceX:1,faceY:0,step:0,homeX:camp.x,homeY:camp.y,wildSpawnKey:'guard',merlockCamp:camp.key};
 g.enemies=[e];tickTracks(g);p.x+=21;e.x+=19;tickTracks(g);
 assert.ok(g.trainTest.footprints.some(f=>f.sand&&f.animal));assert.ok(g.trainTest.footprints.some(f=>f.sand&&!f.animal));
 e.returningToWildSpawn=true;damageEnemy(e,2,'physical',{g,p});assert.equal(e.wildRetaliation.owner,p.id);
 assert.deepEqual(wildBiomeTargets(g,e,[p]),[p]);assert.equal(tickWildBiomeLeash(g,e,.03,[p]),false);
});

test('Flying pelicans fold both feet up and behind the hips through a full wingbeat',()=>{
 for(let frame=0;frame<12;frame++)for(const side of ['L','R']){
  const airborne=pelicanRavenPose('fly',frame/12),rest=pelicanRavenPose('idle',frame/12);
  assert.ok(airborne['foot'+side][1]<airborne['hip'+side][1]);
  assert.ok(airborne['foot'+side][2]>=7);assert.equal(rest['foot'+side][2],0);
 }
});
