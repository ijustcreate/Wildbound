import test from 'node:test';
import assert from 'node:assert/strict';
import {tickPelicanFlight,pelicanRockPerch} from '../src/pelican-flight.mjs';
import {HOMESTEAD_WHEAT_CAMP as c,moveHomesteadWheatCamp} from '../src/wild-campsite.mjs';
test('exact campsite default shifts south once, preserves state and custom placement',()=>{
 const ctx={surface:true,biome:'house',env:'forest',cx:c.cx,cy:c.cy};
 const camp={id:c.sourceId,kind:'wild_campsite',x:c.x-c.cx*1600,y:c.y-c.cy*1600,rootY:c.y-c.cy*1600+18,fireUntil:126,seed:21178,size:94};
 const before={...camp};
 assert.ok(moveHomesteadWheatCamp([camp],ctx));assert.equal(camp.y,before.y+64);assert.equal(camp.rootY,before.rootY+64);
 assert.deepEqual({...camp,y:before.y,rootY:before.rootY},before);
 assert.equal(moveHomesteadWheatCamp([camp],ctx),false);
 const custom={...before,y:before.y+12};assert.equal(moveHomesteadWheatCamp([custom],ctx),false);
 assert.equal(moveHomesteadWheatCamp([{...before}],{...ctx,biome:'beach'}),false);
 assert.ok(c.y-103<7162&&c.y+64-103>7162);
});
const bird=()=>({kind:'pelican',x:400,y:450,homeX:400,homeY:450,tx:1,ty:0,phase:1});
const rock={coastal:true,kind:'rock',size:180,beachCliff:true,x:480,y:456,rootY:490,id:'real-rock'};
test('flight maintains sustained forward momentum and gradual yaw, and cycles glide with native flap',()=>{
 let a=bird(),glides=0,flaps=0,travel=0;
 for(let i=0;i<900;i++){
  const old={...a},heading=Math.atan2(old.faceY,old.faceX);tickPelicanFlight(a,1/15);
  if(i){const d=Math.hypot(a.x-old.x,a.y-old.y);assert.ok(d>5&&d<7);travel+=d;const change=Math.atan2(Math.sin(Math.atan2(a.faceY,a.faceX)-heading),Math.cos(Math.atan2(a.faceY,a.faceX)-heading));assert.ok(Math.abs(change)<.1);}
  assert.ok(a.flightHeight>50&&a.flightHeight<95);assert.ok(Math.hypot(a.x-a.homeX,a.y-a.homeY)<330);
  a.pelicanFlight.gliding?glides++:flaps++;
 }
 assert.ok(travel>5000&&glides>100&&flaps>100);
});
test('only actual large intact shoreline rocks accept perches; approach, stable contact and takeoff are continuous',()=>{
 assert.equal(pelicanRockPerch({...rock,size:90}),null);assert.equal(pelicanRockPerch({...rock,chipped:1}),null);assert.equal(pelicanRockPerch({...rock,coastal:false}),null);
 const a=bird(),r=pelicanRockPerch(rock);let phases=new Set(),perched=0,previous=null;
 for(let i=0;i<900;i++){
  tickPelicanFlight(a,1/15,[rock]);const s=a.pelicanFlight;phases.add(s.mode);
  if(previous)assert.ok(Math.hypot(a.x-previous.x,a.y-previous.y)<17,'no teleport');previous={x:a.x,y:a.y};
  if(s.mode==='perched'){perched++;assert.equal(a.x,r.x);assert.equal(a.y,r.y);assert.equal(a.flightHeight,r.height);assert.equal(a.animationAction,'idle');assert.equal(a.moving,false);}
 }
 assert.ok(['approach','perched','takeoff','flight'].every(v=>phases.has(v)));assert.ok(perched>=74);
});
