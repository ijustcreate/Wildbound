import {count,give,take} from './items.mjs';
import {waterAt} from './environment.mjs';
import {waterBelowBridge} from './swimming.mjs';
import {scoobyUsesPetSlot,summonedSlotOccupied} from './pet-limits.mjs';

export const SCOOBY_SNACK = 'scooby_snack';
export const SCOOBY_WHISTLE = 'scooby_whistle';
const snack=SCOOBY_SNACK,orders=new WeakMap();
const SNACK_DURATION=60,SNACK_LIMIT=3;

const bond = p => p.npcQuests?.scoobyPet;
export const ownsScooby = p => !!bond(p);
export const canRecoverScooby = p => !!p.npcQuests?.lostScoobyWhistle;
export const scoobyLikesExplorer = p => p.npcQuests?.scoobyFriendship===true&&!ownsScooby(p);
const whistleChecks=new WeakMap();
function containsWhistle(list){
 return Array.isArray(list)&&list.some(item=>item&&(item.type===SCOOBY_WHISTLE&&(item.qty??1)>0||containsWhistle(item.contents)));
}
export function hasScoobyWhistle(g,p){
 // Controlled followers temporarily swap the explorer's backpack. Pending
 // delivery and persistent storage are owned, not lost. A discarded world
 // drop is no longer in the explorer's possessions.
 return [p.inventory,p.controlMainLoadout?.inventory,...(p.chests||[]),p.starterChest,
  p.field?.overflow,p.npcQuests?.gringottsLockbox?.items,p.npcQuests?.train_students?.pending,g.sharedStash].some(containsWhistle);
}
export function reconcileScoobyWhistle(g,p,force=false){
 if(!ownsScooby(p)||!Array.isArray(p.inventory)||g.generatedEnvironment==='lobby'&&g.phase==='play')return false;
 const now=g.time||0,last=whistleChecks.get(p);
 if(!force&&last!==undefined&&now>=last&&now-last<1)return false;
 whistleChecks.set(p,now);
 if(hasScoobyWhistle(g,p))return false;
 const pet=ownedScoobyActor(p),saved=bond(p);
 // Retain health and unexpired buff history across recovery. Losing a
 // whistle must not become a free full-heal trick or a duplicate pet.
 const recovery={hp:pet?.hp??saved.hp,snackBuffs:pet?.snackBuffs??saved.snackBuffs};
 orders.delete(p);
 p.npcQuests.lostScoobyWhistle=recovery;
 delete p.npcQuests.scoobyFriendship;
 delete p.npcQuests.scoobyPet;
 delete p.scoobyPet;
 tell(g,p,'Scooby went back to Mystery Inc. Talk to him for a replacement whistle.');
 g.persist?.();
 return true;
}
export const scoobyIsSummoned = scoobyUsesPetSlot;
function ownedScoobyActor(p) {
  const pet = p.scoobyPet;
  return pet && pet.owner === p.id && pet.ownerProfileId === p.profileId ? pet : null;
}
export const activeScoobyPet = p => { const pet=scoobyIsSummoned(p)?ownedScoobyActor(p):null; return pet&&!pet.mysteryMachineAboard?pet:null; };

function tell(g,p,message) {
  if (p.ui) p.ui.notice = message;
  else g.message?.(message);
}

export function scoobySnackStacks(pet,time){
 return (pet?.snackBuffs||[]).filter(until=>Number.isFinite(until)&&until>time).slice(-SNACK_LIMIT);
}

export function scoobySnackDamage(pet,time,base=pet.damage){
 return base*(1+.1*scoobySnackStacks(pet,time).length);
}

export function offerScoobySnack(g,p){
 const pet=activeScoobyPet(p);
 if(!pet||pet.hp<=0){tell(g,p,'Call Scooby over with his whistle first.');return false;}
 if(p.controlledFollowerId===pet.id||p.trainRide||p.vehicleId||p.room||p.swimming||p.broomMount){
  tell(g,p,'Stand where Scooby can walk up to you.');return false;
 }
 if(p.field?.favorites?.includes(snack)){tell(g,p,'Unlock the Scooby Snacks in the Field Kit first.');return false;}
 if(!count(p,snack))return false;
 orders.set(p,{kind:'snack',petId:pet.id,room:g.trainTest?.design?.activeRoom,until:g.time+10});
 p.ui=null;p.consumeInput=true;
 tell(g,p,'Scooby is coming for a snack.');
 return true;
}

