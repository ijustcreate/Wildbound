import {expeditionCompanionsFor} from './expedition-companions.mjs';
import {currentExpeditionRoom,expeditionRoom} from './expedition-player-layers.mjs';
import {flooCompanionPose} from './floo-companions.mjs';
import {drawHunterPet} from './hunter-pet-render.mjs';
import {drawSnowyOwl} from './snowy-owl-art.mjs';

export function expeditionCompanionSubjects(g,visible=()=>true,{emergingOnly=false}={}){
 const room=currentExpeditionRoom(g),subjects=[];
 for(const owner of g.players){
  if(owner.room||expeditionRoom(g,owner)!==room)continue;
  for(const pet of expeditionCompanionsFor(g,owner)){
   if(pet.controlledBy||!Number.isFinite(pet.x))continue;
   const exit=flooCompanionPose(g,pet);
   if(exit?.phase==='waiting'||(emergingOnly&&!exit))continue;
   const actor=exit?.actor||pet;
   if(visible(actor))subjects.push({actor,owner,emerging:Boolean(exit),depth:actor.y});
  }
 }
 return subjects;
}

export function drawExpeditionCompanion(c,{actor,owner,emerging},time,defaultSize=43,rainHalo=null){
 const size=actor.size||(actor.owlVariant?43:defaultSize);
 if(actor.kind==='snowy_owl'){drawSnowyOwl(c,actor,time,43,{rainHalo});return;}
 c.save();
 if(actor.spiritGhost){c.globalAlpha*=.78;c.filter='sepia(.6) hue-rotate(155deg) saturate(1.7)';}
 drawHunterPet(c,actor,owner,time,size,{portrait:emerging,rainHalo});
 c.restore();
}
