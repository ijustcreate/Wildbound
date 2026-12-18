import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {ITEMS,itemStats,itemKind} from '../src/items.mjs';
import {mitigatedHit} from '../src/combat-fairness.mjs';
const front={x:420,y:400},rear={x:380,y:400};
function scene(){
 const g=new Game(()=>.35),p=g.addPlayer('keyboard');
 g.start();Object.assign(g,{openingBoard:false,enemies:[],scenery:[],effects:[]});
 Object.assign(p,{x:400,y:400,faceX:1,faceY:0,hp:100,invuln:0,equipment:{hand1:'sword',hand2:'shield'}});
 const sounds=[];g.onSound=k=>sounds.push(k);
 return {g,p,sounds};
}
test('Every shield advertises and uses its own passive, directional guard and reduction stats',()=>{
 const {g,p}=scene();
 for(const [id,item] of Object.entries(ITEMS)){
  if(itemKind(id)!=='shield')continue;
  p.invuln=0;p.equipment.hand2=id;
  assert.ok(item.guardChance>=.5&&item.guardChance<=.6&&item.blockChance>0&&item.blockChance<item.guardChance);
  assert.ok(item.shieldReduction>0);
  for(const value of [item.blockChance,item.guardChance,item.shieldReduction])assert.ok(itemStats(id).includes(Math.round(value*100)+'%'));
  for(const [flag,source,prob] of [['blocking',front,item.guardChance],['holdingPosition',front,item.guardChance],['bowAiming',front,item.guardChance],['blocking',rear,item.blockChance],['idle',front,item.blockChance]]){
   p[flag]=true;
   g.random=()=>prob-.0001;assert.equal(g.shieldBlocks(p,source),true,id);
   g.random=()=>prob;assert.equal(g.shieldBlocks(p,source),false,id);
   p[flag]=false;
  }
  p.guardWardTime=0;p.hp=100;p.invuln=0;g.random=()=>.99;
  g.hurt(p,30,front);
  assert.ok(Math.abs(100-p.hp-mitigatedHit(30,item.armor,g.difficulty)*(1-item.shieldReduction))<1e-7,id);
 }
});
test('Blocked attack emits one shield sound and popup. Immunity, zero damage and empty hands do not roll',()=>{
 const {g,p,sounds}=scene();
 let rolls=0;g.random=()=>{rolls++;return .01};
 p.invuln=.2;g.hurt(p,20,front);p.invuln=0;g.hurt(p,0,front);
 p.equipment.hand2=null;p.blocking=true;assert.equal(g.shieldBlocks(p,front),false);
 assert.equal(rolls,0);
 p.equipment.hand2='shield';g.hurt(p,20,front);
 assert.equal(p.hp,100);assert.deepEqual(sounds,['shield']);
 assert.equal(g.effects.filter(e=>e.text==='Blocked').length,1);
 assert.equal(p.shieldContactAt,g.time);
});
test('A failed projectile precheck cannot roll a second time',()=>{
 const {g,p}=scene();
 let n=0;g.random=()=>n++===0?.9:0;
 assert.equal(g.shieldBlocks(p,front),false);
 g.hurt(p,20,front,{shieldChecked:true});
 assert.ok(p.hp<100);
});
test('Stay and Block raise the guard and hostile arrows resolve once through normal combat',()=>{
 for(const [input,roll,success] of [[{holdPosition:true},.4,true],[{block:true},.4,true],[{},.4,false],[{},.01,true],[{block:true},.9,false]]){
  const {g,p,sounds}=scene();
  g.terrain.fill('grass');g.persist=()=>{};
  g.update(.02,{keyboard:input});
  p.invuln=0;p.faceX=1;p.faceY=0;g.random=()=>roll;
  let checks=0;
  const resolve=g.shieldBlocks.bind(g);
  g.shieldBlocks=(...args)=>{checks++;return resolve(...args)};
  g.arrows.push({id:4,x:p.x+1,y:p.y,z:18,vx:-130,vy:0,vz:0,gravity:0,damage:20,hostile:true,rangeLeft:460});
  g.tickAdventure(.01,{keyboard:input});
  assert.equal(checks,1);
  assert.equal(p.hp===100,success);
  assert.equal(sounds.filter(s=>s==='shield').length,Number(success));
  assert.equal(g.effects.filter(e=>e.text==='Blocked').length,Number(success));
  assert.equal(p.inventory.some(i=>i?.type==='arrow'),success);
 }
});

test('Swapped shield and sword retain frontal blocks, feedback and reduction',()=>{
 const {g,p,sounds}=scene();
 p.equipment={hand1:'shield',hand2:'sword'};
 p.blocking=true;g.random=()=>ITEMS.shield.guardChance-.001;
 assert.equal(g.shieldBlocks(p,rear),false);
 g.hurt(p,30,front);
 assert.equal(p.hp,100);assert.deepEqual(sounds,['shield']);
 assert.equal(g.effects.filter(e=>e.text==='Blocked').length,1);
 p.invuln=0;p.guardWardTime=0;g.random=()=>.999;
 g.hurt(p,30,front);
 assert.ok(Math.abs(100-p.hp-mitigatedHit(30,ITEMS.shield.armor,g.difficulty)*(1-ITEMS.shield.shieldReduction))<1e-7);
});
