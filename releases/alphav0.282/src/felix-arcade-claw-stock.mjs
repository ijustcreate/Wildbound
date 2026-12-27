// Durable, shared adventure-scoped stock for Felix's Arcade Prize Claw.
// Inventory transfers use the native stack/capacity-aware pickup API only.
import {ITEMS} from './items.mjs';
import {givePickup} from './inventory-containers.mjs';
import {expeditionPlayers} from './expedition-player-layers.mjs';

const VERSION=1,MAX_STOCK=28;
export const CLAW_FRESH_STOCK_COUNT=28;
export const CLAW_SUPPLIES=Object.freeze(['potion','stamina_potion','honeycomb','arrow','empty_jar','fruit','apple','cave_crystal_shard']);
export const CLAW_WEAPONS=Object.freeze(['sword','starter_sword','stick','torch','bow','boomerang','shield','critter_net','cinder_wand']);
const FRESH_WEAPONS=Object.freeze(CLAW_WEAPONS.filter(t=>t!=='torch'));
export const CLAW_JARS=Object.freeze(['caught_frog','caught_dragonfly','caught_marsh_firefly','caught_grave_moth','caught_crypt_beetle','caught_fairy']);
const ESSENCES=Object.freeze(['magic_essence','dark_essence','legendary_essence']);
const CLAW_CHOCOLATE='chocolate_frog';
const ALLOWED=new Set([...CLAW_SUPPLIES,CLAW_CHOCOLATE,...CLAW_WEAPONS,...CLAW_JARS,...ESSENCES].filter(type=>ITEMS[type]));
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
/** The front-left opening is a real excluded part of the prize bed. */
export const CLAW_CHUTE=Object.freeze({left:2,right:20,back:44,front:60,x:11,z:52});
export function clawChuteContains(x,z,radius=0){
 return x<=CLAW_CHUTE.right+radius&&x>=CLAW_CHUTE.left-radius&&z>=CLAW_CHUTE.back-radius&&z<=CLAW_CHUTE.front+radius;
}
export function clawFloorPosition(x,z,radius=0){
 x=clamp(x,7,93);z=clamp(z,6,58);
 // Treat the raised lip as a solid boundary to rolling/sliding prizes.
 if(clawChuteContains(x,z,radius)){
  const right=CLAW_CHUTE.right+radius+.2,back=CLAW_CHUTE.back-radius-.2;
  if(right-x<z-back)x=right;else z=back;
 }
 return {x,z};
}
const validOwner=value=>typeof value==='string'&&value.length>0&&value.length<=180;
const validRun=value=>typeof value==='string'&&/^claw-[a-z0-9-]{1,70}$/i.test(value);
export function clawSlipOutcome(seed,attempt){const roll=clawRandom((seed^Math.imul(attempt,0x9e3779b1))>>>0);if(roll()<.10)return 'top';return roll()<.05?'travel':null;}
export function clawRandom(seed){let s=(Number(seed)||0x7af3391)>>>0;return()=>{s=(s+0x6d2b79f5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
const choose=(r,list)=>list.filter(t=>ALLOWED.has(t))[Math.floor(r()*list.filter(t=>ALLOWED.has(t)).length)]||'potion';
export function clawPrizeDef(type){
 if(type===CLAW_CHOCOLATE)return {kind:'supply',radius:5.1,grip:3.8,mass:.73,size:24,rare:false};
 if(ESSENCES.includes(type))return {kind:'essence',radius:3.8,grip:1.8,mass:.62,size:20,rare:type==='legendary_essence'};
 if(CLAW_WEAPONS.includes(type))return {kind:'weapon',radius:5.8,grip:2.6,mass:1.18,size:29,rare:false};
 if(CLAW_JARS.includes(type))return {kind:'jar',radius:5.1,grip:3.2,mass:.92,size:25,rare:type==='caught_fairy'};
 return {kind:'supply',radius:5.1,grip:3.8,mass:.73,size:24,rare:false}
}
function quantity(type,r){
 if(type==='arrow')return 5;
 if(type==='cave_crystal_shard')return 3+Math.floor(r()*3);
 if(['magic_essence','dark_essence','legendary_essence'].includes(type))return 1;
 if(['potion','stamina_potion','honeycomb','fruit','apple','empty_jar'].includes(type))return 1+(r()<.36?1:0);
 return 1
}
function shuffle(list,r){for(let i=list.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[list[i],list[j]]=[list[j],list[i]]}return list}
export function createClawStock(seed,runId){
 const key=(Number(seed)||1)>>>0,r=clawRandom(key),id=validRun(runId)?runId:'claw-'+key.toString(16);
 // Variety without duplicating the expedition's 28 total prize IDs.
 const weapons=shuffle([...FRESH_WEAPONS],r).slice(0,4),jars=shuffle([...CLAW_JARS],r).slice(0,3);
 const types=['potion','potion','potion','stamina_potion','magic_essence','dark_essence','dark_essence',
   ...weapons,...jars,'fruit','fruit','fruit','apple','arrow','arrow',CLAW_CHOCOLATE,CLAW_CHOCOLATE,'empty_jar','honeycomb','cave_crystal_shard',
   r()<.32?'legendary_essence':choose(r,CLAW_SUPPLIES)].map(t=>ALLOWED.has(t)?t:'potion');
 while(types.length<CLAW_FRESH_STOCK_COUNT)types.push(choose(r,CLAW_SUPPLIES));
 shuffle(types,r);
 // Scatter a loose, varied pile rather than rows of identical spacing. Reserve
 // the physical chute and retain enough clearance for a deliberate lucky grab.
 const entries=[];
 for(let i=0;i<types.length;i++){
  const type=types[i],radius=clawPrizeDef(type).radius,qty=quantity(type,r);
  let best=null,bestScore=-Infinity;
  for(let j=0;j<72;j++){
   const x=8+r()*84,z=8+r()*48;
   if(clawChuteContains(x,z,radius+.8))continue;
   let gap=Infinity;
   for(const p of entries)gap=Math.min(gap,Math.hypot(p.x-x,(p.z-z)*1.16)-radius-clawPrizeDef(p.type).radius);
   // Prefer near-neighbours with irregular air gaps and occasional clusters.
   const score=(gap<.4?-100+gap:Math.max(-30,15-Math.abs(gap-.9)))+r()*2;
   if(score>bestScore){best={x,z};bestScore=score}
   if(!entries.length&&best)break;
  }
  const at=clawFloorPosition(best?.x??50,best?.z??24,radius);
  entries.push({id:'prize-'+i,type,qty,...at,status:'stock'});
 }
 return {version:VERSION,runId:id,seed:key,dropSerial:0,entries}
}
/** Sanitize saved records. A malformed/empty existing record never restocks. */
export function sanitizeClawStock(record){
 if(!record||typeof record!=='object')return null;
 const seed=(Number(record.seed)||1)>>>0,runId=validRun(record.runId)?record.runId:'claw-invalid-'+seed.toString(16),entries=[],seen=new Set();
 for(const p of Array.isArray(record.entries)?record.entries.slice(0,MAX_STOCK):[]){
  if(!p||!/^prize-(?:[0-9]|1[0-9]|2[0-7])$/.test(p.id)||seen.has(p.id)||!ALLOWED.has(p.type))continue;seen.add(p.id);
  const qty=Number(p.qty);if(!Number.isSafeInteger(qty)||qty<=0||qty>5||qty>(ITEMS[p.type]?.stack||1))continue;
  if(!Number.isFinite(p.x)||!Number.isFinite(p.z))continue;
  // Unknown statuses are quarantined, not made collectible.
  let status=['stock','held','claimed'].includes(p.status)?p.status:'claimed';
  if(status==='held'&&!validOwner(p.owner))status='claimed';
  entries.push({id:p.id,type:p.type,qty,x:clamp(p.x,7,93),z:clamp(p.z,6,58),status,...(status!=='stock'&&validOwner(p.owner)?{owner:p.owner}:{})});
 }
 return {version:VERSION,runId,seed,dropSerial:Number.isSafeInteger(record.dropSerial)&&record.dropSerial>=0?Math.min(record.dropSerial,0xffffffff):0,entries}
}
const ownerKey=p=>validOwner(String(p?.profileId??p?.id??''))?String(p.profileId??p.id):null;
const bitFor=entry=>1<<Number(entry.id.slice(6));
const claimMask=(p,record)=>(Number(p?.field?.felixArcadeClawClaims?.[record.runId])||0)>>>0;
const hasReceipt=(p,record,entry)=>!!(claimMask(p,record)&bitFor(entry));
function recordClaim(p,record,entry){
 const ledger=(p.field??={}).felixArcadeClawClaims;
 const map=ledger&&typeof ledger==='object'&&!Array.isArray(ledger)?ledger:{};
 map[record.runId]=(claimMask(p,record)|bitFor(entry))>>>0;
 p.field.felixArcadeClawClaims=map
}
export function reconcileClawClaims(game,record){
 let changed=false;for(const p of expeditionPlayers(game)||[]){
  const mask=claimMask(p,record);if(!mask)continue;
  for(const entry of record.entries)if(entry.status!=='claimed'&&(mask&bitFor(entry))){entry.status='claimed';entry.owner=ownerKey(p)||'';changed=true}
 }
 return changed
}
/** Called exactly once by the fresh Wild Lands constructor; never by restore. */
export function initializeClawStock(game,options={}){
 const t=game?.trainTest;if(!t)return null;
 if(t.felixArcadeClaw)return t.felixArcadeClaw;
 const randomSeed=()=>{try{return globalThis.crypto.getRandomValues(new Uint32Array(1))[0]}catch{return Math.floor(Math.random()*0x100000000)}};
 const seed=Number.isFinite(options.seed)?options.seed>>>0:((Number(game.seed)||0)^randomSeed()^0x5a124bc9)>>>0;
 const runId=options.runId||'claw-'+(Number(game.seed)||0).toString(16)+'-'+seed.toString(16);
 return t.felixArcadeClaw=createClawStock(seed,runId)
}
/** Resumed pre-claw checkpoints lazily get deterministic legacy stock once.
 * Never draw a new random stock merely for rerender/reopen/restore. */
export function ensureClawStock(game,{seed}={}){
 const t=game?.trainTest;if(!t)return null;
 if(!t.felixArcadeClaw){const oldSeed=Number.isFinite(seed)?seed>>>0:((Number(game.seed)||1)^0x71fa239d)>>>0;
  t.felixArcadeClaw=createClawStock(oldSeed,'claw-legacy-'+(Number(game.seed)||0).toString(16)+'-'+oldSeed.toString(16));game.persist?.()
 }else if(t.felixArcadeClaw.version!==VERSION)t.felixArcadeClaw=sanitizeClawStock(t.felixArcadeClaw)||{version:VERSION,runId:'claw-invalid',seed:1,entries:[]};
 const stock=t.felixArcadeClaw;if(reconcileClawClaims(game,stock))game.persist?.();return stock
}
function eligible(game,p){
 return !!p&&p.hp>0&&p.fate!=='ghost'&&!p.spectator&&!p.controlMainLoadout&&!p.device?.startsWith('net:')&&Array.isArray(p.inventory)&&expeditionPlayers(game).includes(p)
}
/** Chute arrival is an inventory-independent, durable owner reservation.
 * Closing or reloading after arrival keeps the prize in the owner's tray. */
export function reserveClawPrize(game,p,record,id){
 if(!game||game.trainTest?.felixArcadeClaw!==record)return {ok:false,reason:'stale'};
 const item=record.entries.find(x=>x.id===id),owner=ownerKey(p);
 if(!item||!owner||!eligible(game,p))return {ok:false,reason:'unavailable'};
 reconcileClawClaims(game,record);
 if(item.status==='claimed'||hasReceipt(p,record,item))return {ok:false,reason:'claimed'};
 if(item.status==='held')return {ok:false,reason:item.owner===owner?'held':'other-owner'};
 item.status='held';item.owner=owner;game.persist?.();
 return {ok:true,item:{type:item.type,qty:item.qty},owner};
}
/** Inventory award occurs only at explicit collection (legacy direct award API remains).
 * Grant and claim ID are synchronous, followed by native session/profile save.
 * The reserved/claimed state cannot be reset by cabinet restart/close. */
export function awardClawPrize(game,p,record,id){
 if(!game||game.trainTest?.felixArcadeClaw!==record)return {ok:false,reason:'stale'};
 const item=record.entries.find(x=>x.id===id),owner=ownerKey(p);
 if(!item||!owner||!eligible(game,p))return {ok:false,reason:'unavailable'};
 reconcileClawClaims(game,record);
 if(item.status==='claimed'||hasReceipt(p,record,item))return {ok:false,reason:'claimed'};
 if(item.status==='held'&&item.owner!==owner)return {ok:false,reason:'other-owner'};
 const reward={type:item.type,qty:item.qty};
 if(item.type.startsWith('caught_'))reward.captureContainer='empty_jar';
 if(!givePickup(p,reward)){item.status='held';item.owner=owner;game.persist?.();return {ok:false,reason:'full',item:{...reward},owner}}
 item.status='claimed';item.owner=owner;recordClaim(p,record,item);
 game.uiRevision=(game.uiRevision||0)+1;game.onSound?.('loot',p);game.persist?.();
 return {ok:true,item:{...reward},owner}
}
/** Only the original winner can claim an overflow prize. Failure leaves it held. */
export function claimHeldClawPrize(game,p,record){
 const owner=ownerKey(p),held=record?.entries?.find(x=>x.status==='held'&&x.owner===owner);
 if(!held)return {ok:false,reason:'none'};return awardClawPrize(game,p,record,held.id)
}
export const clawOwnerKey=ownerKey;

