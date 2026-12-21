import test from 'node:test';
import assert from 'node:assert/strict';
import {createResidentNavigation} from '../src/resident-navigation.mjs';

const navigator=()=>createResidentNavigation({width:320,height:240,hasStory:()=>true,transferGoals:()=>[]});
const actor=(id,x,y)=>({id,x,y,story:1,radius:9,speed:40});
test('Oncoming residents pass each other without overlap and reach their goals',()=>{
 const nav=navigator(),a=actor(1,40,120),b=actor(2,280,120),peers=[a,b];
 const blocked=(story,x,y,r)=>x<r||x>320-r||y<r||y>240-r;
 for(let i=0;i<300;i++){
  nav.walk(a,{x:280,y:120,story:1},.05,blocked,peers);
  nav.walk(b,{x:40,y:120,story:1},.05,blocked,peers);
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=18-1e-6,'resident clearance');
 }
 assert.ok(Math.hypot(a.x-280,a.y-120)<1);assert.ok(Math.hypot(b.x-40,b.y-120)<1);
});
test('Rounded routes retain wall clearance around a blocked corner',()=>{
 const nav=navigator(),a=actor(1,40,60);
 const blocked=(story,x,y,r)=>x<r||x>320-r||y<r||y>240-r||x>100-r&&x<190+r&&y<160+r;
 let moved=false;
 for(let i=0;i<400;i++){
  const previous={x:a.x,y:a.y};nav.walk(a,{x:260,y:60,story:1},.05,blocked,[a]);
  assert.equal(blocked(1,a.x,a.y,a.radius),false);
  assert.ok(Math.hypot(a.x-previous.x,a.y-previous.y)<=2.001);
  moved||=a.moving;
 }
 assert.ok(moved);assert.ok(Math.hypot(a.x-260,a.y-60)<1);
});
