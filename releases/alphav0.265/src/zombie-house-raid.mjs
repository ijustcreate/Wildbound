import {wildHomestead} from './wild-homestead-layout.mjs';
import {wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {spawnBoardCardActor} from './wild-biome-spawns.mjs';
import {hordeSites} from './zombie-horde.mjs';
import {ZOMBIE_VARIANTS} from './zombie-roles.mjs';
import {setHouseDoorOpen} from './house-door-motion.mjs';

export const HOUSE_RAID_TOTAL=20;
const INITIAL=13,ORDINARY=15,BOSS_DELAY=2.5;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const inside=(house,p,pad=0)=>house.floors.some(f=>p.x>=f.x+pad&&p.x<=f.x+f.w-pad&&p.y>=f.y+pad&&p.y<=f.y+f.h-pad);
const center=b=>({x:b.x+b.w/2,y:b.y+b.h/2});
const variants=Array.from({length:ORDINARY},(_,i)=>ZOMBIE_VARIANTS[i%ZOMBIE_VARIANTS.length]).concat('gravebell','runner','runner','runner','runner');
function valid(g,house,point,zone,r=12){
 if((zone==='outside')===inside(house,point,-(zone==='outside'?24:0)))return false;
 if(zone!=='outside'&&!inside(house,point,r+3))return false;
 if(wildLandsSurfaceAt(g.trainTest.design,point.x,point.y)!=='grass'||g.blocked(point.x,point.y,r,false,false,false,0))return false;
 return !g.players.some(p=>p.hp>0&&dist(p,point)<43)&&!g.enemies.some(e=>e.hp>0&&dist(e,point)<Math.max(36,r+22));
}
function indoorSites(g,q,member){
 const house=wildHomestead(g.trainTest.design),board=q.home,rooms=house.rooms||[],points=[];
 const roomAt=p=>rooms.reduce((best,r)=>!best||dist(p,r)<dist(p,best)?r:best,null);
 const boardRoom=rooms.find(r=>/board|living/i.test(r.name))||roomAt(board);
 const used=new Map();
 for(const record of q.homeRaid.members)if(record.spawnRoom)used.set(record.spawnRoom,(used.get(record.spawnRoom)||0)+1);
 for(const f of house.floors)for(let y=f.y+22;y<f.y+f.h-22;y+=20)for(let x=f.x+22;x<f.x+f.w-22;x+=20){
  const point={x,y},room=roomAt(point),range=dist(point,board);
  if(member.zone==='board'&&range>210||member.zone==='room'&&range<105)continue;
  const id=room?.id||room?.name||f.id;
  const score=member.zone==='board'?range+(room&&room!==boardRoom?220:0):
   (room===boardRoom?900:0)+(used.get(id)||0)*320+(room?dist(room,point):range);
  points.push({x,y,score,room:id});
 }
 return points.sort((a,b)=>a.score-b.score).find(point=>valid(g,house,point,member.zone))||null;
}
function exteriorSite(g,q,member){
 const house=wildHomestead(g.trainTest.design);
 const radius=member.variant==='gravebell'?19:12;
 // Spawn around genuine exterior entrances, with a clear line to the
 // doorstep. Blind west-wall sectors were proven to send a shambler on
 // a long detour around the garage. The native house may be edited.
 const entries=house.doors.flatMap(door=>{
  if(door.kind!=='door'||door.destroyed)return [];
  const p=center(door),horizontal=door.w>door.h,dx=horizontal?0:1,dy=1-dx;
  const plus=inside(house,{x:p.x+dx*36,y:p.y+dy*36}),minus=inside(house,{x:p.x-dx*36,y:p.y-dy*36});
  if(plus===minus)return [];
  const sign=plus?-1:1,nx=dx*sign,ny=dy*sign;
  return [{door,p,nx,ny,angle:Math.atan2(p.y-q.home.y,p.x-q.home.x)}];
 }).sort((a,b)=>a.angle-b.angle);
 if(entries.length){
  const start=member.variant==='gravebell'?Math.max(0,entries.findIndex(e=>e.ny>0)):(member.index-8)%entries.length;
  for(let j=0;j<entries.length;j++){
   const {door,p,nx,ny}=entries[(start+j)%entries.length],approach={x:p.x+nx*34,y:p.y+ny*34};
   for(const distance of [86,126,166,206])for(const lateral of [0,42,-42,76,-76]){
    const point={x:Math.round(p.x+nx*distance+ny*lateral),y:Math.round(p.y+ny*distance-nx*lateral),entryId:door.id};
    if(!valid(g,house,point,'outside',radius))continue;
    const n=Math.ceil(dist(point,approach)/8);
    let clear=true;for(let i=1;i<=n;i++){
     const t=i/n,x=point.x+(approach.x-point.x)*t,y=point.y+(approach.y-point.y)*t;
     if(g.blocked(x,y,8,false,false,true,0)){clear=false;break;}
    }
    if(clear)return point;
   }
  }
 }
 // Initial raiders emerge on different sides, rather than whichever exterior
 // arc happens to be nearest the board. Later waves get fresh clear sites.
 const sector=member.index===15?Math.PI/2:Math.PI/2+(member.index-8)*Math.PI*2/5;
 for(const offset of [0,.18,-.18,.35,-.35,.55,-.55,.8,-.8]){
  const angle=sector+offset;
  for(let r=190;r<=820;r+=28){
   const p={x:Math.round(q.home.x+Math.cos(angle)*r),y:Math.round(q.home.y+Math.sin(angle)*r)};
   if(valid(g,house,p,'outside',radius))return p;
  }
 }
 return hordeSites(g,q.home,14).find(p=>valid(g,house,p,'outside',radius))||null;
}
function goalFor(g,q,index){
 // Disperse arrivals around the board rather than piling all heads on the
 // table's solid footprint. Real movement and the existing siege field own collision.
 const house=wildHomestead(g.trainTest.design);
 for(const radius of [48,42,36,54])for(let k=0;k<12;k++){
  const a=(index*2.399963+k*Math.PI/6),p={x:q.home.x+Math.cos(a)*radius,y:q.home.y+Math.sin(a)*radius};
  if(inside(house,p,13)&&!g.blocked(p.x,p.y,9,false,false,true,0))return p;
 }
 return {...q.home};
}
function spawnMember(g,q,member){
 const point=member.zone==='outside'?exteriorSite(g,q,member):indoorSites(g,q,member);
 if(!point)return false;
 const e=spawnBoardCardActor(g,'zombie',point,q.group,member.index,member.variant);
 if(!e)return false;
 const goal=goalFor(g,q,member.index),dx=goal.x-e.x,dy=goal.y-e.y,d=Math.hypot(dx,dy)||1;
 Object.assign(e,{boardCardMember:member.index,houseSiege:true,houseRaid:true,raidBoard:{...q.home},raidGoal:goal,raidDoorId:point.entryId,faceX:dx/d,faceY:dy/d,
  zombieLastSeen:{...goal,id:q.travelers[0],remaining:45}});
 Object.assign(member,{status:'alive',spawnRoom:point.room||null,spawnX:point.x,spawnY:point.y,lastInside:member.zone!=='outside',actorId:e.id});
 return true;
}
function say(g,q,text){
 g.message?.(text);g.effects?.push({x:q.home.x,y:q.home.y-24,text,color:'#d7e8c5',life:2.7});
}
export function initializeHouseRaid(g,q){
 q.homeRaid={version:1,total:HOUSE_RAID_TOTAL,phase:'initial',bossAt:null,retryAt:0,members:variants.map((variant,index)=>({
  index,variant,zone:index<3?'board':index<8?'room':'outside',status:'queued',
 }))};
 tickHouseRaid(g,q);
}
export function tickHouseRaid(g,q){
 const h=q.homeRaid,house=wildHomestead(g.trainTest.design);
 if(!h||q.done)return false;
 let changed=false;
 const actors=new Map(g.enemies.filter(e=>e.group===q.group&&e.kind==='zombie').map(e=>[e.boardCardMember,e]));
 for(const member of h.members){
  if(member.status!=='alive')continue;
  const e=actors.get(member.index);
  if(e&&e.hp>0){member.lastInside=inside(house,e);continue;}
  // Death actors remain in the native array for the kill animation. A
  // removed actor has already been paid/cleared by the combat lifecycle;
  // never respawn an issued member merely because its corpse was collected.
  member.status='defeated';member.killedInside=e?inside(house,e):!!member.lastInside;changed=true;
 }
 const defeated=()=>h.members.filter(m=>m.status==='defeated').length;
 const ordinaryDone=h.members.slice(0,ORDINARY).every(m=>m.status==='defeated');
 const initialDone=h.members.slice(0,INITIAL).every(m=>m.status==='defeated');
 const interiorKills=h.members.slice(0,INITIAL).filter(m=>m.status==='defeated'&&m.killedInside).length;
 // Two normal reinforcements maintain the 20 total including boss wave.
 // If the party lures every ordinary zombie into the yard, never softlock:
 // the remaining reinforcements arrive after exhausting the initial group.
 const limit=INITIAL+(initialDone?2:Math.min(2,interiorKills));
 if(ordinaryDone&&h.bossAt==null){h.bossAt=q.time+BOSS_DELAY;h.phase='warning';say(g,q,'A distant bell tolls. The Bellkeeper and four runners approach!');g.onSound?.('magic',q.home);changed=true;}
 const allowed=h.bossAt!=null&&q.time>=h.bossAt?HOUSE_RAID_TOTAL:limit;
 if(q.time>=h.retryAt){
  const before=h.members.filter(m=>m.status!=='queued').length;
  for(const member of h.members.slice(0,allowed)){
   if(member.status!=='queued')continue;
   if(!spawnMember(g,q,member)){h.retryAt=q.time+.75;continue;}
   changed=true;
  }
  const sent=h.members.filter(m=>m.status!=='queued').length;
  if(sent>before){
   if(before<INITIAL&&sent>=INITIAL){h.phase='defend';say(g,q,'Thirteen zombies surround the house. Defend the board!');}
   if(before<ORDINARY&&sent>INITIAL&&sent<=ORDINARY)say(g,q,'More footsteps outside. '+(sent-INITIAL)+'/2 reinforcements arrived.');
   if(sent>ORDINARY&&h.phase!=='boss'){h.phase='boss';say(g,q,'The Bellkeeper is here. Stop the four runners!');}
  }
 }
 const count=defeated(),arrived=h.members.filter(m=>m.status!=='queued').length;
 q.steps[0].label='Defend the board · '+count+'/'+HOUSE_RAID_TOTAL+' defeated'+
  (h.phase==='warning'?' · Bellkeeper in '+Math.max(0,Math.ceil(h.bossAt-q.time))+'s':h.phase==='boss'?' · Final wave':arrived<INITIAL?' · '+arrived+'/13 arriving':arrived<ORDINARY?' · '+(arrived-INITIAL)+'/2 reinforcements':'');
 if(changed)g.persist?.();
 return count===HOUSE_RAID_TOTAL;
}
// On this event only, let a zombie at the physical doorway push it open.
// Never teleport through a wall, erase a door, or bypass its collision.
export function openRaidDoor(g,e){
 if(!e.houseRaid||!g.trainTest?.design||e.raidDoorRetry>(g.time||0))return false;
 const house=wildHomestead(g.trainTest.design);
 for(const door of house?.doors||[]){
  if(door.destroyed||door.open||door.kind!=='door')continue;
  const p=center(door),horizontal=door.w>door.h;
  const across=Math.abs(horizontal?e.x-p.x:e.y-p.y),along=Math.abs(horizontal?e.y-p.y:e.x-p.x);
  if(across>(horizontal?door.w:door.h)/2+5||along>38)continue;
  setHouseDoorOpen(door,true,g.time||0);e.raidDoorRetry=(g.time||0)+.8;g.onSound?.('door',p);g.persist?.();return true;
 }
 return false;
}
 // Align to the real door center before crossing. A coarse shared field can
 // place a zombie at the shoulder of the jamb; never shove it through the wall.
export function raidDoorWaypoint(g,e,target){
 if(!e.houseRaid||!g.trainTest?.design)return null;
 const house=wildHomestead(g.trainTest.design),outside=!inside(house,e);
 const doors=[];
 for(const door of house.doors){
  if(door.destroyed||door.kind!=='door')continue;
  const p=center(door),horizontal=door.w>door.h,dx=horizontal?0:1,dy=1-dx;
  const positive=inside(house,{x:p.x+dx*36,y:p.y+dy*36}),negative=inside(house,{x:p.x-dx*36,y:p.y-dy*36});
  const external=positive!==negative;
  if(outside&&!external)continue;
  if(!outside&&external&&!e.raidDoorId)continue;
  const side=external?(positive?-1:1):Math.sign((e.x-p.x)*dx+(e.y-p.y)*dy)||1;
  const nx=dx*side,ny=dy*side;
  const targetSide=(target.x-p.x)*nx+(target.y-p.y)*ny;
  if(!external&&targetSide>=-10)continue;
  const approach={x:p.x+nx*34,y:p.y+ny*34},arrive={x:p.x-nx*34,y:p.y-ny*34};
  const d=dist(e,approach),cross=(e.x-p.x)*nx+(e.y-p.y)*ny;
  // Stick with the selected opening until genuinely on the far side.
  if(e.raidDoorId===door.id&&cross<-21){delete e.raidDoorId;continue;}
  if(cross<-15)continue;
  if(d>100&&e.raidDoorId!==door.id)continue;
  doors.push({door,p,nx,ny,approach,arrive,cross,d,rank:e.raidDoorId===door.id?-1000:d});
 }
 const best=doors.sort((a,b)=>a.rank-b.rank)[0];
 if(!best){delete e.raidDoorId;return null;}
 e.raidDoorId=best.door.id;
 const across=Math.abs((e.x-best.p.x)*best.ny-(e.y-best.p.y)*best.nx);
 if(across>4||best.cross>39)return best.approach;
 if(!best.door.open){setHouseDoorOpen(best.door,true,g.time||0);g.onSound?.('door',best.p);g.persist?.();}
 return best.arrive;
}
