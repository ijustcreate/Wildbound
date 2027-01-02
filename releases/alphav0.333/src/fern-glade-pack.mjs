import {spawnBoardCardActor} from './wild-biome-spawns.mjs';
import {startNightEvent} from './night-enemies.mjs';
import {startWolfHowl,WOLF_HOWL_SECONDS} from './wolf-howl-state.mjs';
import {creatureCue} from './sound-bank.mjs';
import {boardDisplacementProtected} from './board-displacement-tutorial.mjs';
import {nearestTrainTrack} from './train-track.mjs';

export const FERN_GLADE_HUNT='final-first-hunt';
export const isFernGladeHunt=q=>q?.card?.id===FERN_GLADE_HUNT;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const count=4;
function prepare(g,q,fresh){
 if(q.fernPack)return q.fernPack;
 const slots=Array.from({length:count},(_,index)=>({index,pending:true}));
 // An old unfinished checkpoint may already have killed some of the original
 // three. Tag surviving original actors, but never resurrect their missing peers.
 if(!fresh){
  const old=g.enemies.filter(e=>e.group===q.group&&e.kind==='wolf'&&e.fromWildboundBoard);
  for(let i=0;i<3;i++){
   const e=old.find(a=>a.boardCardMember===i);
   if(e){Object.assign(e,{fernGladeEvent:q.group,wildWolfPackSize:count});Object.assign(slots[i],{id:e.id,pending:false});}
   else Object.assign(slots[i],{legacyCleared:true,pending:false});
  }
 }
 const state=q.fernPack={version:fresh?2:1,slots,nextTry:0};
 if(fresh)state.opening={phase:"staging",elapsed:0,lastTime:q.time};
 if(!fresh){q.card.actors=Array(count).fill('wolf');q.card.steps[0]='Defeat three wolves and the Fern Glade Alpha';if(q.steps[0])q.steps[0].label=q.card.steps[0];}
 return state;
}
export function fernGladeActors(g,q){
 return g.enemies.filter(e=>e.kind==='wolf'&&e.group===q.group&&e.fernGladeEvent===q.group&&e.hp>0);
}
export function fernGladePackReady(q){return q.fernPack?.slots?.length===count&&q.fernPack.slots.every(slot=>!slot.pending);}
export function summonFernGladePack(g,q,landing,fresh=false){
 if(!isFernGladeHunt(q)||q.done)return 0;
 const pack=prepare(g,q,fresh);
 const opening=pack.opening;
 const near=g.players.filter(p=>p.hp>0&&q.travelers.includes(p.id)&&distance(p,q)<650);
 const ready=near.some(p=>!boardDisplacementProtected(p));
 let changed=0;
 if(opening&&opening.phase!=='released'){
  const elapsed=Math.max(0,Math.min(.25,q.time-opening.lastTime));opening.lastTime=q.time;
  const present=fernGladeActors(g,q);
  for(const wolf of present)wolf.fernGladeOpeningHold=true;
  // A tutorial, absence, or reload does not consume the player's arrival grace.
  if(ready&&present.length)opening.elapsed+=elapsed;
  if(opening.phase==='staging'&&ready&&opening.elapsed>=1){
   const caller=present.find(w=>startWolfHowl(w));
   if(caller){
    opening.phase='howl';opening.elapsed=0;opening.callerId=caller.id;
    g.onSound?.(creatureCue('wolf','spawn'),caller);changed++;
   }else if(present.length&&opening.elapsed>=3){
    // If the player repeatedly interrupts or snares the scout, don't lock the hunt.
    opening.phase='released';changed++;
   }
  }else if(opening.phase==='howl'&&ready&&opening.elapsed>=WOLF_HOWL_SECONDS){
   opening.phase='released';changed++;
  }
  if(opening.phase==='released'){
   pack.nextTry=q.time;
   for(const wolf of present){wolf.fernGladeOpeningHold=false;wolf.howlCooldown=Math.max(wolf.howlCooldown||0,12);wolf.cooldown=Math.max(wolf.cooldown||0,1.65);}
  }else if(present.length||opening.phase==='howl')return changed;
 }
 if(!pack.slots.some(slot=>slot.pending)||(!fresh&&q.time<pack.nextTry))return changed;
 if(!fresh&&!near.length)return changed;
 pack.nextTry=q.time+.6;
 let spawned=0;
 for(const slot of pack.slots){
  if(!slot.pending)continue;
  const alpha=slot.index===3,radius=alpha?245:175,angle=[-.85,1.28,2.8,Math.PI*1.5][slot.index];
  const origin={x:q.x+Math.cos(angle)*radius,y:q.y+Math.sin(angle)*radius};
  const routes=[g.trainTest.route,...(g.trainTest.otherRoutes||[])].filter(Boolean);
  const clear=p=>distance(p,q)>=125&&distance(p,q)<=430&&
   routes.every(route=>nearestTrainTrack(route,p.x,p.y).distance>=(g.trainTest.design.gauge||24)*.5+34)&&
   g.players.every(other=>other.hp<=0||distance(other,p)>=110)&&
   g.enemies.every(other=>other.hp<=0||distance(other,p)>=(alpha?78:62))&&
   !g.blocked(p.x,p.y,alpha?24:19);
  const point=landing(g,origin,0,clear)||landing(g,q,160,clear);
  if(!point)continue;
  const actor=spawnBoardCardActor(g,'wolf',point,q.group,slot.index);
  if(!actor)continue;
  Object.assign(actor,{fernGladeEvent:q.group,boardCardMember:slot.index,wildWolfPackSize:count,
   faceX:(q.x-point.x)/distance(q,point),faceY:(q.y-point.y)/distance(q,point),cooldown:1.65});
  if(opening)Object.assign(actor,{fernGladeQuietSpawn:true,fernGladeOpeningHold:opening.phase!=='released',howlCooldown:12});
  if(alpha){
   actor.fernGladeAlpha=true;actor.wildAlphaWolf=true;actor.alpha=true;actor.name='Fern Glade Alpha';
   actor.hp=actor.maxHp=Math.round(actor.maxHp*2.4);actor.damage=Math.ceil(actor.damage*1.35);actor.speed*=.91;
  }
  Object.assign(slot,{id:actor.id,pending:false,x:point.x,y:point.y});
  startNightEvent(g,{kind:'wolf'},[actor]);spawned++;
  if(opening&&opening.phase!=='released')break;
 }
 return spawned+changed;
}