import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {restoreHunterPet,tickHunterPets} from '../src/hunter-pets.mjs';
import {actorWaterDepth,drawWaterActor} from '../src/actor-water-art.mjs';
import {recallCompanion} from '../src/pet-roster.mjs';
import {flies} from '../src/navigation.mjs';
import {cycleFollowerControl} from '../src/follower-control.mjs';
import {waterAt} from '../src/environment.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';

function ordinaryWater(){
 const g=new Game(()=>.3),p=g.addPlayer('keyboard');
 g.start();g.openingBoard=false;g.scenery=[];g.enemies=[];g.terrain.fill('water');g.persist=()=>{};g.onSound=()=>{};
 Object.assign(p,{x:500,y:500,faceX:1,faceY:0});
 const pet=p.hunterPet=Object.assign(restoreHunterPet({kind:'beholder'}),{id:g.nextId++,owner:p.id,x:430,y:520});
 return {g,p,pet};
}

test('a beholder pet remains a flying actor above water and never receives the submerged drawing path',()=>{
 const {g,p,pet}=ordinaryWater();
 assert.equal(waterAt(g,p.x,p.y),'water');
 assert.equal(flies(pet),true);
 assert.equal(actorWaterDepth(g,pet),0);
 let painted;
 assert.equal(drawWaterActor({},g,pet,43,value=>painted=value),false);
 assert.equal(painted,pet);
 // An ordinary footed companion retains the existing submerged rendering.
 const wolf={...pet,kind:'wolf'};
 assert.ok(actorWaterDepth(g,wolf)>0);
 const originalX=pet.x;
 for(let i=0;i<10;i++)tickHunterPets(g,.05);
 assert.ok(pet.x>originalX);
 assert.ok(!pet.swimming);
});

test('a distant beholder can recall to its owner in deep water, without becoming a swimmer',()=>{
 const {g,p,pet}=ordinaryWater();
 Object.assign(pet,{x:100,y:100});
 assert.ok(recallCompanion(g,p,pet));
 assert.ok(Math.hypot(p.x-pet.x,p.y-pet.y)<100);
 assert.equal(waterAt(g,pet.x,pet.y),'water');
 assert.equal(pet.swimming,false);
 assert.equal(actorWaterDepth(g,pet),0);
});

test('RB-controlled beholder stays dry and flies at full speed with no drowning or splash in ordinary water',()=>{
 const {g,p,pet}=ordinaryWater();
 cycleFollowerControl(g,p);
 const x=pet.x,hp=pet.hp;
 for(let i=0;i<20;i++)g.update(.05,{keyboard:{x:1,attack:true}});
 assert.ok(pet.x>x+50,'flight moves a substantial distance even over deep water');
 assert.equal(pet.swimming,false);
 assert.equal(p.swimming,false);
 assert.equal(pet.diveDepth,0);
 assert.equal(pet.breath,20);
 assert.equal(pet.hp,hp);
});

test('Wild Lands owner can swim across lagoon while follower glides over it; RB control remains airborne',()=>{
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard');
 g.persist=()=>{};g.onSound=()=>{};g.openingBoard=false;
 assert.ok(enterWildLands(g,{persistent:true}).ok);
 g.trainTest.preparing=false;g.trainTest.streamDisabled=true;
 Object.assign(p,{x:7690,y:7900,faceX:0,faceY:1});
 const pet=p.hunterPet=Object.assign(restoreHunterPet({kind:'beholder'}),{id:g.nextId++,owner:p.id,x:p.x-20,y:p.y-35});
 for(let i=0;i<100&&p.y<8100;i++)g.update(.05,{keyboard:{y:1}});
 assert.ok(p.y>=8100&&p.swimming);
 for(let i=0;i<30;i++)g.update(.05,{});
 assert.equal(waterAt(g,pet.x,pet.y),'water');
 assert.ok(!pet.swimming);
 assert.equal(actorWaterDepth(g,pet),0);
 assert.ok(Math.hypot(p.x-pet.x,p.y-pet.y)<85);
 cycleFollowerControl(g,p);
 const y=pet.y;
 for(let i=0;i<15;i++)g.update(.05,{keyboard:{y:1,attack:true}});
 assert.ok(pet.y>y+35);
 assert.equal(pet.swimming,false);
 assert.equal(p.swimming,false);
 assert.equal(pet.diveDepth,0);
});

test('a controlled flying pet does not generate wet footsteps or a landing ripple',async()=>{
 const {WaterInteractionRenderer}=await import('../src/water-interactions.mjs');
 const {g,p,pet}=ordinaryWater();
 cycleFollowerControl(g,p);
 const water=new WaterInteractionRenderer(),visible=()=>true;
 assert.deepEqual(water.collectImpacts(g,visible),{landings:0,steps:0});
 g.time+=.12;p.x+=34;
 assert.deepEqual(water.collectImpacts(g,visible),{landings:0,steps:0});
 g.time+=.12;p.x+=36;p.landTime=.2;
 assert.deepEqual(water.collectImpacts(g,visible),{landings:0,steps:0});
 assert.equal(p.controlledFollowerId,pet.id);
});
