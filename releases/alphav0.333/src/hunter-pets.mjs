import {pointCompanionOrder,clearPointCompanionOrder} from './point-click-companion-orders.mjs';
import {trainCombatSheltered} from './train-combat-shelter.mjs';
import {damageDebug,traceCircle} from './damage-range-debug.mjs';
import {hasSetSkill,take} from './items.mjs';
import {creatures} from './definitions.mjs';
import {navigateEnemy,clearShot,collisionOffset} from './navigation.mjs';
import {tickJump} from './jumping.mjs';
import {damageEnemy} from './enemy-damage.mjs';
import {nearbyRoost,moveBatToRoost} from './bat-roost.mjs';
import {companionMovement} from './companion-locomotion.mjs';
import {controlledUnit} from './controlled-unit.mjs';
import {BIRD_CAGES,STATION_OWL,emporiumOwlVariant} from './owl-emporium.mjs';
import {waterAt} from './environment.mjs';
import {activeScoobyPet,dismissScooby,ensureScoobyPet,ownsScooby,hasScoobyWhistle,useScoobyWhistle,scoobyArrivalPoint,scoobyFollowPoint,scoobyIsSummoned,scoobyOrderTarget,scoobySnackDamage,tickScoobySnackSparkles} from './scooby-pet.mjs';
import {samePirateCombatFloor} from './pirate-combat-floor.mjs';
import {scoobyShaggyReunion} from './mystery-inc.mjs';
import {updateSwimSurface} from './swimming.mjs';
import {hasCharmedFollower,companionSlotOccupied} from './pet-limits.mjs';
import {recallCompanion,tickPetRoster} from './pet-roster.mjs';

export const TAMABLE_KINDS=['lion','wolf','bat','panther','tiger'];
export const ADOPTABLE_SPIDER_KINDS=['spider','tarantula','jumping_spider'];
const petKinds=new Set([...TAMABLE_KINDS,...ADOPTABLE_SPIDER_KINDS,'great_owl','graveyard_cat','beholder']);
export const playerHunterPets=p=>[p.hunterPet,p.ritualPet,activeScoobyPet(p)].filter(Boolean);
export const hunterPets=g=>g.players.filter(p=>!p.room).flatMap(playerHunterPets);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function petRecord(pet){
 if(!pet||!petKinds.has(pet.kind))return null;
 const record=Object.fromEntries(['kind','name','collar','hp','maxHp','damage','speed','downedRemaining','runeboundCat','voidFamiliar','ownerProfileId'].map(k=>[k,pet[k]]));
 for(const key of ['owlVariant','spiritGhost','ghost'])if(pet[key])record[key]=pet[key];
 if(pet.inventory?.some(Boolean))record.inventory=structuredClone(pet.inventory);
 if(Object.values(pet.equipment||{}).some(Boolean))record.equipment={...pet.equipment};
 if(Object.keys(pet.equipmentSockets||{}).length)record.equipmentSockets=structuredClone(pet.equipmentSockets);
 return record;
}
export function restoreHunterPet(record){
 if(!record||!petKinds.has(record.kind))return null;
 const owl=record.kind==='great_owl'?emporiumOwlVariant(record.owlVariant):null;
 if(record.kind==='great_owl'&&!owl)return null;
 const cfg=creatures[record.kind]?.stats||{};
 const maxHp=Math.max(100,Math.round((cfg.hp||60)*1.5));
 return {kind:record.kind,name:String(record.name||owl?.name||record.kind).slice(0,24),collar:/^#[0-9a-f]{6}$/i.test(record.collar)?record.collar:'#77bc87',
  maxHp,hp:Math.max(0,Math.min(maxHp,Number.isFinite(record.hp)?record.hp:maxHp)),damage:Math.max(16,Math.round((cfg.damage||10)*1.4)),speed:Math.max(145,(cfg.speed||80)*1.2),
  downedRemaining:record.hp<=0?Math.max(0,Math.min(60,record.downedRemaining??60)):undefined,
  hunterPet:true,faction:'ally',equipment:{...record.equipment},inventory:structuredClone(record.inventory||[]),
  ...(record.equipmentSockets?{equipmentSockets:structuredClone(record.equipmentSockets)}:{}),
  ...(record.spiritGhost?{spiritGhost:true,ghost:!!record.ghost}:{}),...(record.runeboundCat?{runeboundCat:true}:{}),...(record.voidFamiliar?{voidFamiliar:true}:{}),state:'idle',step:0,faceX:0,faceY:1,cooldown:0,
  ...(owl?{owlVariant:owl.variant,owlHeight:0,owlPhase:'perch',owlPhaseTime:0}:{})};
}

