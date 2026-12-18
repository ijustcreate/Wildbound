import {actorRadius,collisionOffset,flies,swims} from './navigation.mjs';
import {spawnParticleEffect} from './particles.mjs';
import {activePet,DEBUG_CHARM_LIMIT,equippedDagger,ownedPetKind,ownedWorldPets,scoobyUsesPetSlot} from './pet-limits.mjs';

const RECALL_DISTANCE=320;
const checkAfter=new WeakMap(),recallProgress=new WeakMap();

function stuckAway(g,p,pet,distance){
 if(!(distance>180)||pet.attack>0){recallProgress.delete(pet);return false;}
 const now=g.time||0,previous=recallProgress.get(pet);
 if(!previous||previous.owner!==p||now<previous.at||Math.hypot(pet.x-previous.x,pet.y-previous.y)>=12){
  recallProgress.set(pet,{owner:p,x:pet.x,y:pet.y,at:now});
  return false;
 }
 return now-previous.at>=1.6;
}

export function recallCompanion(g,p,pet,{force=false,depart=true,range=RECALL_DISTANCE}={}){
 if(!activePet(pet)||p.hp<=0||p.room||p.trainRide||p.vehicleId||p.broomMount||pet.controlledBy||pet.trainRide||pet.trainPetHop){recallProgress.delete(pet);return false;}
 const distance=Math.hypot(p.x-pet.x,p.y-pet.y);
 if(!force&&!(distance>range)&&!stuckAway(g,p,pet,distance))return false;
 const radius=actorRadius(pet),offset=collisionOffset(g,pet);
 const from=force?{...pet,x:p.x,y:p.y,room:null}:pet;
 // Search around the owner using this creature's real collision footprint.
 const start=(Number.isInteger(pet.id)?pet.id:0)%16;
 for(const spacing of [Math.max(38,radius+22),Math.max(64,radius+44),Math.max(96,radius+66)]){
  for(let n=0;n<16;n++){
   const angle=(start+n)*Math.PI/8,x=p.x+Math.cos(angle)*spacing,y=p.y+Math.sin(angle)*spacing;
   if(g.blocked?.(x,y,radius,flies(pet)||!!pet.owlVariant,swims(pet)||pet.swimCapable,false,offset,0,false,from))continue;
   const occupied=(g.enemies||[]).some(other=>other!==pet&&activePet(other)&&(other.allyOwner===p.id||other.owner===p.id)&&Math.hypot(other.x-x,other.y-y)<actorRadius(other)+radius+4);
   if(occupied||[p.hunterPet,p.ritualPet,p.scoobyPet].some(other=>activePet(other)&&other!==pet&&Math.hypot(other.x-x,other.y-y)<actorRadius(other)+radius+4))continue;
   const seed=Number.isInteger(pet.id)?pet.id:0;
   if(depart&&Number.isFinite(distance))spawnParticleEffect(g,'game-travel',pet.x,pet.y-10,seed);
   Object.assign(pet,{x,y,room:null,groundHeight:0,jumpHeight:0,jumpVelocity:0,trainGround:0,trainVisualLift:0,roostHeight:0,
    swimming:false,moving:false,attack:0,locomotionSpeed:0,animationAction:null,poseTime:null,faceX:p.x-x,faceY:p.y-y});
   for(const key of ['roomX','roomY','pvpTarget','followRouteUntil','playerFrame','trainDeck','underBridge','roostPoint'])delete pet[key];
   recallProgress.delete(pet);
   spawnParticleEffect(g,'pfx-arcane-blink-in',x,y-10,seed+1);
   return true;
  }
 }
 return false;
}

export function tickPetRoster(g){
 for(const p of g.players){
  if(p.hp<=0)continue;
  const t=g.trainTest,now=g.time||0,room=t?.design.activeRoom,reality=t?.activeTwilightReality;
  const checked=checkAfter.get(p);
  if(checked?.game===g&&checked.room===room&&checked.reality===reality&&now>=checked.at&&now-checked.at<.35)continue;
  checkAfter.set(p,{game:g,room,reality,at:now});
  const entries=ownedWorldPets(g,p);
  const remaining={debug:DEBUG_CHARM_LIMIT,charm:p.ritualPet&&equippedDagger(p)?0:1,summoned:p.hunterPet||scoobyUsesPetSlot(p)?0:1};
  // Prefer the unit the player is controlling, then keep existing pets in
  // their original order. Reserve entries can rejoin when a slot opens.
  entries.sort((a,b)=>Number(b.actor.controlledBy===p.id)-Number(a.actor.controlledBy===p.id));
  for(const {actor,list,collection,kind} of entries){
   if(kind==='summoned'&&actor.life==null)actor.life=Infinity;
   if(remaining[kind]<=0){
    delete actor.controlledBy;
    (p.reserveWorldPets??=[]).push({actor,collection});
    list.splice(list.indexOf(actor),1);
    continue;
   }
   remaining[kind]--;
   if(list===g[collection]){recallCompanion(g,p,actor);continue;}
   if(recallCompanion(g,p,actor,{force:true,depart:false})){
    list.splice(list.indexOf(actor),1);
    (g[collection]??=[]).push(actor);
   }
  }
  if(!p.reserveWorldPets?.length)continue;
  p.reserveWorldPets=p.reserveWorldPets.filter(record=>{
   const kind=ownedPetKind(record.actor,p);
   if(!kind)return false;
   if(kind==='summoned'&&record.actor.life==null)record.actor.life=Infinity;
   if(remaining[kind]<=0||!recallCompanion(g,p,record.actor,{force:true,depart:false}))return true;
   remaining[kind]--;
   (g[record.collection]??=[]).push(record.actor);
   return false;
  });
 }
}
