import {wildHomestead} from './wild-homestead-layout.mjs';
import {spawnBoardCardActor} from './wild-biome-spawns.mjs';
import {startNightEvent} from './night-enemies.mjs';
import {waterAt} from './environment.mjs';
import {breakPlantEventFurniture} from './structure-destruction.mjs';

export const PLANT_INVASION_CARD='wild-11';
const eligible=new Set(['bed','desk','sofa','couch']);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const inside=(p,b,m=0)=>p.x>=b.x+m&&p.x<=b.x+b.w-m&&p.y>=b.y+m&&p.y<=b.y+b.h-m;
const center=f=>({x:f.x+f.w/2,y:f.y+f.h/2});
const houseOf=g=>!g.trainTest?.design?.activeRoom&&wildHomestead(g.trainTest?.design);
const nearestRoom=(h,p)=>h.rooms.reduce((best,r)=>!best||distance(p,r)<distance(p,best)?r:best,null);
function isClear(g,h,p,r=14){
 return h.floors.some(f=>inside(p,f,r+2))&&waterAt(g,p.x,p.y)==='grass'&&
 !g.blocked(p.x,p.y,r,false,false,false,0)&&
 [...g.players,...g.enemies].every(a=>a.hp<=0||distance(a,p)>r+22);
}
function roomPoint(g,h,room,avoid=[],r=14){
 if(!room)return null;
 for(let d=0;d<=144;d+=18)for(let i=0;i<(d?12:1);i++){
  const t=i*Math.PI/6,p={x:Math.round(room.x+Math.cos(t)*d),y:Math.round(room.y+Math.sin(t)*d)};
  if(nearestRoom(h,p)===room&&avoid.every(a=>distance(a,p)>60)&&isClear(g,h,p,r))return p;
 }
 return null;
}
function roomPointElsewhere(g,h,rooms,avoid,r){
 for(const room of rooms){const p=roomPoint(g,h,room,avoid,r);if(p)return p;}
 return null;
}
function spawn(g,q,p,role,furnitureId){
 const i=q.plantInvasion.sent;
 const e=spawnBoardCardActor(g,'carnivorous_flower',p,q.group,i);
 if(!e)return false;
 const scale=role==='giant'?1.7:role==='sprout'?.68:1;
 Object.assign(e,{boardCardMember:i,boardPlantRole:role,boardPlantScale:scale,vineTendrilCount:role==='giant'?3:1,
  boardPlantBornAt:g.time,plantVariant:'maw',plantBrokeFurniture:furnitureId||null});
 if(role!=='root'){const factor=role==='giant'?2.1:.48;e.maxHp=e.hp=Math.round(e.maxHp*factor);e.damage=Math.round(e.damage*(role==='giant'?1.3:.7));}
 startNightEvent(g,{kind:e.kind},[e]);
 q.plantInvasion.sent++;
 (q.plantInvasion.births??=[]).push({x:p.x,y:p.y,role,room:nearestRoom(houseOf(g),p)?.name});
 return true;
}
export function spawnPlantInvasion(g,q){
 const h=houseOf(g);if(!h)return;
 const existing=g.enemies.filter(e=>e.group===q.group&&e.kind==='carnivorous_flower');
 if(!q.plantInvasion){
  q.plantInvasion={sent:existing.length,births:existing.map(e=>({x:e.x,y:e.y,role:'root',room:nearestRoom(h,e)?.name})),next:q.time+2};
  for(const e of existing)Object.assign(e,{boardPlantRole:'root',boardPlantScale:1,vineTendrilCount:1,plantVariant:'maw'});
 }
 const state=q.plantInvasion;
 const roomOrder=[h.rooms.find(r=>/board|living/i.test(r.name)),h.rooms.find(r=>/kitchen/i.test(r.name)),...h.rooms].filter(Boolean);
 while(state.sent<2){
  const usedRooms=new Set(state.births.map(b=>b.room)),rooms=roomOrder.filter(r=>!usedRooms.has(r.name));
  const p=roomPointElsewhere(g,h,rooms,state.births,14)||roomPointElsewhere(g,h,roomOrder,state.births,14);
  if(!p||!spawn(g,q,p,'root'))break;
 }
}
export function tickPlantInvasion(g,q){
 if(q.done)return false;
 const h=houseOf(g);if(!h)return false;
 spawnPlantInvasion(g,q);
 const s=q.plantInvasion;if(!s||s.sent<2)return false;
 if(s.sent===2&&q.time>=s.next){
  const occupied=new Set(s.births.map(b=>b.room));
  const fixtures=h.furniture.filter(f=>eligible.has(f.kind)&&!f.destroyed&&f.destructible!==false&&!occupied.has(nearestRoom(h,center(f))?.name))
   .sort((a,b)=>(a.kind==='bed'?0:a.kind==='desk'?1:2)-(b.kind==='bed'?0:b.kind==='desk'?1:2));
  const f=fixtures.find(f=>g.players.every(p=>p.hp<=0||distance(center(f),p)>34));
  let p=f&&center(f);
  // Do not destroy a fixture that a player is standing on. If it has
  // already been broken, choose another real fixture or a clear room.
  if(f){if(!breakPlantEventFurniture(g,f))p=null;}
  if(!p)p=roomPointElsewhere(g,h,h.rooms.filter(r=>!occupied.has(r.name)),s.births,22);
  if(p&&spawn(g,q,p,'giant',f?.destroyed?f.id:null)){
   s.fixtureId=f?.destroyed?f.id:null;s.next=q.time+3;
   g.message?.('A giant bloom bursts through the furniture!');
   g.persist?.();
  }else s.next=q.time+.5;
 }
 if(s.sent>=3&&s.sent<5&&q.time>=s.next){
  const giant=s.births.find(b=>b.role==='giant');
  const rooms=[h.rooms.find(r=>r.name===giant?.room),...h.rooms].filter(Boolean);
  const p=roomPointElsewhere(g,h,rooms,s.births,10);
  if(p&&spawn(g,q,p,'sprout')){s.next=q.time+.75;g.persist?.();}
  else s.next=q.time+.5;
 }
 const live=g.enemies.filter(e=>e.group===q.group&&e.hp>0&&!e.escaped).length;
 q.steps[0].label='Uproot the invading blooms ('+Math.max(0,s.sent-live)+'/5)';
 return s.sent===5&&live===0;
}