export function newEmporiumHunterPet(type,collar){
 const owl=Object.hasOwn(BIRD_CAGES,type)?BIRD_CAGES[type]:null;
 return owl?restoreHunterPet({kind:'great_owl',owlVariant:owl.variant,name:owl.name,collar}):null;
}

export function companionReserve(p){return p.npcQuests?.owl_emporium?.companions||[];}

function reserveList(p){
 p.npcQuests??={};
 return (p.npcQuests.owl_emporium??={}).companions??=[];
}

export function ownsCompanionVariant(p,variant){
 return p.hunterPet?.owlVariant===variant||companionReserve(p).some(pet=>pet.owlVariant===variant);
}

export function activateHunterCompanion(p,pet){
 const active=petRecord(p.hunterPet);
 if(active)reserveList(p).push(active);
 if(p.npcQuests?.scoobyPet?.active)dismissScooby(p);
 p.hunterPet=pet;
}

export function companionRoster(p){
 return {active:petRecord(p.hunterPet),companions:structuredClone(companionReserve(p))};
}

export function recordPreviewCompanions(g,p){
 const t=g.trainTest;
 if(!t||t.persistent)return;
 const receipt=((t.alleyPurchases??={})[p.id]??={spent:0,gold:0,items:[],delta:{}});
 receipt.owlRoster=companionRoster(p);
 return receipt;
}

export function transferPreviewCompanions(original,preview,receipt){
 const roster=receipt?.owlRoster;
 if(!roster)return;
 const live=companionRoster(preview),all=[live.active,...live.companions].filter(Boolean);
 const updated=record=>record&&(all.find(pet=>pet.kind===record.kind&&pet.owlVariant===record.owlVariant)||record);
 original.hunterPet=restoreHunterPet(updated(roster.active));
 if(original.hunterPet&&original.npcQuests?.scoobyPet?.active)dismissScooby(original);
 const reserve=reserveList(original);
 reserve.splice(0,reserve.length,...roster.companions.map(updated));
}

export function switchHunterCompanion(g,p,index){
 const reserve=companionReserve(p),pet=Number.isInteger(index)?restoreHunterPet(reserve[index]):null;
 if(!pet||p.controlledFollowerId||p.hp<=0)return false;
 reserve.splice(index,1);
 activateHunterCompanion(p,pet);
 recordPreviewCompanions(g,p);
 g.uiRevision=(g.uiRevision||0)+1;
 g.persist?.();
 return true;
}