export function callScoobyToPoint(g,p,point){
 const pet=activeScoobyPet(p);
 if(!pet||pet.hp<=0||p.controlledFollowerId===pet.id)return false;
 orders.set(p,{kind:'point',petId:pet.id,room:g.trainTest?.design?.activeRoom,point,until:g.time+12});
 return true;
}

// Only release the point this search issued. A newer whistle or snack wins.
export function finishScentOrder(p,point){
 const order=orders.get(p);
 if(order?.kind==='point'&&order.point===point)orders.delete(p);
}

export function scoobyOrderTarget(g,p,pet,canShareFood){
 const order=orders.get(p);
 if(!order)return null;
 if(order.petId!==pet.id||order.room!==g.trainTest?.design?.activeRoom||order.until<=g.time||p.hp<=0){orders.delete(p);return null;}
 if(order.kind==='point')return order.point;
 if(!count(p,snack)||p.field?.favorites?.includes(snack)){orders.delete(p);return null;}
 if(Math.hypot(pet.x-p.x,pet.y-p.y)>25||!canShareFood())return p;
 take(p.inventory,snack);
 orders.delete(p);
 const active=scoobySnackStacks(pet,g.time);
 if(active.length===SNACK_LIMIT)active.shift();
 active.push(g.time+SNACK_DURATION);
 pet.snackBuffs=bond(p).snackBuffs=active;
 pet.heartTime=1;
 pet.snackChewUntil=g.time+.65;
 delete pet.nextSnackSparkle;
 g.onSound?.('heal',pet);
 tell(g,p,`Scooby Snack · +${active.length*10}% damage`);
 g.persist?.();
 return {x:pet.x,y:pet.y};
}

export function tickScoobySnackSparkles(g,pet){
 const until=pet.snackBuffs?.at(-1);
 if(!(until>g.time)||pet.hp<=0||pet.nextSnackSparkle>g.time||!Number.isFinite(pet.x)||!Number.isFinite(pet.y))return;
 const life=Math.min(.72,until-g.time);
 pet.nextSnackSparkle=g.time+.85;
 g.effects.push({x:pet.x,y:pet.y-21-(pet.jumpHeight||0),life,duration:.72,particle:'scooby-snack-sparkle',seed:pet.id+Math.floor(g.time)});
}

function clearScoobyPoint(g,p,{x,y}) {
  const swimming = !!p.swimming;
  if (g.blocked(x,y,8,false,swimming,false,0)) return false;
  if (!swimming) return true;
  return waterAt(g,x,y) === 'water' ||
    (!g.trainTest && p.underBridge && waterBelowBridge(g,x,y) === 'water');
}

export function scoobyArrivalPoint(g,p) {
  const facing = Math.atan2(p.faceY ?? 1,p.faceX ?? 0);
  for (let i = 0; i < 8; i++) {
    const angle = facing + Math.PI + i * Math.PI / 4;
    const x = p.x + Math.cos(angle) * 40, y = p.y + Math.sin(angle) * 40;
    const point = {x,y};
    if (clearScoobyPoint(g,p,point)) return point;
  }
  return clearScoobyPoint(g,p,p) ? {x:p.x,y:p.y} : null;
}

function spawnPoint(g,p) {
  if (p.hp <= 0 || p.room || p.trainRide || p.pirateRide || p.broomMount || p.vehicleId ||
      !Number.isFinite(p.x) || !Number.isFinite(p.y)) return null;
  return scoobyArrivalPoint(g,p);
}

