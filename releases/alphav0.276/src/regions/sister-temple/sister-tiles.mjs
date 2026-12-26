import {axis,props,sealY} from '../../sister-layout.mjs';
import {raster} from './sister-pixels.mjs';
import {cavern,chasm} from './sister-chasm.mjs';
import {hall,bridge,seal} from './sister-stone.mjs';
import {relic,relicFoot,spiritWell,mirror,threshold} from './sister-relics.mjs';
import {inlay} from './sister-inlay.mjs';

export const left=390,top=-50,width=820,height=1820;
let ground;
function* build(){
 const c=raster(width,height);
 c.translate(-left,-top);
 cavern(c);yield;
 chasm(c);yield;
 for(let i=0;i<3;i++){hall(c,i);yield;inlay(c,i);yield;}
 for(let i=0;i<2;i++)bridge(c,i);
 yield;
 spiritWell(c);mirror(c);threshold(c);yield;
 for(const a of props)relicFoot(c,a);
 const fixtures=new Map();
 for(const a of props){
  const sprite=raster(98,110);
  sprite.translate(49-a.x,82-a.y);
  relic(sprite,a);
  fixtures.set(a,sprite.canvas);
 }
 const barriers=[0,1].map(i=>{
  const pen=raster(158,110);
  pen.translate(79-axis,70-sealY(i));seal(pen,i);
  return pen.canvas;
 });
 ground={image:c.canvas,fixtures,barriers};
}

// Assemble the fixed layers one at a time while the player is at the shrine.
// Direct arrivals and checkpoint reloads can finish the same job synchronously.
let building,queued=false;
export function prepareTrialTiles(){
 if(ground||queued||typeof requestIdleCallback!=='function')return;
 queued=true;
 requestIdleCallback(()=>{
  queued=false;
  if(!ground)(building??=build()).next();
  prepareTrialTiles();
 });
}
export function trialTiles(){
 if(!ground){
  const work=building??=build();
  while(!work.next().done){/* finish any remaining layers */}
 }
 return ground;
}
