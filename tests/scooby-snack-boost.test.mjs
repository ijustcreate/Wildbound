import assert from 'node:assert/strict';
import test from 'node:test';
import {Game} from '../src/core.mjs';
import {count,give} from '../src/items.mjs';
import {inventoryToolbar} from '../src/inventory-toolbar.mjs';
import {ensureScoobyPet,offerScoobySnack,SCOOBY_SNACK,scoobyOrderTarget,scoobySnackDamage,tickScoobySnackSparkles} from '../src/scooby-pet.mjs';
import {SCOOBY_PAW_LAYOUT} from '../src/scooby-paw-layout.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {enterShackTunnel} from '../src/hogwarts-travel.mjs';

test('feeding waits for Scooby to reach his owner, stacks to 30%, and expires per snack',()=>{
 const game=new Game(()=>.4,{deferWorld:true}),p=game.addPlayer('keyboard','Snack player');
 game.time=5;game.persist=()=>{};game.onSound=()=>{};game.blocked=()=>false;
 p.npcQuests={scoobyPet:{active:true}};p.x=600;p.y=600;assert.ok(give(p.inventory,'scooby_whistle'));
 give(p.inventory,SCOOBY_SNACK,4);
 const dog=ensureScoobyPet(game,p),index=p.inventory.findIndex(item=>item?.type===SCOOBY_SNACK);
 assert.ok(dog);
 p.ui={panel:'pack',index};
 assert.equal(inventoryToolbar(game,p,[]).options[0].label,'Give a Scooby Snack to Scooby');
 game.inventoryAction(p,'use');
 assert.equal(p.ui,null);
 assert.equal(scoobyOrderTarget(game,p,dog,()=>true),p);
 assert.equal(count(p,SCOOBY_SNACK),4);
 Object.assign(dog,{x:p.x+12,y:p.y});
 scoobyOrderTarget(game,p,dog,()=>true);
 assert.equal(count(p,SCOOBY_SNACK),3);
 assert.equal(scoobySnackDamage(dog,5),dog.damage*1.1);
 tickScoobySnackSparkles(game,dog);
 assert.ok(game.effects.some(effect=>effect.particle==='scooby-snack-sparkle'));
 for(const time of [7,9,11]){
  game.time=time;assert.ok(offerScoobySnack(game,p));scoobyOrderTarget(game,p,dog,()=>true);
 }
 assert.equal(scoobySnackDamage(dog,12),dog.damage*1.3);
 assert.equal(scoobySnackDamage(dog,68),dog.damage*1.2);
 assert.equal(scoobySnackDamage(dog,70),dog.damage*1.1);
 assert.equal(scoobySnackDamage(dog,71),dog.damage);
 assert.equal(count(p,SCOOBY_SNACK),0);
});

test('the live companion runs to the bag owner and eats before the damage buff appears',()=>{
 const game=new Game(()=>.4,{deferWorld:true}),p=game.addPlayer('keyboard','Snack player');
 game.persist=()=>{};game.onSound=()=>{};game.openingBoard=false;
 assert.ok(enterWildLands(game,{persistent:true}).ok);
 game.trainTest.preparing=false;
 assert.ok(enterShackTunnel(game,p));
 Object.assign(p,SCOOBY_PAW_LAYOUT.returnStand.world);
 (p.npcQuests??={}).scoobyPet={active:true};assert.ok(give(p.inventory,'scooby_whistle'));
 const dog=ensureScoobyPet(game,p);
 Object.assign(dog,SCOOBY_PAW_LAYOUT.platform.world);
 give(p.inventory,SCOOBY_SNACK);
 const start=Math.hypot(dog.x-p.x,dog.y-p.y);
 assert.ok(start>35);
 assert.ok(offerScoobySnack(game,p));
 assert.equal(scoobySnackDamage(dog,game.time),dog.damage);
 for(let i=0;i<60&&count(p,SCOOBY_SNACK);i++)game.update(.02,{});
 assert.ok(Math.hypot(dog.x-p.x,dog.y-p.y)<start-20);
 assert.equal(dog.animationAction,'bite');
 assert.equal(scoobySnackDamage(dog,game.time),dog.damage*1.1);
 assert.equal(count(p,SCOOBY_SNACK),0);
});
