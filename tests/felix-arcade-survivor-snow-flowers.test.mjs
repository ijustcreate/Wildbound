import test from 'node:test';
import assert from 'node:assert/strict';
import {HUNT_WORLD_WIDTH,HUNT_WORLD_HEIGHT,huntClimate,huntGroundFlowerAllowed,huntWater} from '../src/felix-arcade-survivor-world.mjs';
test('snow and snow-mixed ground never receive tiny flowers; forest and marsh retain flowers',()=>{
 let eligible=0,icy=0;
 for(let y=2;y<HUNT_WORLD_HEIGHT;y+=8)for(let x=2;x<HUNT_WORLD_WIDTH;x+=8){
  const own=huntClimate(x,y),neighbor=huntClimate(x+22*Math.sin(y*.048)+13*Math.cos(x*.081),y+23*Math.cos(x*.037)+13*Math.sin(y*.069)),allowed=huntGroundFlowerAllowed(x,y);
  if(own==='snow'||neighbor==='snow'||huntWater(x,y)!=='land'){assert(!allowed);icy++;}
  else if(['forest','marsh'].includes(own)){assert(allowed);eligible++;}
 }
 assert(eligible>1000&&icy>1000);
});
