import test from 'node:test';
import assert from 'node:assert/strict';
import {Game,EVENTS} from '../src/core.mjs';
import {FLAME_SKULL_EVENT,awakenSkull,skullPhase,tickFlameSkull} from '../src/flame-skull.mjs';
import {inscription} from '../src/cemetery-vaults.mjs';
import {LICH_TREASURE,atLichTreasure,interactLichTreasure,phylacteryBonus} from '../src/lich-treasure.mjs';
import {startDig,tickDig} from '../src/digging.mjs';
import {ITEMS,equip,unequip,fitsSlot} from '../src/items.mjs';
import {drawFlameSkull,skullFacing} from '../src/flame-skull-art.mjs';
import {paintHandGearIcon} from '../src/hand-gear-icon-art.mjs';
import {synthesizeSkullLaugh} from '../src/flame-skull-sound.mjs';

function field(){
 const g=new Game(()=>.5),p=g.addPlayer('keyboard','Tester');
 g.phase='play';g.openingBoard=false;g.house=null;g.scenery=[];g.enemies=[];g.terrain.fill('grass');
 Object.assign(p,{x:300,y:300,hp:100,faceX:1,faceY:0});return {g,p};
}
test('flame skull only spawns at night and takes its name from a tombstone',()=>{
 const {g}=field(),index=EVENTS.findIndex(e=>e.kind===FLAME_SKULL_EVENT.kind);
 g.sky.elapsed=100;assert.equal(g.spawnEvent(index,{force:true}),false);
 g.scenery=[{kind:'gravestone',id:'test-stone',x:800,y:800}];
 g.sky.elapsed=320;g.spawnEvent(index,{test:true});
 const e=g.enemies.find(e=>e.kind==='flame_skull');
 assert.ok(e?.boss);assert.equal(e.skullName,inscription('test-stone'));assert.equal(e.hp,420);
 assert.equal(e.flameSkull.phase,1);
});
test('three health phases change warnings and attack patterns',()=>{
 const {g,p}=field(),sounds=[];g.onSound=s=>sounds.push(s);
 const e={kind:'flame_skull',x:300,y:300,hp:420,maxHp:420,speed:54,damage:22};
 awakenSkull(g,e);
 for(const [hp,phase,count] of [[420,1,1],[270,2,2],[100,3,3]]){
  e.hp=hp;assert.equal(skullPhase(e),phase);
  tickFlameSkull(g,e,[p],.05);
  for(let i=0;i<35&&e.flameSkull.mode!=='windup';i++)tickFlameSkull(g,e,[p],.05);
  assert.equal(e.flameSkull.points.length,count);
 }
 assert.equal(sounds.length,3);
});

test('spectral pursuit follows players with smooth velocity and leaves a trail',()=>{
 const {g,p}=field();
 const e={id:2,kind:'flame_skull',x:500,y:300,hp:420,maxHp:420,speed:54,damage:22,faceX:0,faceY:1};
 awakenSkull(g,e);
 const decoy={x:499,y:300,hp:100,kind:'gravestone'};
 for(let i=0;i<20;i++)tickFlameSkull(g,e,[decoy,p],.05);
 assert.ok(e.x<480,'moves toward the player instead of the nearby stone');
 assert.ok(e.flameSkull.trail.length>10);
 const vx=e.flameSkull.vx;
 p.x=700;
 tickFlameSkull(g,e,[p],.05);
 assert.ok(Math.abs(e.flameSkull.vx-vx)<30,'velocity changes gradually');
});

test('skull has eight compass facings',()=>{
 const dirs=[[0,1],[1,1],[1,0],[1,-1],[0,-1],[-1,-1],[-1,0],[-1,1]];
 assert.deepEqual(dirs.map(([x,y])=>skullFacing(x,y)),['S','SE','E','NE','N','NW','W','SW']);
});
test('shovel uncovers a persistent chest and Interact grants one offhand',()=>{
 const {g,p}=field();g.trainTest={design:{wildLands:true,activeRoom:null}};
 Object.assign(p,{x:LICH_TREASURE.x-21,y:LICH_TREASURE.y,equipment:{hand1:'shovel'},inventory:[]});
 assert.ok(atLichTreasure(g,LICH_TREASURE.x,LICH_TREASURE.y));
 assert.ok(startDig(g,p));p.attack=.2;tickDig(g,p);
 assert.ok(g.trainTest.digging.lichChest);assert.ok(interactLichTreasure(g,p));
 assert.equal(interactLichTreasure(g,p),false);
 const index=p.inventory.findIndex(i=>i?.type==='broken_phylactery');assert.ok(index>=0);
 assert.ok(fitsSlot('broken_phylactery','hand2'));assert.ok(equip(p,index));
 assert.equal(phylacteryBonus(p),1.2);assert.ok(unequip(p,'hand2'));assert.equal(phylacteryBonus(p),1);
});
test('casting applies damage and visual scaling only while held offhand',()=>{
 const {g,p}=field();p.equipment={hand1:'starter_wand',hand2:'broken_phylactery'};p.mana=100;
 assert.ok(g.fireSpell(p));let bolt=g.spells.at(-1);assert.equal(bolt.damage,19);assert.equal(bolt.visualScale,1.2);
 p.equipment.hand2=null;assert.ok(g.fireSpell(p));bolt=g.spells.at(-1);assert.equal(bolt.damage,16);assert.equal(bolt.visualScale,1);
});
test('skull and offhand have pixel art and laugh produces finite nonzero audio',()=>{
 let pixels=0;
 const c={globalAlpha:1,save(){},restore(){},translate(){},scale(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillRect(x,y,w,h){assert.ok([x,y,w,h].every(Number.isFinite));pixels++;},
  createRadialGradient(){return {addColorStop(){}};}};
 drawFlameSkull(c,{x:0,y:0,hp:100,faceX:1},1);assert.ok(pixels>100);
 pixels=0;paintHandGearIcon(c,'broken_phylactery');assert.ok(pixels>60);
 const data=new Float32Array(16500);
 const b=synthesizeSkullLaugh({sampleRate:10000,createBuffer(){return {getChannelData(){return data;}};}});
 assert.ok(b&&data.every(Number.isFinite)&&data.some(v=>Math.abs(v)>.1));
});
