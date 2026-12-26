import test from 'node:test';
import assert from 'node:assert/strict';
import {squirrelGroundSurface,squirrelGroundStep,squirrelDryGround,tickSquirrelTree} from '../src/squirrel-canopy.mjs';
import {tickWildlifeActor} from '../src/creature-packs/wildlife.mjs';
const make=()=>{const terrain=Array(2500).fill('grass');for(let y=0;y<50;y++){terrain[y*50+5]='shallow';terrain[y*50+6]='water';}
 return {terrain,phase:'play',generatedEnvironment:'forest',time:0,players:[],scenery:[],enemies:[],blocked(){return false;},moveActor(a,dx,dy){a.x+=dx;a.y+=dy;return Math.hypot(dx,dy);}};
};
const squirrel=(x,y)=>({id:1,x,y,homeX:x,homeY:y,kind:'squirrel',wildlifePackKind:'squirrel',hp:22,speed:112,faction:'neutral',state:'idle',faceX:0,faceY:1});
test('real classic shoreline water classification: stranded squirrel scampers bankwards with bounded movement and no deep water',()=>{
 const g=make(),a=squirrel(175,320);assert.equal(squirrelGroundSurface(g,a.x,a.y),'shallow');
 assert.equal(squirrelGroundStep(g,a,205,320,true),false);assert.equal(squirrelGroundStep(g,a,175,320,true),true);assert.equal(squirrelDryGround(g,175,320),false);
 for(let i=0;i<20&&!squirrelDryGround(g,a.x,a.y);i++){const prior={x:a.x,y:a.y};g.time+=.05;assert.equal(tickSquirrelTree(g,a,.05),true);assert.ok(Math.hypot(a.x-prior.x,a.y-prior.y)<=5);assert.notEqual(squirrelGroundSurface(g,a.x,a.y),'water');}
 assert.ok(squirrelDryGround(g,a.x,a.y));assert.ok(a.x<160);
});
test('ordinary wild squirrel wander avoids a wet target and stays dry',()=>{
 const g=make(),a=squirrel(152,320);a.wildlifeWanderTime=4;a.wildlifeWanderTarget={x:185,y:320};
 for(let i=0;i<50;i++){g.time+=.05;tickWildlifeActor(g,a,.05,[]);assert.ok(squirrelDryGround(g,a.x,a.y));}
});
