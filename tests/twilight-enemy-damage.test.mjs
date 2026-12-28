import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {enableExpeditionLayers} from '../src/expedition-player-layers.mjs';
import {hostileDamageScene,twilightEnemyDamageFactor} from '../src/twilight-enemy-damage.mjs';
import {tickPlayerPoison,tickElementalFireballs} from '../src/hazards.mjs';
import {ignite,tickActorBurns,extinguishBurn} from '../src/burn-status.mjs';
function fixture(){
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Scout');
 g.phase='play';g.persist=g.onSound=()=>{};assert.ok(enterWildLands(g,{persistent:true}).ok);
 g.openingBoard=false;g.trainTest.preparing=false;g.trainTest.streamDisabled=true;
 g.sky.elapsed=120;g.projectileBlocked=()=>false;g.shieldBlocks=()=>false;g.blocked=()=>false;
 Object.assign(p,{x:6000,y:4800,room:null,ui:null,maxHp:1000,hp:1000,invuln:0});
 const e={id:g.nextId++,kind:'wolf',faction:'enemy',hp:50,maxHp:50,damage:20,x:p.x+15,y:p.y,state:'hunt'};
 g.enemies=[e];enableExpeditionLayers(g);p.wildLandsRoom=null;
 return {g,p,e,t:g.trainTest};
}
function realm(g,p,twilight){g.trainTest.activeTwilightReality=twilight;p.twilightReality=twilight;p.hp=1000;p.invuln=0;extinguishBurn(p);p.poison=0;}
const lost=p=>1000-p.hp;
function pair(g,p,hit){realm(g,p,false);hit();const ordinary=lost(p);realm(g,p,true);hit();return [ordinary,lost(p)];}
function twice(a){assert.ok(a[0]>0);assert.ok(Math.abs(a[1]-2*a[0])<1e-6,JSON.stringify(a));}
test('actual Game.hurt applies exactly two times resolved hostile damage, including armor and Dreamember',()=>{
 const {g,p,e}=fixture();
 twice(pair(g,p,()=>g.hurt(p,20,e,{shieldChecked:true})));
 p.equipment.chest='hogwarts_student_robes';p.equipment.offhand='dreamember_lantern';p.field={...p.field,boon:'guardian'};
 const ordinary=pair(g,p,()=>g.hurt(p,20,e,{shieldChecked:true}));twice(ordinary);
 g.sky.elapsed=320;twice(pair(g,p,()=>g.hurt(p,20,e,{shieldChecked:true})));
 assert.equal(e.damage,20);
});
test('environmental and neutral, player and allied sources receive no new multiplier',()=>{
 const {g,p,e}=fixture();
 for(const source of [undefined,{kind:'train',hostile:true},{...e,faction:'ally'},{...e,faction:'neutral'},p]){
  const result=pair(g,p,()=>g.hurt(p,20,source,{shieldChecked:true}));
  assert.equal(result[0],result[1],String(source?.kind));
 }
});
test('hostile fire bolt impact and poison/burn retain provenance and nonenemy status remains ordinary',()=>{
 const {g,p,e}=fixture();
 const bolt=()=>{g.fireballs=[{x:p.x,y:p.y,vx:0,vy:0,life:2,trail:1,damage:20,burnDamage:3,enemyDamageScene:hostileDamageScene(g,e)}];tickElementalFireballs(g,.02)};
 twice(pair(g,p,bolt));
 twice(pair(g,p,()=>{p.poison=3;p.poisonTick=.1;p.poisonDamage=7;p.poisonEnemyDamageScene=hostileDamageScene(g,e);tickPlayerPoison(g,.1);}));
 twice(pair(g,p,()=>{ignite(p,2,6,hostileDamageScene(g,e));tickActorBurns(g,.5);}));
 const amb=pair(g,p,()=>{ignite(p,2,6);tickActorBurns(g,.5);});assert.equal(amb[0],amb[1]);
});
test('layer-scoped source ownership, elapsed caster death and independent multiplayer realm',()=>{
 const {g,p,e}=fixture();
 realm(g,p,true);const q=g.addPlayer('keyboard2','Other');q.twilightReality=false;q.wildLandsRoom=null;
 assert.equal(twilightEnemyDamageFactor(g,p,e),2);assert.equal(twilightEnemyDamageFactor(g,q,e),1);
 const tag=hostileDamageScene(g,e);g.enemies=[];
 const bolt={enemyDamageScene:tag};assert.equal(twilightEnemyDamageFactor(g,p,bolt),2);
 assert.equal(twilightEnemyDamageFactor(g,p,{enemyDamageScene:'surface'}),1);
 assert.equal(twilightEnemyDamageFactor(g,p,{enemyDamageScene:'twilight:other'}),1);
 assert.equal(twilightEnemyDamageFactor(g,p,{hostile:true}),1);
 assert.equal(twilightEnemyDamageFactor(g,p,{owner:p.id,hostile:true,enemyDamageScene:tag}),1);
});
