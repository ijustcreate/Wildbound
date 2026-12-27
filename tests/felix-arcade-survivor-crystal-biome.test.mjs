import test from 'node:test';
import assert from 'node:assert/strict';
import {HUNT_WORLD_WIDTH,HUNT_WORLD_HEIGHT,huntClimate,huntDecorTile} from '../src/felix-arcade-survivor-world.mjs';
test('actual climate at each prop anchor, including irregular seam, exclusively permits snow crystals',()=>{
 let forest=0,snow=0;
 for(let y=0;y<HUNT_WORLD_HEIGHT;y+=7)for(let x=0;x<HUNT_WORLD_WIDTH;x+=7){
 const climate=huntClimate(x,y);
 for(const region of ['grave','hollow','marsh','frost','ruin'])for(let k=5;k<=7;k++)for(let v=0;v<3;v++){
 const sprite=huntDecorTile(x,y,k,v,region);
 if(climate!=='snow')assert(!['crystal','ice_crystal'].includes(sprite),climate+' '+x+','+y);
 else if(k===7){assert.equal(sprite,'ice_crystal');snow++}
 if(climate==='forest'){forest++;if(region==='grave'&&k===5)assert.equal(sprite,'gravestone');}
 }
 }
 assert(forest>100&&snow>100);
});
