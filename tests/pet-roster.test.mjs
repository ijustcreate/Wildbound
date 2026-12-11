import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {befriendCreature} from '../src/friendly-creatures.mjs';
import {restoreHunterPet,tickRitualPets} from '../src/hunter-pets.mjs';
import {actorRadius} from '../src/navigation.mjs';
import {canCharmPet} from '../src/pet-limits.mjs';
import {recallCompanion,tickPetRoster} from '../src/pet-roster.mjs';
import {summonGhost,summonNecromancerPet} from '../src/temple.mjs';

function scene(){
 const g=new Game(()=>.5,{deferWorld:true});
 const p=g.addPlayer('keyboard');
 Object.assign(p,{x:400,y:400,hp:100});
 g.blocked=()=>false;
 return {g,p};
}

function ally(g,p,source,kind='lion'){
 const e={id:g.nextId++,kind,hp:80,x:1200,y:1200};
 assert.ok(befriendCreature(e,p.id,source));
 return e;
}

test('one normal charm shares the dagger slot while debug charms have a per-player cap of six',()=>{
 const {g,p}=scene(),partner=g.addPlayer('pad:0');
 for(let i=0;i<6;i++){
  assert.ok(canCharmPet(g,p,true));
  g.enemies.push(ally(g,p,'debug'));
 }
 assert.equal(canCharmPet(g,p,true),false);
 assert.ok(canCharmPet(g,partner,true));
 assert.ok(canCharmPet(g,p,false));
 const regular=ally(g,p,'regular','golden_retriever');
 g.enemies.push(regular);
 p.equipment.hand1='ritual_dagger';
 tickRitualPets(g,.02);
 assert.equal(p.ritualPet,undefined);
 summonGhost(g,{ritualKill:true,killedBy:p.id,hp:0,kind:'lion'});
 assert.equal(g.ghosts?.length??0,0);
 g.enemies.splice(g.enemies.indexOf(regular),1);
 tickRitualPets(g,.02);
 assert.ok(p.ritualPet);
 assert.equal(canCharmPet(g,p,false),false);
 assert.equal(canCharmPet(g,p,true),false);
});

test('a hunter pet and an existing raised skeleton each occupy their owner’s summoned slot',()=>{
 const {g,p}=scene(),partner=g.addPlayer('pad:0');
 p.hunterPet=restoreHunterPet({kind:'wolf'});
 assert.equal(summonNecromancerPet(g,p),false);
 assert.ok(summonNecromancerPet(g,partner));
 assert.equal(summonNecromancerPet(g,partner),false);
 assert.equal(g.ghosts.filter(a=>a.pet).length,1);
});

test('cross-scene recall finds clear ground and shelves old excess charms without losing gear',()=>{
 const {g,p}=scene(),old=[];
 const obstacle=(x,y,r)=>x-r<422||y-r<394;
 g.blocked=obstacle;
 g.trainTest={design:{activeRoom:'diagon'},expeditionRoomActors:{surface:{enemies:old}}};
 const worldPets=Array.from({length:7},()=>ally(g,p,'debug'));
 worldPets[6].inventory=[{type:'bone',qty:1}];
 old.push(...worldPets);
 tickPetRoster(g);
 assert.equal(g.enemies.length,6);
 assert.equal(old.length,0);
 assert.ok(g.enemies.every(pet=>!obstacle(pet.x,pet.y,actorRadius(pet))&&Math.hypot(pet.x-p.x,pet.y-p.y)<100));
 assert.equal(g.effects.filter(effect=>effect.particle==='pfx-arcane-blink-in').length,6);
 assert.deepEqual(p.reserveWorldPets[0].actor.inventory,[{type:'bone',qty:1}]);
 g.enemies[0].hp=0;
 g.time+=1;
 tickPetRoster(g);
 assert.ok(g.enemies.includes(worldPets[6]));
 assert.equal(p.reserveWorldPets.length,0);
});

test('distant awake pets blink at departure and arrival, while nearby, controlled, and downed pets stay put',()=>{
 const {g,p}=scene(),pet=ally(g,p,'regular','wolf');
 assert.equal(recallCompanion(g,p,pet),true);
 assert.equal(g.effects[0].particle,'game-travel');
 assert.equal(g.effects[0].x,1200);
 assert.equal(g.effects[1].particle,'pfx-arcane-blink-in');
 assert.equal(g.effects[1].x,pet.x);
 assert.equal(recallCompanion(g,p,pet),false);
 Object.assign(pet,{x:1200,controlledBy:p.id});
 assert.equal(recallCompanion(g,p,pet),false);
 delete pet.controlledBy;pet.hp=0;
 assert.equal(recallCompanion(g,p,pet),false);
 assert.equal(pet.x,1200);
});

test('a pet pinned behind scenery blinks home after it stops making progress',()=>{
 const {g,p}=scene(),pet=ally(g,p,'regular','wolf');
 Object.assign(pet,{x:p.x+205,y:p.y});
 assert.equal(recallCompanion(g,p,pet),false);
 g.time+=1;
 pet.x-=15;
 assert.equal(recallCompanion(g,p,pet),false);
 g.time+=1;
 assert.equal(recallCompanion(g,p,pet),false);
 g.time+=.7;
 assert.equal(recallCompanion(g,p,pet),true);
 assert.ok(Math.hypot(pet.x-p.x,pet.y-p.y)<70);
});