export function scoobyFollowPoint(g,p,pet,preferred) {
  const otherPets = [p.hunterPet,p.ritualPet].filter(a => a && a !== pet);
  const unoccupied = point => otherPets.every(a => !(Math.hypot(a.x-point.x,a.y-point.y) < 24));
  const clear = point => unoccupied(point) && clearScoobyPoint(g,p,point);
  if (clear(preferred)) return preferred;
  const dx = preferred.x - p.x, dy = preferred.y - p.y;
  const angle = Math.atan2(dy,dx), radius = Math.hypot(dx,dy);
  let best = null, bestDistance = Infinity;
  // Stay beside the hero even when a rock occupies the usual trailing spot.
  for (let turn = 1; turn < 8; turn++) {
    const a = angle + turn * Math.PI / 4;
    const point = {x:p.x + Math.cos(a) * radius,y:p.y + Math.sin(a) * radius};
    const distance = Math.hypot(point.x-pet.x,point.y-pet.y);
    if (distance < bestDistance && clear(point)) {
      best = point;
      bestDistance = distance;
    }
  }
  const onDeck = p.trainDeck && unoccupied(p) && !g.blocked(p.x,p.y,8,false,true,false,0);
  return best || (onDeck || clear(p) ? p : pet);
}

function summon(g,p,point) {
  const maxHp = 100;
  return p.scoobyPet = {
    kind:'scooby_doo', name:'Scooby-Doo', owner:p.id, ownerProfileId:p.profileId,
    id:g.nextId++, ...point, maxHp, hp:bond(p).hp ?? maxHp, damage:16, speed:150,
    hunterPet:true, faction:'ally', faceX:p.faceX ?? 0, faceY:p.faceY ?? 1,
    step:0, state:'idle', swimming:!!p.swimming, underBridge:!!p.underBridge,
    cooldown:0, equipment:{}, inventory:[],snackBuffs:bond(p).snackBuffs,
  };
}

function isRidingMysteryMachine(g,p) {
  return !!p.vehicleId && (g.relicHovercars||[]).some(v=>v.id===p.vehicleId&&v.carryItem==='mystery_machine_key'&&
    (v.occupiedBy===p.id||Object.values(v.seats||{}).includes(p.id)));
}

// Retain the real companion for the van's window art, but remove it from
// all world-companion lists and AI until a safe dismount is possible.
export function boardMysteryMachineScooby(g,p) {
  if(!scoobyIsSummoned(p))return;
  const pet=ownedScoobyActor(p)||summon(g,p,{x:p.x,y:p.y});
  if(!pet.mysteryMachineAboard)orders.delete(p);
  Object.assign(pet,{mysteryMachineAboard:true,x:p.x,y:p.y,moving:false,moveX:0,moveY:0,
    attack:0,animationAction:null,trainRide:null,trainDeck:false,trainGround:0,trainVisualLift:0,
    swimming:false,underBridge:false,jumpHeight:0,jumpVelocity:0,groundHeight:0,pvpTarget:null});
}
export function releaseMysteryMachineScooby(g,p) {
  const pet=ownedScoobyActor(p);
  if(!pet?.mysteryMachineAboard||!scoobyIsSummoned(p))return;
  const point=spawnPoint(g,p);
  if(!point)return; // Retry on the next update; never drop him into a wall.
  Object.assign(pet,point,{moving:false,swimming:!!p.swimming,underBridge:!!p.underBridge,
    ownerX:p.x,ownerY:p.y,ownerIdle:0,faceX:p.faceX,faceY:p.faceY,revive:0});
  delete pet.mysteryMachineAboard;
}
export function ensureScoobyPet(g,p) {
  reconcileScoobyWhistle(g,p);
  if (!scoobyIsSummoned(p)) return null;
  if(isRidingMysteryMachine(g,p)){boardMysteryMachineScooby(g,p);return null;}
  releaseMysteryMachineScooby(g,p);
  const live=ownedScoobyActor(p);
  if(live)return live.mysteryMachineAboard?null:live;
  const riding = p.trainRide && g.trainTest && !g.trainTest.derailed && !g.trainTest.design.activeRoom && p.hp > 0 && !p.room;
  const point = riding ? {} : spawnPoint(g,p);
  return point ? summon(g,p,point) : null;
}

