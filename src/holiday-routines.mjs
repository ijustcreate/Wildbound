import {DAY_LENGTH} from './night-cycle.mjs';
import {holidayWorldPoint} from './holiday-size.mjs';
import {holidayPath} from './holiday-walk.mjs';
import {shifts,gatherings,afterDark} from './holiday-shifts.mjs';
import {CHRISTMAS_CAROL_PATH} from './christmas-town-layout.mjs';
import {animateEasterWork} from './easter-wilds-interactions.mjs';

const towns=new WeakMap();
const carolDoors=CHRISTMAS_CAROL_PATH.filter(p=>p.id);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const meetings=new Map();
for(const [slot,x,y,...people] of gatherings){
 people.forEach(([id,line],index)=>meetings.set(id,{slot,x,y,people,line,index}));
}

function assignment(npc,slot,index){
 const [,first,second,local]=shifts[npc.id];
 const meet=meetings.get(npc.id);
 if(slot%8===meet.slot){
  const offset=meet.index-(meet.people.length-1)/2;
  return [meet.x+offset*36,meet.y+(offset===0?22:0),'visit'];
 }
 if((npc.id==='jovie'||npc.id==='buddy')&&[1,5,9,13].includes(slot)){
  const door=carolDoors[(slot-1)/4];
  return [door.x+(npc.id==='buddy'?-15:15),door.y+14,'sing',door.id];
 }
 const route=npc.stops||[local];
 const around=route[(index+Math.floor(slot/3))%route.length];
 const home=[npc.x,npc.y,'rest'];
 // Day, dusk, night watch, and the return home at dawn.
 const work=slot<8?first:second;
 const patrol=[...around,'patrol'];
 const nocturnal=['scout','zero','rudolph','ember-keeper','holly-lou','yukon','snowcap'].includes(npc.id);
 if(slot===15)return home;
 if(slot>=11&&!nocturnal)return slot===12?patrol:home;
 if(slot===0||slot===8)return work;
 return [work,patrol,home][(slot+index)%3];
}

function face(a,b){
 const len=distance(a,b)||1;
 a.faceX=(b.x-a.x)/len;a.faceY=(b.y-a.y)/len;
}
export function holidayVisitorPose(g,room,npc){
 return towns.get(g.trainTest)?.[room]?.[npc.id];
}
export const activeCarolStop=g=>towns.get(g.trainTest)?.['holiday-christmas']?.buddy?.carolStop;

export function tickHolidayVisitors(g,room,cast,dt){
 const t=g.trainTest;
 if(!towns.has(t))towns.set(t,{});
 const actors=towns.get(t)[room]??={};
 const time=(g.sky?.elapsed??t.time??0)%DAY_LENGTH;
 const span=DAY_LENGTH/16,slot=Math.floor(time/span);
 for(const [index,npc] of cast.entries()){
  const id=npc.id,body=npc.figure==='turkey'&&g.enemies.find(e=>e.holidayTurkeyResident===id);
  const a=actors[id]??={...holidayWorldPoint(room,{x:npc.x,y:npc.y}),step:0,faceX:0,faceY:1};
  a.moving=false;a.say=null;a.caroling=false;a.carolStop=null;a.reactionAge=undefined;
  if(body){
   if(distance(a,body)>1||body.carriedBy){
    a.x=body.x;a.y=body.y;a.slot=null;a.holidayActivity=null;
   }
   body.moving=false;
   if(body.carriedBy)continue;
  }
  const listener=g.players.find(p=>p.ui?.holidayNpc===id&&distance(a,p)<96);
  a.busy=!!listener;
  if(listener){face(a,listener);continue;}
  if(!dt)continue;
  if(a.slot!==slot){
   const [x,y,task,door]=assignment(npc,slot,index);
   a.slot=slot;a.task=task;a.door=door;a.goal=holidayWorldPoint(room,{x,y});
   a.delay=task==='visit'||task==='sing'?0:(index*1.7)%4;
   a.path=null;
   a.holidayActivity=null;a.age=0;
  }
  if(a.delay>0){a.delay-=dt;continue;}
  a.path??=holidayPath(room,a,a.goal);
  const point=a.path[0];
  if(point&&distance(a,point)>.01){
   face(a,point);
   const step=Math.min(distance(a,point),shifts[id][0]*dt);
   a.x+=a.faceX*step;a.y+=a.faceY*step;a.step+=step*.21;a.moving=true;
   if(distance(a,point)<.01)a.path.shift();
  }else if(distance(a,a.goal)<1){
   a.age+=dt;a.holidayActivity=a.task;
   a.faceX=0;a.faceY=a.task==='sing'?-1:1;
   if(!['visit','patrol','rest','sing'].includes(a.task)){
    a.reactionAge=a.age%4;
    if(a.age<=dt||a.age%9<dt)animateEasterWork(g,a.task);
   }
  }
  if(body)Object.assign(body,{x:a.x,y:a.y,faceX:a.faceX,faceY:a.faceY,step:a.step,moving:a.moving,holidayActivity:a.holidayActivity});
 }
 for(const npc of cast){
  const a=actors[npc.id];
  if(a.busy||a.slot!==slot)continue;
  if(a.holidayActivity==='sing'){
   const other=actors[npc.id==='buddy'?'jovie':'buddy'];
   if(other.busy||other.holidayActivity!=='sing')continue;
   a.caroling=true;a.carolStop=a.door;
   if(npc.id==='buddy'&&a.sung!==a.door){
    g.onSound?.('holidayCarol',{x:a.x,y:a.y,wildLandsRoom:room});
    a.sung=a.door;
   }
  }
  if(a.holidayActivity!=='visit')continue;
  const {people,line,index}=meetings.get(npc.id);
  const group=people.map(([id])=>actors[id]);
  if(group.some(b=>b.busy||b.holidayActivity!=='visit'||b.slot!==slot))continue;
  const age=Math.min(...group.map(b=>b.age)),turn=Math.floor(age/3.4);
  const speaker=(turn+Number(slot>=8))%people.length;
  face(a,group[speaker===index?(index+1)%group.length:speaker]);
  if(turn<people.length&&speaker===index){
   a.say=slot>=8?afterDark[npc.id]:line;a.reactionAge=age%3.4;
  }
 }
}