export function dismissHunterCompanion(g,p){
 if(p.controlledFollowerId||p.hp<=0)return false;
 const active=petRecord(p.hunterPet);
 if(active){reserveList(p).push(active);p.hunterPet=null;}
 else if(p.npcQuests?.scoobyPet?.active)dismissScooby(p);
 else return false;
 recordPreviewCompanions(g,p);g.uiRevision=(g.uiRevision||0)+1;g.persist?.();return true;
}
export function switchToScoobyCompanion(g,p){
 if(!ownsScooby(p)||!hasScoobyWhistle(g,p)||p.controlledFollowerId||p.hp<=0)return false;
 if(!p.hunterPet&&p.npcQuests.scoobyPet.active)return true;
 const old=p.hunterPet,record=petRecord(old),reserve=reserveList(p);if(record)reserve.push(record);p.hunterPet=null;
 if(p.npcQuests.scoobyPet.active)dismissScooby(p);
 useScoobyWhistle(g,p);
 if(!p.npcQuests.scoobyPet.active){p.hunterPet=old;if(record)reserve.pop();return false;}
 recordPreviewCompanions(g,p);g.uiRevision=(g.uiRevision||0)+1;g.persist?.();return true;
}
export function ownStationOwl(p,{name,activate=true}={}){
 if(ownsCompanionVariant(p,STATION_OWL.variant))return false;
 const pet=restoreHunterPet({kind:'great_owl',owlVariant:STATION_OWL.variant,name:name&&name!=='Snowy Owl'?name:STATION_OWL.name,collar:p.color});
 if(activate&&!companionSlotOccupied(p))p.hunterPet=pet;
 else reserveList(p).push(petRecord(pet));
 return true;
}
export function migrateStationOwl(p){
 if(p.hunterPet&&p.npcQuests?.scoobyPet?.active)dismissScooby(p);
 const legacy=p.npcQuests?.snowy_owl;
 if(!legacy?.active)return false;
 ownStationOwl(p,{name:legacy.name});
 // Idempotent: the old actor is no longer spawned, the owned menu record
 // and any deliberately selected primary companion stay intact.
 legacy.active=false;legacy.migrated=true;
 return true;
}
export function migrateEmporiumOwl(p){
 const legacy=p.npcQuests?.owl_emporium;
 if(!legacy?.active)return false;
 const pet=newEmporiumHunterPet(legacy.active,p.color);
 if(!pet)return false;
 if(!ownsCompanionVariant(p,pet.owlVariant)){
  if(!Array.isArray(p.inventory)||!take(p.inventory,legacy.active))return false;
  if(companionSlotOccupied(p))reserveList(p).push(petRecord(pet));
  else p.hunterPet=pet;
 }
 delete legacy.active;
 return true;
}
export function nearestTamable(g,p){
 const spirit=(g.ghosts||[]).filter(a=>a.ritualTiger&&a.wildTiger&&a.hp>0&&((p.room&&a.room===p.room)?Math.hypot(a.roomX-p.roomX,a.roomY-p.roomY):(!p.room&&!a.room?distance(a,p):Infinity))<=90).sort((a,b)=>((p.room&&a.room===p.room)?Math.hypot(a.roomX-p.roomX,a.roomY-p.roomY):distance(a,p))-((p.room&&b.room===p.room)?Math.hypot(b.roomX-p.roomX,b.roomY-p.roomY):distance(b,p)))[0];
 const animal=p.room?null:g.enemies.filter(e=>e.hp>0&&!e.defeated&&!e.guildEndless&&creatures[e.kind]?.tamable&&distance(e,p)<=90&&clearShot(g,p,e)).sort((a,b)=>distance(a,p)-distance(b,p))[0];
 return spirit&&(!animal||((p.room&&spirit.room===p.room)?Math.hypot(spirit.roomX-p.roomX,spirit.roomY-p.roomY):distance(spirit,p))<distance(animal,p))?spirit:animal;
}
export function tamePet(g,p,target=nearestTamable(g,p)){
 if(!hasSetSkill(p,'tame_pet')){g.message('Equip all five Ranger pieces to use Tame.');return false;}
 if(p.hp<=0)return false;
 if(companionSlotOccupied(p)){g.message('This hero already has an active pet.');return false;}
 if(target?.ritualTiger&&target.wildTiger&&g.ghosts?.includes(target)){
  const d=p.room&&target.room===p.room?Math.hypot(target.roomX-p.roomX,target.roomY-p.roomY):!p.room&&!target.room?distance(p,target):Infinity;
  if(d>90){g.message('Get closer to the ghost tiger to tame it.');return false;}
  const pet=restoreHunterPet({kind:'tiger',name:'Ghost Tiger',collar:p.color});
  Object.assign(pet,{id:g.nextId++,owner:p.id,x:target.x,y:target.y,hp:pet.maxHp,spiritGhost:true,ghost:true,room:target.room,roomX:target.roomX,roomY:target.roomY});
  g.ghosts=g.ghosts.filter(a=>a!==target);p.hunterPet=pet;g.message('The ghost tiger accepts your call and becomes your companion.');g.onSound('magic',pet);g.persist();return true;
 }
 if(p.room)return false;
 if(!target||target.guildEndless||!g.enemies.includes(target)||!creatures[target.kind]?.tamable||target.hp<=0||distance(p,target)>90||!clearShot(g,p,target)){g.message('Approach a living lion, wolf, bat, panther, or tiger to tame it.');return false;}
 const pet=restoreHunterPet({kind:target.kind,name:target.kind[0].toUpperCase()+target.kind.slice(1),collar:p.color});
 Object.assign(pet,{id:g.nextId++,owner:p.id,x:target.x,y:target.y,hp:pet.maxHp});
 p.hunterPet=pet;g.enemies=g.enemies.filter(e=>e!==target);
 // Transfer embedded arrows without awarding a kill or any loot.
 for(const arrow of g.arrows||[])if(arrow.enemy===target.id)arrow.remove=true;
 g.message(`${pet.name} is your companion. Use Companion care to name and feed it.`);g.onSound('heal',pet);g.persist();return true;
}
export function renamePet(g,p,name,collar){
 if(!p.hunterPet)return false;
 const clean=String(name).trim().replace(/[\x00-\x1f]/g,'').slice(0,24);if(!clean)return false;
 p.hunterPet.name=clean;
 if(/^#[0-9a-f]{6}$/i.test(collar))p.hunterPet.collar=collar;
 g.persist();return true;
}
export function feedPet(g,p){
 const pet=p.hunterPet;if(!pet||pet.hp<=0||p.hp<=0||distance(p,pet)>80)return false;
 const food=pet.kind==='bat'?'fruit':'meat';
 if(!(g.onPetFeed?g.onPetFeed(p,food):take(p.inventory,food))){g.message(`${pet.name} needs ${food}${food==='fruit'?' bait':''}.`);return false;}
 pet.hp=Math.min(pet.maxHp,pet.hp+pet.maxHp*.35);pet.heartTime=2;
 g.effects.push({x:pet.x,y:pet.y-35,text:'♥',color:'#ff9eaf',life:2});g.onSound('heal',pet);g.persist();return true;
}
export function petPvPEvent(g,victim,source){
 if(!g.pvp||victim.hunterPet===true||source?.hunterPet===true)return;
 const attacker=g.players.find(p=>p===source||p.id===source?.owner);
 if(!attacker||attacker===victim||!g.players.includes(victim))return;
 if(victim.hunterPet)victim.hunterPet.pvpTarget=attacker.id;
 if(attacker.hunterPet)attacker.hunterPet.pvpTarget=victim.id;
}
export function hurtPet(g,pet,amount){
 if(pet.hp<=0||pet.invuln>0)return;
 pet.hp=Math.max(0,pet.hp-Math.max(1,amount));pet.invuln=.5;pet.hit=.2;pet.lastFight=g.time;
 if(!pet.hp){pet.moving=false;pet.animationAction=null;pet.roostHeight=0;pet.revive=0;pet.downedRemaining=60;g.message(`${pet.name} is down! Hold Interact nearby within 60 seconds to revive.`);g.persist();}
}
function placeNearOwner(g,p,pet){
 if(pet.kind==='scooby_doo'){
  const point=scoobyArrivalPoint(g,p);
  if(point)Object.assign(pet,point,{swimming:!!p.swimming,underBridge:!!p.underBridge,
   trainDeck:false,groundHeight:0,jumpHeight:0,jumpVelocity:0});
  return;
 }
 for(let n=0;n<16;n++){const a=n*Math.PI/8,x=p.x+Math.cos(a)*35,y=p.y+Math.sin(a)*35;
  if(!g.blocked(x,y,8,pet.kind==='bat'||pet.kind==='beholder'||!!pet.owlVariant,false,false,collisionOffset(g,pet))){pet.x=x;pet.y=y;return;}}
 pet.x=p.x;pet.y=p.y;
}
export function tickOwlPose(g,p,pet,dt){
 const surface=waterAt(g,pet.x,pet.y);
 const overWater=['water','shallow','floodbridge'].includes(surface);
 const attacking=pet.hp>0&&pet.attack>0;
 const flying=pet.hp>0&&(attacking||pet.moving||overWater||p.broomMount);
 const target=attacking?7:flying?(pet.trainRide?8:28):0;
 const height=pet.owlHeight||0,rate=target>height?72:80;
 pet.owlHeight=height+Math.max(-rate*dt,Math.min(rate*dt,target-height));
 const phase=attacking?'attack':flying?(height<10?'takeoff':'fly'):pet.owlHeight>0?'landing':'perch';
 pet.owlPhaseTime=phase===pet.owlPhase?(pet.owlPhaseTime||0)+dt:0;
 pet.owlPhase=phase;
}

function scoobyCombatStep(g,pet,distanceToTarget,dt){
 const {faceX,faceY}=pet;
 if(distanceToTarget<22){
  const back=Math.min(22-distanceToTarget,50*dt);
  g.moveActor(pet,-faceX*back,-faceY*back);
  return;
 }
 const side=pet.strafeSide??1;
 const forward=Math.max(-26,Math.min(26,(distanceToTarget-29)*5))*dt;
 const lateral=58*dt*side;
 if(g.moveActor(pet,faceX*forward-faceY*lateral,faceY*forward+faceX*lateral)<Math.abs(lateral)*.3){
  pet.strafeSide=-side;
 }
}
export function tickHunterPets(g,dt,inputs={},followTrain,updateWater=updateSwimSurface){
 tickPetRoster(g);
 tickRitualPets(g,dt,followTrain);
 for(const p of g.players)for(const pet of [p.hunterPet,ensureScoobyPet(g,p)]){
  if(!pet)continue;
  if(p.vehicleId&&p.vehicleId===g.trainTest?.voidSkiff?.id){Object.assign(pet,{skiffAboard:true,x:p.x,y:p.y});continue;}
  delete pet.skiffAboard;
  const scooby=pet.kind==='scooby_doo';
  const flies=pet.kind==='bat'||pet.kind==='beholder'||!!pet.owlVariant;
  pet.hunterPet=true;pet.owner=p.id;pet.id??=g.nextId++;pet.equipment??={};pet.inventory??=[];
  if(scooby)tickScoobySnackSparkles(g,pet);
  for(const timer of ['invuln','hit','cooldown','heartTime'])pet[timer]=Math.max(0,(pet[timer]||0)-dt);
  if(controlledUnit(g,p)===pet){pet.pvpTarget=null;continue;}
  const inRailway=followTrain?.(p,pet);
  if(!inRailway&&(!Number.isFinite(pet.x)||!Number.isFinite(pet.y)))placeNearOwner(g,p,pet);
  const finish=inRailway?null:companionMovement(pet,dt);
  let scoobyAim;
  try{
  pet.attack=Math.max(0,(pet.attack||0)-dt);
  if(pet.hp<=0){
   pet.downedRemaining=Math.max(0,(pet.downedRemaining??60)-dt);
   if(pet.downedRemaining===0){
    if(pet.owlVariant==='parrot'){
     p.npcQuests??={};
     (p.npcQuests.owl_emporium??={}).lostParrot={name:pet.name,collar:pet.collar};
    }
    const recall=pet.owlVariant==='parrot'?'Use the Parrot Cage to call it back.':
     pet.owlVariant?'Eeylops can help you adopt another owl.':scooby?'Use the Scooby Whistle to call him back.':'Equip the Ranger set to tame a new companion.';
    g.message(`${pet.name} was lost. ${recall}`);
    if(scooby)dismissScooby(p);
    else p.hunterPet=null;
    g.persist();continue;
   }
   pet.animationAction=null;pet.moving=false;
   const helper=!pet.trainPetHop&&g.players.find(q=>q.hp>0&&!q.room&&q.trainRide?.car===pet.trainRide?.car&&distance(q,pet)<55&&inputs[q.device]?.interact&&!q.ui);
   pet.revive=helper?(pet.revive||0)+dt:Math.max(0,(pet.revive||0)-dt);
   if(helper)helper.reviveAnimation=.15;
   if(pet.revive>=1.6){pet.hp=Math.ceil(pet.maxHp*.4);pet.downedRemaining=undefined;pet.revive=0;pet.invuln=2;pet.heartTime=2;g.onSound('heal',pet);g.persist();}
   continue;
  }
  if(inRailway){if((g.time||0)-(pet.lastFight??-10)>5)pet.hp=Math.min(pet.maxHp,pet.hp+pet.maxHp*.01*dt);continue;}
  if(p.room){if(pet.spiritGhost&&p.room==='temple-upper'){const tx=p.roomX-(p.faceX||0)*25,ty=p.roomY-(p.faceY||1)*10,dx=tx-(pet.roomX??tx),dy=ty-(pet.roomY??ty),d=Math.hypot(dx,dy)||1;pet.room=p.room;pet.moving=d>4;if(pet.moving){pet.roomX+=(dx/d)*Math.min(d,pet.speed*dt);pet.roomY+=(dy/d)*Math.min(d,pet.speed*dt);}}pet.moving=pet.spiritGhost?pet.moving:false;pet.pvpTarget=null;continue;}
  const moved=pet.ownerX===undefined?0:Math.hypot(p.x-pet.ownerX,p.y-pet.ownerY);
  pet.ownerIdle=moved>.1||p.attack>0||p.charge>0?0:(pet.ownerIdle||0)+dt;pet.ownerX=p.x;pet.ownerY=p.y;
  recallCompanion(g,p,pet);
  const swimStart=scooby&&g.trainTest?{x:pet.x,y:pet.y}:null;
  const rival=g.players.find(q=>q.id===pet.pvpTarget);
  if(!g.pvp||!rival||rival.hp<=0||rival.room||distance(p,rival)>220||p.hp<=0)pet.pvpTarget=null;
  const hostile=g.enemies.filter(e=>e.hp>0&&!e.smokeMonsterRole&&(!scooby||!e.defeated&&samePirateCombatFloor(p,e)&&samePirateCombatFloor(pet,e))&&!e.practiceTarget&&e.faction!=='ally'&&e.faction!=='neutral'&&creatures[e.kind]?.faction!=='neutral'&&distance(p,e)<180);
  const pointOrder=pointCompanionOrder(g,p,pet);
  const target=p.hp>0&&!trainCombatSheltered(g,p)?(pointOrder?.kind==='attack'?hostile.find(a=>a===pointOrder.enemy):pet.pvpTarget?rival:hostile.sort((a,b)=>distance(pet,a)-distance(pet,b))[0]):null;
  pet.animationAction=null;pet.roostHeight=0;pet.moving=false;
  const order=scooby&&scoobyOrderTarget(g,p,pet,()=>!p.swimming&&!pet.swimming&&clearShot(g,pet,p));
  if(pointOrder?.kind==='move'){
   const d=distance(pet,pointOrder.goal);if(d>9)navigateEnemy(g,pet,pointOrder.goal,dt*Math.min(1,d/18));else clearPointCompanionOrder(pet);
  }else if(order){
   const d=distance(pet,order);
   if(d>7)navigateEnemy(g,pet,order,dt*Math.min(1,d/18));
   else{pet.faceX=p.x-pet.x;pet.faceY=p.y-pet.y;pet.animationAction=pet.snackChewUntil>g.time?'bite':'sit';}
  }else if(scooby&&pet.snackChewUntil>g.time){
   pet.animationAction='bite';
  }else if(target&&distance(pet,p)<220){
   pet.lastFight=g.time;pet.ownerIdle=0;
   const d=distance(pet,target);
   if(d>0){pet.faceX=(target.x-pet.x)/d;pet.faceY=(target.y-pet.y)/d;}
   else if(!pet.faceX&&!pet.faceY)pet.faceY=1;
   if(scooby)scoobyAim=target;
   const scoobyInReach=scooby&&d<=38&&clearShot(g,pet,target);
   if(!scoobyInReach&&(d>28||scooby)){if(flies)g.moveActor(pet,pet.faceX*pet.speed*dt,pet.faceY*pet.speed*dt,true);else navigateEnemy(g,pet,target,dt);}
   if(d<42&&pet.cooldown===0&&(scoobyInReach||clearShot(g,pet,target))){
    if(damageDebug.player)traceCircle(g,'player',pet.x,pet.y,42,'Pet attack',pet);
    const damage=scooby?scoobySnackDamage(pet,g.time):pet.damage;
    if(g.players.includes(target))g.hurt(target,damage,pet);
    else {damageEnemy(target,damage);target.killedBy=p.id;target.aggro=true;}
    pet.cooldown=.85;pet.attack=.34;pet.animationAction=pet.owlVariant?'swoop':pet.kind==='bat'?'dive':'bite';g.onSound('hit',target);
    if(scooby)pet.strafeSide=-(pet.strafeSide??1);
   }else if(scoobyInReach&&!(pet.attack>0))scoobyCombatStep(g,pet,d,dt);
  }else{
   if((g.time||0)-(pet.lastFight??-10)>5)pet.hp=Math.min(pet.maxHp,pet.hp+pet.maxHp*.01*dt);
   const idle=pet.ownerIdle>=30,face=Math.hypot(p.faceX||0,p.faceY||0)||1,fx=(p.faceX||0)/face,fy=(p.faceY??1)/face;
   const behind=idle?24:42;
   const trail=pet.kind==='bat'?{x:p.x-fx*18+12,y:p.y-fy*18}:{x:p.x-fx*behind+fy*20,y:p.y-fy*behind-fx*20};
   const reunion=scooby?scoobyShaggyReunion(g,p,pet):null;
   const spot=reunion?.point||(scooby?scoobyFollowPoint(g,p,pet,trail):trail);
   if(pet.kind==='bat'&&idle){
    pet.roostScan=(pet.roostScan||0)-dt;
    if(pet.roostScan<=0){pet.roostPoint=nearbyRoost(g,p,120);pet.roostScan=.5;}
    if(pet.roostPoint){moveBatToRoost(g,pet,pet.roostPoint,dt);continue;}
   }
   const d=distance(pet,spot);
   if(d>7){
    if(flies){pet.faceX=(spot.x-pet.x)/d;pet.faceY=(spot.y-pet.y)/d;g.moveActor(pet,pet.faceX*Math.min(d,pet.speed*dt),pet.faceY*Math.min(d,pet.speed*dt),true);}
    else navigateEnemy(g,pet,spot,dt*Math.min(1,d/28));
   }else{const faceTarget=reunion?.shaggy||p;pet.faceX=faceTarget.x-pet.x;pet.faceY=faceTarget.y-pet.y;pet.animationAction=reunion?.greeted?'wag':idle&&pet.kind!=='bat'?'sit':null;}
   pet.happyClock=(pet.happyClock||0)+dt;
   if(pet.happyClock>=9){pet.happyClock=0;g.effects.push({x:pet.x,y:pet.y-36,text:'☺',color:'#ffe9a1',life:1.5});}
  }
  if(!flies)tickJump(pet,dt,g,collisionOffset(g,pet));
  if(scooby)updateWater(g,pet,swimStart);
  }finally{
   finish?.();
   if(scooby){
    pet.moveX=pet.moving?pet.faceX:0;
    pet.moveY=pet.moving?pet.faceY:0;
    if(scoobyAim){
     const dx=scoobyAim.x-pet.x,dy=scoobyAim.y-pet.y,d=Math.hypot(dx,dy);
     if(d>0){pet.faceX=dx/d;pet.faceY=dy/d;}
    }
   }
   if(pet.owlVariant&&!p.room&&Number.isFinite(pet.x))tickOwlPose(g,p,pet,dt);
  }
 }
}
export function tickRitualPets(g,dt,followTrain){
 for(const p of g.players){
  const equipment=p.controlMainLoadout?.equipment||p.equipment;
  if(![equipment?.hand1,equipment?.hand2].includes('ritual_dagger')||p.hp<=0){delete p.ritualPet;continue;}
  if(!p.ritualPet&&hasCharmedFollower(g,p))continue;
  const pet=p.ritualPet??=Object.assign(restoreHunterPet({kind:'tiger',name:'Ghost Tiger',collar:p.color}),{id:g.nextId++,owner:p.id,spiritGhost:true,ritualPet:true,...(p.trainRide?{}:{x:p.x,y:p.y})});
  if(p.vehicleId&&p.vehicleId===g.trainTest?.voidSkiff?.id){Object.assign(pet,{skiffAboard:true,x:p.x,y:p.y});continue;}
  delete pet.skiffAboard;
  if(controlledUnit(g,p)===pet)continue;
  const inRailway=followTrain?.(p,pet);
  const finish=inRailway?null:companionMovement(pet,dt);
  try{
  pet.attack=Math.max(0,(pet.attack||0)-dt);pet.cooldown=Math.max(0,(pet.cooldown||0)-dt);
  pet.room=p.room||null;
  if(inRailway)continue;
  if(p.room){
   pet.roomX=p.roomX+24;pet.roomY=p.roomY+10;pet.faceX=p.faceX;pet.faceY=p.faceY;pet.moving=!!p.roomMoving;pet.step=(pet.step||0)+(pet.moving?dt*12:0);
   const foe=(g.ghosts||[]).find(a=>(a.wildTiger||a.rainwright)&&a.hp>0&&a.room===p.room&&(a.killedBy===p.id||a.attack>0)&&Math.hypot(a.roomX-p.roomX,a.roomY-p.roomY)<80);
   if(foe&&pet.cooldown<=0){damageEnemy(foe,pet.damage,'spectral');pet.attack=.34;pet.cooldown=.85;}
   pet.state='hunt';pet.animationAction=pet.attack>0?'bite':null;continue;
  }
  recallCompanion(g,p,pet,{range:240});
  const target=g.enemies.filter(e=>!trainCombatSheltered(g,p)&&e.hp>0&&!e.smokeMonsterRole&&!e.defeated&&e.faction!=='ally'&&e.faction!=='neutral'&&distance(p,e)<200&&(e.killedBy===p.id||e.id===p.ritualAttackerId)).sort((a,b)=>distance(pet,a)-distance(pet,b))[0];
  const grouped=p.hunterPet||scoobyIsSummoned(p),fx=p.faceX??0,fy=p.faceY??1,facing=Math.hypot(fx,fy)||1;
  const trail=grouped?{x:p.x-fx*80/facing,y:p.y-fy*80/facing}:{x:p.x-(p.faceX||0)*40,y:p.y-(p.faceY||1)*40};
  const goal=target||trail,d=distance(pet,goal)||1;
  pet.moving=false;pet.faceX=(goal.x-pet.x)/d;pet.faceY=(goal.y-pet.y)/d;
  if(d>(target?30:8))navigateEnemy(g,pet,goal,dt);
  if(target&&d<45&&pet.cooldown<=0&&clearShot(g,pet,target)){if(damageDebug.player)traceCircle(g,'player',pet.x,pet.y,45,'Summoned pet attack',pet);damageEnemy(target,pet.damage,'spectral');target.killedBy=p.id;pet.attack=.34;pet.cooldown=.85;g.onSound('hit',target);}
  pet.state='hunt';pet.timer=pet.attack;pet.animationAction=pet.attack>0?'bite':null;
  }finally{finish?.();}
 }
}