export function dismissScooby(p) {
  const pet = ownedScoobyActor(p);
  if (pet?.hp > 0) bond(p).hp = pet.hp;
  else if (ownsScooby(p)) delete bond(p).hp;
  if (ownsScooby(p)) bond(p).active = false;
  delete p.scoobyPet;
}

export function befriendScooby(g,p) {
  if(ownsScooby(p)||scoobyLikesExplorer(p)||!take(p.inventory,snack))return false;
  (p.npcQuests??={}).scoobyFriendship=true;
  g.persist?.();
  return true;
}

export function recruitScooby(g,p) {
  if (ownsScooby(p)) return false;
  if(summonedSlotOccupied(g,p)){tell(g,p,'Return your active pet before calling Scooby.');return false;}
  const inventory = structuredClone(p.inventory);
  const recovery=p.npcQuests?.lostScoobyWhistle;
  if (!scoobyLikesExplorer(p)&&!take(inventory,snack)) return false;
  if (!inventory.some(item => item?.type === SCOOBY_WHISTLE) && !(recovery&&hasScoobyWhistle(g,p)) && !give(inventory,SCOOBY_WHISTLE)) {
    tell(g,p,'Make room for the Scooby Whistle.');
    return false;
  }
  const point = p.swimming ? null : spawnPoint(g,p);
  if (!point) {
    tell(g,p,'Find clear ground for Scooby to join you.');
    return false;
  }

  p.inventory = inventory;
  (p.npcQuests ??= {}).scoobyPet = {active:true,...(recovery||{})};
  delete p.npcQuests.lostScoobyWhistle;
  delete p.npcQuests.scoobyFriendship;
  const pet = summon(g,p,point);
  pet.heartTime = 3;
  g.onSound?.('heal',pet);
  g.persist?.();
  return true;
}

export function useScoobyWhistle(g,p) {
  if (!ownsScooby(p)) {
    tell(g,p,'Offer Scooby a Scooby Snack by Mystery Inc., then talk to Shaggy.');
    return;
  }
  if (bond(p).active) {
    dismissScooby(p);
    tell(g,p,'Scooby heads off to rest.');
  } else {
    if(summonedSlotOccupied(g,p)){tell(g,p,'Return your active pet before calling Scooby.');return;}
    const point = spawnPoint(g,p);
    if (!point) {
      tell(g,p,'Find clear ground to call Scooby.');
      return;
    }
    bond(p).active = true;
    const pet = summon(g,p,point);
    tell(g,p,'Scooby is following you.');
    g.onSound?.('heal',pet);
  }
  g.persist?.();
}

export function transferPreviewScooby(g,t) {
  let changed = false;
  for (const original of t.returnPlayers) {
    const preview = g.players.find(p => p.id === original.id);
    const learned = preview && bond(preview);
    if (!learned) {
      if(preview&&scoobyLikesExplorer(preview)&&!ownsScooby(original)&&!scoobyLikesExplorer(original)&&take(original.inventory,snack)){
        (original.npcQuests??={}).scoobyFriendship=true;changed=true;
      }
      continue;
    }
    const originalStorage={sharedStash:t.returnWildState?.sharedStash??g.sharedStash};
    const recovering=canRecoverScooby(original)||ownsScooby(original)&&!hasScoobyWhistle(originalStorage,original);
    if (!ownsScooby(original)||recovering) {
      if(!scoobyLikesExplorer(original))take(original.inventory,snack);
      if (!original.inventory.some(item => item?.type === SCOOBY_WHISTLE) && !(recovering&&hasScoobyWhistle(originalStorage,original)) && !give(original.inventory,SCOOBY_WHISTLE)) {
        const quests = original.npcQuests ??= {};
        const deliveries = (quests.train_students ??= {received:{}}).pending ??= [];
        deliveries.push({type:SCOOBY_WHISTLE,qty:1});
      }
    } else if (scoobyIsSummoned(original) === scoobyIsSummoned(preview)) continue;
    (original.npcQuests ??= {}).scoobyPet = {...learned};
    delete original.npcQuests.lostScoobyWhistle;
    delete original.npcQuests.scoobyFriendship;
    delete original.scoobyPet;
    changed = true;
  }
  return changed;
}

