import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {nativeWildProps,nativeWildBlocked} from '../src/wild-native-biomes.mjs';
import {trainInteraction,trainPrompt} from '../src/train-test.mjs';
import {syncStationAssets} from '../src/railway-station.mjs';
import {nearbyStationSeat,activeHouseSeat,tickHouseSeat} from '../src/house-chair-seating.mjs';
import {tickWildBiomeSpawns,syncWildWebs} from '../src/wild-biome-spawns.mjs';
import {tickSpider} from '../src/expansion.mjs';
import {drawCemeteryShadow} from '../src/cemetery-shadow.mjs';

function fixture(){
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard'),q=g.addPlayer('pad:0');
 g.persist=()=>{};
 assert.ok(enterWildLands(g,{persistent:true}).ok);
 const t=g.trainTest;t.preparing=false;t.streamDisabled=true;
 syncStationAssets(g);
 return {g,p,q,t};
}

test('every waiting room seat and transfer bench has a reachable sit and stand action',()=>{
 const {g,p,q,t}=fixture();
 assert.ok(t.stationSeats.length);
 const missed=[];
 for(const chair of t.stationSeats){
  const {x,y,w,h}=chair;
  const spots=[];
  for(let i=0;i<=w;i+=6)spots.push([x+i,y+h+12],[x+i,y-12]);
  for(let j=0;j<=h;j+=6)spots.push([x-12,y+j],[x+w+12,y+j]);
  const spot=spots.find(([x,y])=>{
   Object.assign(p,{x,y,consumeInput:false});
   return !g.blocked(x,y,8)&&nearbyStationSeat(g,p)===chair&&/SIT ON/.test(trainPrompt(g,p));
  });
  if(!spot){missed.push([chair.id,chair.kind,x,y]);continue;}
  assert.ok(trainInteraction(g,p));
  assert.equal(activeHouseSeat(g,p),chair);
  Object.assign(q,{x:p.x,y:p.y});
  assert.match(trainPrompt(g,q),/OCCUPIED/);
  assert.ok(tickHouseSeat(g,p,{},true,false));
  assert.equal(activeHouseSeat(g,p),null);
 }
 assert.deepEqual(missed,[]);
});

test('Wilds pumpkins gather and flight clears the cemetery barriers only above the rails',()=>{
 const {g,p,q,t}=fixture();
 const props=nativeWildProps(t,{left:1600,top:6400,right:3200,bottom:8000});
 g.scenery=props;
 const crops=props.filter(o=>o.kind==='pumpkin_crop');
 assert.ok(crops.length>=2);
 for(const [i,a] of [p,q].entries()){
  const crop=crops[i];Object.assign(a,{x:crop.x,y:crop.rootY-14});
  assert.ok(trainInteraction(g,a));
  assert.ok(a.inventory.some(item=>item?.type==='pumpkin'));
  assert.ok(t.pickedPumpkins[crop.id]);
 }
 const fence=props.find(o=>o.kind==='cemetery_fence');
 const gate=props.find(o=>o.kind==='cemetery_gate');
 assert.ok(fence&&gate);
 assert.ok(nativeWildBlocked(t,fence.x,fence.rootY,3,p));
 for(const mode of ['wingHover','broomMount']){
  assert.ok(nativeWildBlocked(t,fence.x,fence.rootY,3,{[mode]:true,jumpHeight:31}));
  assert.equal(nativeWildBlocked(t,fence.x,fence.rootY,3,{[mode]:true,jumpHeight:38}),false);
  assert.equal(nativeWildBlocked(t,gate.x,gate.rootY,3,{[mode]:true,jumpHeight:38}),false);
 }
});

test('black spider broods share a web and eggs pause between player visits',()=>{
 const {g,t,p,q}=fixture();
 for(const [x,y] of [[6000,4800],[4100,2600],[8800,8100],[5500,4200],[3600,2000]]){
  Object.assign(p,{x,y});Object.assign(q,{x,y});
  for(let i=0;i<22;i++){t.time+=.36;tickWildBiomeSpawns(g);}
  if(g.enemies.some(e=>e.kind==='spider_egg'))break;
 }
 syncWildWebs(g);
 const egg=g.enemies.find(e=>e.kind==='spider_egg');
 assert.ok(egg);
 const brood=g.enemies.filter(e=>e.group===egg.group);
 assert.equal(brood.filter(e=>e.kind==='spider').length,1);
 assert.equal(brood.filter(e=>e.kind==='baby_spider').length,3);
 assert.ok([5,6].includes(brood.length));
 assert.ok(g.webs.some(w=>w.group===egg.group&&brood.every(e=>Math.hypot(e.x-w.x,e.y-w.y)<w.radius)));
 tickSpider(g,egg,21);assert.equal(egg.hatchIn,20);
 Object.assign(q,{x:egg.x,y:egg.y});tickSpider(g,egg,5);assert.equal(egg.hatchIn,15);
 q.x+=600;tickSpider(g,egg,20);assert.equal(egg.hatchIn,15);
 q.x-=600;tickSpider(g,egg,16);assert.equal(egg.kind,'baby_spider');
 for(const member of brood)member.hp=0;
 syncWildWebs(g);assert.ok(!g.webs.some(w=>w.group===egg.group));
});

test('cemetery shadows retain open forks, change direction and disappear when cut',()=>{
 const p={kind:'grave_forest_tree',graveyard:true,variant:1,x:0,y:0,size:120};
 const cast=dx=>{const rows=[];drawCemeteryShadow({rect:(...r)=>rows.push(r)},p,dx,.8,2);return rows;};
 assert.ok(cast(1).some(([x])=>x>80));
 assert.ok(cast(-1).some(([x])=>x< -80));
 const fork=cast(0).filter(([,y])=>y>=64&&y<=80);
 assert.ok(fork.some(([x])=>x>16)&&fork.some(([x])=>x< -16));
 p.fallen=true;assert.deepEqual(cast(1),[]);
});

test('cross and slab headstones project distinct crowns and a destroyed stone casts neither',()=>{
 const p={kind:'gravestone',graveyard:true,x:0,y:0,variant:1};
 const cast=()=>{const rows=[];drawCemeteryShadow({rect:(...r)=>rows.push(r)},p,0,1,2);return rows;};
 const width=y=>Math.max(...cast().filter(row=>row[1]===y).map(row=>row[2]));
 assert.ok(width(26)>width(16));
 p.variant=0;assert.ok(width(16)>=30);
 p.depleted=true;assert.deepEqual(cast(),[]);
});
