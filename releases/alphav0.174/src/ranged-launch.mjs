import {pickup,ridingDeck,onRvRoof} from './car-surface.mjs';
import {wagonForRider} from './maple-wagon.mjs';
import {growthScale} from './strange-mushroom.mjs';
import {bowHandleWorld,wandTipWorld,heldItemWorld} from './player-motion.mjs';
import {PLAYER_RENDER_SIZE,LOBBY_PLAYER_SIZE} from './render-settings.mjs';
import {shrinkingScale} from './shrinking-candy.mjs';
export const rangedRenderSize=g=>g.generatedEnvironment==='lobby'?LOBBY_PLAYER_SIZE:PLAYER_RENDER_SIZE;
export function shotLift(shot,x=shot.x,y=shot.y){
 return shot.launchHeight?shot.launchHeight*Math.max(0,1-Math.hypot(x-shot.launchX,y-shot.launchY)/110):0;
}
// One visual anchor and its collision-plane lift for both guides and launches.
export function rangedLaunchOrigin(actor,time,kind,{world,slot='hand1',size=PLAYER_RENDER_SIZE,charge=actor.charge??0}={}){
 size*=shrinkingScale(actor)*growthScale(actor);
 const ready=kind==='bow'?{...actor,attack:0,charge,bowAiming:true}:actor;
 const tip=kind==='bow'?bowHandleWorld(ready,time,undefined,size):kind==='boomerang'?heldItemWorld({...actor,attack:0,bowAiming:true},slot,time,undefined,size):wandTipWorld(ready,slot,time,undefined,size);
 const z=kind==='bow'?18:16;
 // Keep hit tests on the ground plane. Only the drawn shot descends from the deck.
 const deck=actor.groundHeight&&kind!=='boomerang'&&(wagonForRider(world,actor)||world?.house?.vehicles?.find(v=>
  onRvRoof(v,actor)||pickup(v)&&ridingDeck(v,actor)));
 if(deck){
  const x=tip.x,y=tip.y+z+actor.groundHeight;
  return {x,y,z,deckShot:{launchVehicle:deck.id,launchX:x,launchY:y,launchHeight:actor.groundHeight}};
 }
 return {x:tip.x,y:tip.y+z,z:z+(actor.trainVisualLift||0)};
}
