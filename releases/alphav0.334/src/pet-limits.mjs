export const DEBUG_CHARM_LIMIT=6;
export const scoobyUsesPetSlot=p=>!p.hunterPet&&p.npcQuests?.scoobyPet?.active===true;
export const activePet=actor=>actor?.hp>0&&!actor.defeated;
export const equippedDagger=p=>{const e=p.controlMainLoadout?.equipment||p.equipment;return e?.hand1==='ritual_dagger'||e?.hand2==='ritual_dagger';};

export function ownedPetKind(actor,p){
 if(!activePet(actor))return null;
 if(actor.owner===p.id&&actor.ghost)return actor.pet?'summoned':actor.ritualKill?'charm':null;
 if(actor.allyOwner!==p.id||actor.holidayReindeer||actor.kind==='alan')return null;
 // Before the source was recorded, the wand and the retriever were the two
 // ways to create these owned enemy actors.
 return actor.petCharmSource==='debug'||(!actor.petCharmSource&&actor.wildlifePackKind!=='golden_retriever')?'debug':'charm';
}

export function ownedWorldPets(g,p){
 const t=g.trainTest,entries=[];
 const layers=[g,...Object.values(t?.expeditionRoomActors||t?.wildBiomeRoomActors||{}),t?.alleyActors,t?.hollowActors,t?.hollowSurfaceActors,...Object.values(g.houseWorlds?.worlds||{})];
 const seen=new Set();
 for(const layer of layers)for(const collection of ['enemies','ghosts']){
  const list=layer?.[collection];
  if(!list||seen.has(list))continue;
  seen.add(list);
  for(const actor of list){
   const kind=ownedPetKind(actor,p);
   if(kind)entries.push({actor,list,collection,kind});
  }
 }
 return entries;
}

export const companionSlotOccupied=p=>Boolean(p.hunterPet||scoobyUsesPetSlot(p));
export function summonedSlotOccupied(g,p){
 return Boolean(p.npcQuests?.hornedKingSkeleton?.hp>0||ownedWorldPets(g,p).some(entry=>entry.kind==='summoned'));
}

export const hasCharmedFollower=(g,p)=>ownedWorldPets(g,p).some(entry=>entry.kind==='charm');

export function charmSlotOccupied(g,p){
 return Boolean(p.ritualPet&&equippedDagger(p)||hasCharmedFollower(g,p));
}

export function canCharmPet(g,p,debug){
 if(!p||p.hp<=0)return false;
 const full=debug?ownedWorldPets(g,p).filter(entry=>entry.kind==='debug').length>=DEBUG_CHARM_LIMIT:charmSlotOccupied(g,p);
 if(full)g.message?.(debug?'The Friendship Wand can keep up to six charmed pets.':'Your charm or ritual companion slot is already occupied.');
 return !full;
}

