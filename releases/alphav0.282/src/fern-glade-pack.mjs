import {spawnBoardCardActor} from './wild-biome-spawns.mjs';
import {startNightEvent} from './night-enemies.mjs';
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
 const state=q.fernPack={version:1,slots,nextTry:0};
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
 if(!pack.slots.some(slot=>slot.pending)||(!fresh&&q.time<pack.nextTry))return 0;
 if(!fresh&&!g.players.some(p=>p.hp>0&&q.travelers.includes(p.id)&&distance(p,q)<650))return 0;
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
  if(alpha){
   actor.fernGladeAlpha=true;actor.wildAlphaWolf=true;actor.alpha=true;actor.name='Fern Glade Alpha';
   actor.hp=actor.maxHp=Math.round(actor.maxHp*2.4);actor.damage=Math.ceil(actor.damage*1.35);actor.speed*=.91;
  }
  Object.assign(slot,{id:actor.id,pending:false,x:point.x,y:point.y});
  startNightEvent(g,{kind:'wolf'},[actor]);spawned++;
 }
 return spawned;
}