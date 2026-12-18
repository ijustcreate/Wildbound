import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {growthScale,mushroomActive,STRANGE_MUSHROOM} from '../src/strange-mushroom.mjs';
import {meleeProfile,meleeContact} from '../src/melee-geometry.mjs';
import {HOGSMEADE_BUILDINGS,hogsmeadeDoor} from '../src/hogsmeade-layout.mjs';
import {HOGWARTS_APPROACH} from '../src/wild-north-geography.mjs';
import {interactHogwarts} from '../src/hogwarts-travel.mjs';
import {walkIntoPortal} from '../src/storage-portals.mjs';

function setup(){
 const g=new Game(()=>.38,{deferWorld:true}),p=g.addPlayer('keyboard');
 g.phase='play';g.openingBoard=false;g.persist=()=>{};
 assert.ok(enterWildLands(g,{persistent:true}).ok);g.trainTest.preparing=false;
 p.inventory=[{type:STRANGE_MUSHROOM,qty:2}];
 function eat(){
  p.ui={panel:'pack',index:0};g.inventoryAction(p,'use');p.ui=null;
 }
 return {g,p,eat};
}

test('one second ramps within 15 seconds, doubled melee contact and no refresh',()=>{
 const {g,p,eat}=setup();
 Object.assign(p,{faceX:1,faceY:0,equipment:{hand1:'sword'}});
 const reach=meleeProfile(p).range,target={x:p.x+reach*1.6,y:p.y};
 assert.ok(!meleeContact(p,target));
 eat();assert.equal(growthScale(p),1);assert.equal(p.field.mushroomRemaining,15);
 g.tickHeroVitals(p,.5);assert.equal(growthScale(p),1.5);
 g.tickHeroVitals(p,.5);eat();
 assert.equal(p.inventory[0].qty,1);assert.equal(p.field.mushroomRemaining,14);
 assert.equal(meleeProfile(p).range,2*reach);assert.ok(meleeContact(p,target));
 g.tickHeroVitals(p,13);assert.equal(growthScale(p),2);
 g.tickHeroVitals(p,.5);assert.equal(growthScale(p),1.5);
 g.tickHeroVitals(p,.5);assert.equal(growthScale(p),1);assert.ok(!mushroomActive(p));
 eat();assert.ok(!p.inventory[0]);
});

test('open shop doors block only inward movement, storage portals still work',()=>{
 const {g,p,eat}=setup(),shop=HOGSMEADE_BUILDINGS[0],{x,y}=hogsmeadeDoor(shop);
 g.trainTest.hogsmeade={[shop.id]:{open:true}};
 const blocked=dy=>g.blocked(x,y+dy,7,false,false,false,0,0,false,p);
 Object.assign(p,{x,y:y+3});
 assert.equal(blocked(-3),false);
 eat();g.tickHeroVitals(p,1);assert.equal(blocked(-3),true);
 p.y=y-3;assert.equal(blocked(3),false);
 p.y=y+3;
 const door={id:'storage',owner:p.id,x,y,entryReady:[p.id]};
 g.portals=[door];assert.ok(walkIntoPortal(g,p));assert.equal(p.room,door.id);
 assert.equal(growthScale(p),2);
});

test('outdoor campus door works again after shrinking',()=>{
 const {g,p,eat}=setup();
 Object.assign(p,{x:HOGWARTS_APPROACH.x,y:HOGWARTS_APPROACH.y+12});
 eat();assert.ok(interactHogwarts(g,p));assert.ok(!g.trainTest.design.activeRoom&&!p.wildLandsRoom);
 g.tickHeroVitals(p,15);assert.ok(interactHogwarts(g,p));
 assert.ok(g.trainTest.design.activeRoom||p.wildLandsRoom);
});

test('opposite size effects never consume each other or multiply',()=>{
 const {g,p,eat}=setup();
 p.inventory.push({type:'shrinking_candy',qty:1});
 eat();
 p.ui={panel:'pack',index:1};g.inventoryAction(p,'use');
 assert.equal(p.inventory[1].qty,1);assert.ok(!p.field.shrinkingCandyRemaining);
 g.tickHeroVitals(p,15);g.inventoryAction(p,'use');
 assert.ok(p.field.shrinkingCandyRemaining>0);
 eat();assert.equal(p.inventory[0].qty,1);assert.ok(!mushroomActive(p));
});
