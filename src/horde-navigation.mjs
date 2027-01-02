import {buildField} from './horde-field.mjs';
import {wildHomestead} from './wild-homestead-layout.mjs';
const fields=new WeakMap(),jobs=new Map();
let worker,serial=0;
function dispatch(field){
 if(worker===undefined){
  try{
   worker=new Worker(new URL('./horde-worker.mjs',import.meta.url),{type:'module'});
   worker.onmessage=({data})=>{const job=jobs.get(data.id);if(job)job.next=data.next;jobs.delete(data.id);};
   worker.onerror=()=>{
    worker.terminate();worker=null;
    for(const f of jobs.values())f.next=buildField(f);
    jobs.clear();
   };
  }catch{worker=null;}
 }
 if(!worker){field.next=buildField(field);return;}
 const id=++serial;jobs.set(id,field);
 worker.postMessage({id,width:field.width,cells:field.cells,goal:field.goal,goals:field.goals});
}
const width=45,step=32,center=22,goal=center*width+center;
const inside=(house,x,y)=>house.floors.some(b=>x>b.x&&x<b.x+b.w&&y>b.y&&y<b.y+b.h);
export function prepareSiege(g){
 const a=g.enemies.find(e=>e.houseSiege&&e.hp>0);
 if(!a)return;
 const t=g.trainTest,home=t?.homesteadBoard?.quests?.find(q=>q.group===a.group)?.home;
 if(!home)return;
 const house=wildHomestead(t.design);
 const revision=house.doors.map(d=>+!!d.open).join('')+':'+(house.destructionRevision||0);
 let f=fields.get(g);
 if(!f||f.group!==a.group||f.revision!==revision||f.house!==house){
  f={group:a.group,revision,house,home,width,goal,raid:!!a.houseRaid,cursor:0,cells:new Uint8Array(width*width)};
  fields.set(g,f);
 }
 // Spread native terrain queries across frames. Actual movement always checks
 // current collision, even while a new door or furniture layout is sampled.
 for(let n=0;n<24&&f.cursor<f.cells.length;n++){
  const i=f.cursor++,x=home.x+(i%width-center)*step,y=home.y+(Math.floor(i/width)-center)*step;
  f.cells[i]=+(!f.raid||!inside(house,x,y)) * +!g.blocked(x,y,9,false,false,true,0);
  if(f.cursor===f.cells.length){
   // An indoor target behind a closed wall is unreachable. Direct the
   // exterior crowd to the nearest porch, retaining real door collisions.
   f.exits=new Map();
   const outside=(x,y)=>!house.floors.some(b=>x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h);
   for(const door of house.doors){
    if(door.kind!=='door')continue;
    const x=door.x+door.w/2,y=door.y+door.h/2;
    const dx=door.w<door.h?1:0,dy=1-dx;
    const side=outside(x+dx*28,y+dy*28)?1:-1;
    if(!outside(x+side*dx*28,y+side*dy*28)||outside(x-side*dx*28,y-side*dy*28))continue;
    const px=x+dx*side*34,py=y+dy*side*34;
    let best=64**2,index;
    f.cells.forEach((ok,j)=>{
     if(!ok)return;
     const u=home.x+(j%width-center)*step,v=home.y+(Math.floor(j/width)-center)*step;
     const dist=(u-px)**2+(v-py)**2;
     if(dist<best&&outside(u,v)){best=dist;index=j;}
    });
    if(index!==undefined)f.exits.set(index,{x,y,dx:dx*side,dy:dy*side,door});
   }
   f.goals=[...f.exits.keys()];
   if(!f.goals.length)f.goals=[goal];
   dispatch(f);
  }
 }
 if(g.crowdStats)g.crowdStats.field=f.next?(worker?'worker':'sync'):'sampling';
}
export function siegeWaypoint(g,e,target){
 const f=fields.get(g);
 if(!f?.next||e.group!==f.group||Math.hypot(target.x-f.home.x,target.y-f.home.y)>48)return;
 const x=Math.round((e.x-f.home.x)/step)+center,y=Math.round((e.y-f.home.y)/step)+center;
 if(x<0||x>=width||y<0||y>=width)return;
 if(f.house.floors.some(b=>e.x>b.x&&e.x<b.x+b.w&&e.y>b.y&&e.y<b.y+b.h))return;
 const i=y*width+x,j=f.next[i];if(j<0){
  if(f.raid){
   let best=null,score=Infinity;
   for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
    const u=x+dx,v=y+dy;if(u<0||u>=width||v<0||v>=width||f.next[v*width+u]<0)continue;
    const p={x:f.home.x+(u-center)*step,y:f.home.y+(v-center)*step},d=Math.hypot(p.x-e.x,p.y-e.y);
    if(d<score){best=p;score=d;}
   }
   if(best)return best;
  }
  return;
 }
 const exit=f.exits.get(i);
 if(exit){
  const across=Math.abs((e.x-exit.x)*exit.dy+(e.y-exit.y)*exit.dx);
  const gap=exit.door.open&&across<7?-24:22;
  return {x:exit.x+gap*exit.dx,y:exit.y+gap*exit.dy};
 }
 if(i===j)return;
 return {x:f.home.x+(j%width-center)*step,y:f.home.y+(Math.floor(j/width)-center)*step};
}

