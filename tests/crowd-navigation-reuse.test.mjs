import test from 'node:test';
import assert from 'node:assert/strict';
import {navigateEnemy,clearShot} from '../src/navigation.mjs';

test('body contact keeps the path hint, but movement and shots still check live collision',()=>{
 const e={id:1,kind:'wolf',hp:20,x:400,y:400,speed:60,state:'hunt'};
 const target={x:700,y:400};
 let checks=0,moves=0,wall=false;
 const g={players:[],time:1,scenery:[],enemies:[e,...Array.from({length:23},()=>({hp:0}))],
  blocked(){checks++;return wall;},
  projectileBlocked(){return wall;},
  moveActor(){moves++;return 0;}};
 navigateEnemy(g,e,target,1/60);
 const initial=checks;
 assert.ok(initial>=50);
 for(let tick=1;tick<=6;tick++){
  g.time=1+tick/60;
  navigateEnemy(g,e,target,1/60);
 }
 assert.equal(moves,7);
 assert.ok(checks-initial<=6);
 assert.equal(clearShot(g,e,target),true);
 wall=true;
 assert.equal(clearShot(g,e,target),false);
 navigateEnemy(g,e,target,1/60);
 assert.equal(moves,8);
 wall=false;checks=0;
 navigateEnemy(g,e,target,1/60);
 assert.ok(checks>=50);
 checks=0;g.time+=.51;
 navigateEnemy(g,e,target,1/60);
 assert.ok(checks>=50);
 checks=0;g.scenery=[];
 navigateEnemy(g,e,target,1/60);
 assert.ok(checks>=50);
});
