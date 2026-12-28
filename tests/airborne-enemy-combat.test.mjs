import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {wildBiomeSafe,wildBiomeTargets} from '../src/wild-biome-spawns.mjs';
import {focusExpeditionLayer,enableExpeditionLayers} from '../src/expedition-player-layers.mjs';
import {stopRailwayStream} from '../src/railway-stream.mjs';
import {sustainedFlight,enemyAirContactCanReach,hostileArrowCanHitFlight,enemyArrowFlightVz} from '../src/enemy-flight-combat.mjs';
import {clearShot} from '../src/navigation.mjs';
import {wildLandsSurfaceAt} from '../src/wild-lands-world.mjs';

function fixture(twilight=false){
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Flyer QA');
 g.persist=g.onSound=()=>{};enterWildLands(g,{persistent:true});g.phase='play';
 const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);enableExpeditionLayers(g);
 p.twilightReality=twilight;focusExpeditionLayer(g);g.sky.elapsed=130;g.time=25;
 const site=[];
 for(let y=4660;y<5050&&!site.length;y+=45)for(let x=5850;x<6300&&!site.length;x+=45){
  const point={x,y},left={x:x-45,y},far={x:x-110,y};
  if(!wildBiomeSafe(t,x,y,'surface:flight-qa')&&[point,left,far].every(q=>!['water','shallow','deep'].includes(wildLandsSurfaceAt(t.design,q.x,q.y))&&!g.projectileBlocked(q.x,q.y,2))&&clearShot(g,far,point))site.push(x,y);
 }
 assert.ok(site.length,'open natural wild terrain fixture');
 const [x,y]=site;Object.assign(p,{x,y,hp:100,maxHp:100,room:null,ui:null,invuln:0,invincible:false,equipment:{},jumpHeight:0,groundHeight:0});
 return {g,p,x,y};
}
function spawn(g,x,y,kind,role){
 const e={id:g.nextId++,kind,x,y,homeX:x,homeY:y,wildSpawnKey:'surface:flight-qa:'+kind,group:77,shoreRole:role,hp:100,maxHp:100,speed:65,damage:16,state:'hunt',faceX:1,faceY:0,cooldown:0};
 g.configureCreature(e,false);Object.assign(e,{cooldown:0,state:'hunt',wildSpawnKey:'surface:flight-qa:'+kind,homeX:x,homeY:y,shoreRole:role});g.enemies=[e];return e;
}
function flight(p,mode,height){delete p.broomMount;p.wingHover=false;p.jumpHeight=height;p.groundHeight=0;if(mode==='broom')p.broomMount={item:{type:'flying_broom'},time:0};if(mode==='wing')p.wingHover=true;}
const step=(g,p)=>{g.time+=.025;p.invuln=0;g.tickCombatActors(.025);};
test('wild surface enemies notice hovering explorers, not hidden, transported or dead players, in both realms',()=>{
 for(const twilight of [false,true]){
  const {g,p,x,y}=fixture(twilight),e=spawn(g,x-45,y,'shore_goblin','spear');
  for(const [mode,h] of [['ground',0],['broom',38],['wing',42],['broom',140]]){
   flight(p,mode,h);assert.deepEqual(wildBiomeTargets(g,e,[p]),[p],mode);
  }
  assert.deepEqual(wildBiomeTargets(g,e,[{...p,trainRide:{}},{...p,pirateRide:{}},{...p,spectator:true},{...p,vehicleId:2},{...p,hp:0}]),[]);
 }
});
test('actual combat tick makes a Murloc spear attack low broom/wings and ground, misses high flight and barriers',()=>{
 const {g,p,x,y}=fixture();
 for(const [mode,h,hit,wall] of [['ground',0,true,false],['broom',38,true,false],['wing',42,true,false],['broom',145,false,false],['wing',42,false,true]]){
  const e=spawn(g,x-45,y,'shore_goblin','spear');flight(p,mode,h);p.hp=100;p.invuln=0;
  const original=g.projectileBlocked;
  let attacked=false;
  for(let i=0;i<85;i++){step(g,p);if(e.shoreAction==='spear'&&!attacked){attacked=true;if(wall)g.projectileBlocked=()=>true;}if(p.hp<100)break;}
  g.projectileBlocked=original;
  assert.ok(attacked,'real spear windup '+mode+'/'+h);assert.equal(p.hp<100,hit,mode+'/'+h+'/'+wall);
 }
});
test('air contact limits leave ordinary jumps unchanged and prevent high-flight melee hits from actual Game.hurt',()=>{
 const {g,p,x,y}=fixture(),spear=spawn(g,x-45,y,'bullywug','spear');
 flight(p,'broom',38);assert.ok(enemyAirContactCanReach(spear,p));flight(p,'wing',42);assert.ok(enemyAirContactCanReach(spear,p));
 flight(p,'wing',150);assert.ok(!enemyAirContactCanReach(spear,p));g.hurt(p,20,spear);assert.equal(p.hp,100);
 const skeleton=spawn(g,x-45,y,'skeleton');flight(p,'wing',42);g.hurt(p,20,skeleton);assert.ok(p.hp<100);
 flight(p,'ground',24);assert.ok(!sustainedFlight(p));assert.ok(enemyAirContactCanReach(skeleton,p));
});
test('actual archer windup emits a higher arc and its real projectile can hit airborne player, not a ground-height shot',()=>{
 const {g,p,x,y}=fixture(),e=spawn(g,x-110,y,'archer');flight(p,'broom',38);e.arrowsLeft=12;
 let shot;for(let i=0;i<90&&!shot;i++){step(g,p);shot=g.arrows.find(a=>a.hostile);}
 assert.ok(shot,'real archer launched');assert.ok(shot.vz>45,'higher nonhoming shot');
 assert.ok(!hostileArrowCanHitFlight({z:12},p));assert.ok(hostileArrowCanHitFlight({z:48},p));
 assert.equal(enemyArrowFlightVz({...p,broomMount:null,jumpHeight:0},110),45);
 g.enemies=[];g.tickProjectiles(.02);for(let i=0;i<60&&p.hp===100;i++){g.time+=.02;p.invuln=0;g.tickProjectiles(.02);}
 assert.ok(p.hp<100,'actual game projectile resolved at the airborne player '+JSON.stringify({x:p.x,y:p.y,z:p.jumpHeight,shot,remaining:g.arrows.length}));
});
