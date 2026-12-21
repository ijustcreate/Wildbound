import test from 'node:test';
import assert from 'node:assert/strict';
import {GARGOYLE_PERCHES,makeCastleGargoyle,tickCastleGargoyle,tickCastleGargoyles} from '../src/castle-gargoyles.mjs';
import {impVisualActor} from '../src/imp-motion.mjs';

function world(){
 const hits=[];
 return {hits,nextId:1,sky:{elapsed:320},trainTest:{design:{wildLands:true},},enemies:[],players:[],
  moveActor(e,dx,dy){e.x+=dx;e.y+=dy;return Math.hypot(dx,dy);},
  hurt(p,n){hits.push(n);p.hp-=n;}};
}
test('Greyhaven statues stay still by day and wake only near a player at night',()=>{
 const g=world(),e=makeCastleGargoyle(1,GARGOYLE_PERCHES[0]),p={x:e.x+100,y:e.y,hp:100};
 const start={x:e.x,y:e.y};
 tickCastleGargoyle(g,e,[p],.1,false);
 assert.equal(e.gargoylePhase,'perched');assert.deepEqual({x:e.x,y:e.y},start);
 tickCastleGargoyle(g,e,[{...p,x:e.x+200}],.1,true);
 assert.equal(e.gargoylePhase,'perched');
 tickCastleGargoyle(g,e,[p],.1,true);
 assert.equal(e.gargoylePhase,'hunt');assert.notEqual(e.x,start.x);
 assert.equal(impVisualActor(e).animationAction,'fly');
});
test('Gargoyles descend, telegraph and hit in melee without spawning fire',()=>{
 const g=world(),e=makeCastleGargoyle(1,GARGOYLE_PERCHES[0]),p={x:e.x+90,y:e.y,hp:100};
 let windup=false;
 for(let i=0;i<100;i++){
  tickCastleGargoyle(g,e,[p],.05,true);
  if(e.gargoylePhase==='windup'){windup=true;assert.equal(impVisualActor(e).animationAction,'punch');}
 }
 assert.ok(windup);assert.ok(g.hits.length>0);assert.ok(e.impFlightHeight<42);
 assert.equal(g.impBombs,undefined);
});
test('Dawn interrupts attacks and falling ends in stone fragments',()=>{
 const g=world(),e=makeCastleGargoyle(1,GARGOYLE_PERCHES[0]);
 e.x+=200;e.impFlightHeight=35;e.gargoylePhase='windup';e.gargoyleTimer=.1;
 tickCastleGargoyle(g,e,[{x:e.x,y:e.y,hp:100}],.05,false);
 assert.equal(e.gargoylePhase,'falling');
 for(let i=0;i<20&&e.hp>0;i++)tickCastleGargoyle(g,e,[],.05,false);
 assert.equal(e.hp,0);assert.equal(e.gargoyleBroken,true);
 assert.equal(g.effects[0].particle,'rock-fragments');assert.equal(g.hits.length,0);
});
test('Perches stream once and broken statues return the following night',()=>{
 const g=world();g.players=[{...GARGOYLE_PERCHES[0],hp:100}];
 tickCastleGargoyles(g,.05);assert.equal(g.enemies.length,GARGOYLE_PERCHES.length);
 tickCastleGargoyles(g,.05);assert.equal(g.enemies.length,GARGOYLE_PERCHES.length);
 const slot=g.trainTest.castleGargoyles[0],old=slot.actor;
 old.hp=0;old.defeated=true;g.enemies=g.enemies.filter(e=>e!==old);
 g.sky.elapsed=470;tickCastleGargoyles(g,.05);assert.equal(slot.actor,old);
 g.sky.elapsed=800;tickCastleGargoyles(g,.05);
 assert.notEqual(g.trainTest.castleGargoyles[0].actor,old);
});
