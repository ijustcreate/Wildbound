import {hogwartsLocalPoint,hogwartsWorldPoint} from './hogwarts-coordinates.mjs';

export const MOVING_GALLERY='hogwarts-moving-gallery';
export const BELLKEEPERS_LOFT='hogwarts-bellkeepers-loft';
export const MOVING_STAIR_PERIOD=14;
export const MOVING_STAIR_DWELL=3.75;
export const MOVING_STAIR_TRAVEL=3.25;

const F2='hogwarts-floor-2';
const roomPort=(id,x,y,ax,ay,label,to,toPort,landing)=>({id,x,y,arrival:{x:ax,y:ay},label,to,toPort,landing});
const landing=(id,name,x,y,w,h)=>({id,name,x,y,w,h});
const corner=([x,y])=>({x,y});

export const MOVING_GALLERY_MAP=Object.freeze({id:MOVING_GALLERY,name:'Moving Staircase Gallery',width:1056,height:720,
  landings:[landing('west','West Landing',76,414,192,178),landing('middle','Transfer Landing',433,280,168,163),
    landing('east','Bell Tower Landing',772,86,211,202)],
  ports:[roomPort('gallery-return',128,556,153,526,'Return to the Upper Gallery',F2,'moving-gallery','west'),
    roomPort('loft-up',918,144,881,168,'Climb to the Bellkeeper’s Loft',BELLKEEPERS_LOFT,'loft-return','east')],
});

export const BELLKEEPERS_LOFT_MAP=Object.freeze({id:BELLKEEPERS_LOFT,name:'Bellkeeper’s Loft',width:540,height:550,
  floor:[[108,130],[430,130],[458,158],[458,405],[434,429],[109,429],[85,404],[85,155]].map(corner),
  ports:[roomPort('loft-return',175,360,202,337,'Descend to the Bell Tower Landing',MOVING_GALLERY,'loft-up')],
});

export const MOVING_GALLERY_ENTRANCE=Object.freeze({id:'moving-gallery',x:652,y:469,arrival:{x:650,y:484},
  label:'Enter the Moving Staircase Gallery',to:MOVING_GALLERY,toPort:'gallery-return',style:'gate'});

const routes=[
  {id:'western-flight',name:'West Stair',from:'west',to:'middle',offset:0,
    source:{x:322,y:476,angle:-.12},destination:{x:449,y:363,angle:-.23}},
  {id:'eastern-flight',name:'Bell Tower Stair',from:'middle',to:'east',offset:MOVING_STAIR_PERIOD/2,
    source:{x:655,y:331,angle:-.14},destination:{x:772,y:184,angle:-.24}},
];
const halfCycle=MOVING_STAIR_PERIOD/2;
const padding=1e-6;
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
const lerp=(a,b,t)=>a+(b-a)*t;
const phaseAt=(time,offset)=>((time-offset)%MOVING_STAIR_PERIOD+MOVING_STAIR_PERIOD)%MOVING_STAIR_PERIOD;
const ease=t=>t*t*(3-2*t);

export function movingStairsMap(room){
  if(room===MOVING_GALLERY)return MOVING_GALLERY_MAP;
  if(room===BELLKEEPERS_LOFT)return BELLKEEPERS_LOFT_MAP;
  return null;
}

let cachedTime,cachedPoses;
export function movingStairsPoses(time=0){
  if(time===cachedTime)return cachedPoses;
  cachedTime=time;
  cachedPoses=routes.map(route=>{
    const phase=phaseAt(time,route.offset);
    const outbound=phase<halfCycle;
    const progress=(phase%halfCycle-MOVING_STAIR_DWELL)/MOVING_STAIR_TRAVEL;
    const moving=progress>0;
    const t=ease(clamp(progress,0,1));
    const ratio=outbound?t:1-t;
    const {source:a,destination:b}=route;
    // Each flight swings during departure, then squares up at the two doors.
    const angle=lerp(a.angle,b.angle,ratio)+(outbound?1:-1)*Math.sin(t*Math.PI)*.22;
    const at=moving?null:outbound?route.from:route.to;
    return {id:route.id,name:route.name,from:route.from,to:route.to,x:lerp(a.x,b.x,ratio),y:lerp(a.y,b.y,ratio),
      angle,length:156,width:64,phase,at,moving,c:Math.cos(angle),s:Math.sin(angle)};
  });
  return cachedPoses;
}

export function movingStairsLocalPoint(flight,x,y){
  const dx=x-flight.x,dy=y-flight.y;
  return {x:dx*flight.c+dy*flight.s,y:dy*flight.c-dx*flight.s};
}

export function movingStairsWorldPoint(flight,x,y){
  return {x:flight.x+x*flight.c-y*flight.s,y:flight.y+x*flight.s+y*flight.c};
}

const onFlight=(flight,x,y)=>{
  const local=movingStairsLocalPoint(flight,x,y);
  return Math.abs(local.x)<=flight.length/2+padding&&Math.abs(local.y)<=flight.width/2+padding;
};

export function movingStairsLandingAt(x,y,radius=0){
  return MOVING_GALLERY_MAP.landings.find(at=>x-radius>=at.x&&x+radius<=at.x+at.w&&y-radius>=at.y&&y+radius<=at.y+at.h)||null;
}

function loftContains(x,y){
  const ring=BELLKEEPERS_LOFT_MAP.floor;
  return ring.every((from,index)=>{
    const to=ring[(index+1)%ring.length];
    return (to.x-from.x)*(y-from.y)-(to.y-from.y)*(x-from.x)>=-padding;
  });
}

const offsets=[[1,0],[-1,0],[0,1],[0,-1],[Math.SQRT1_2,Math.SQRT1_2],[-Math.SQRT1_2,Math.SQRT1_2],
  [Math.SQRT1_2,-Math.SQRT1_2],[-Math.SQRT1_2,-Math.SQRT1_2]];

export function movingStairsWalkable(room,x,y,radius=0,time=0){
  if(room!==MOVING_GALLERY&&room!==BELLKEEPERS_LOFT)return false;
  if(room===MOVING_GALLERY&&movingStairsLandingAt(x,y,radius))return true;
  const flights=room===MOVING_GALLERY?movingStairsPoses(time):null;
  const support=flights?(a,b)=>Boolean(movingStairsLandingAt(a,b))||flights.some(flight=>onFlight(flight,a,b)):loftContains;
  return support(x,y)&&(radius<=0||offsets.every(([dx,dy])=>support(x+dx*radius,y+dy*radius)));
}

export function movingStairsRegionAt(room,x,y,time=0){
  if(room===BELLKEEPERS_LOFT)return BELLKEEPERS_LOFT_MAP.name;
  if(room!==MOVING_GALLERY)return null;
  return movingStairsLandingAt(x,y)?.name||movingStairsPoses(time).find(flight=>onFlight(flight,x,y))?.name||null;
}

const lastLanding=new WeakMap();

function recoverTraveler(actor,room,index){
  const stage=lastLanding.get(actor)||MOVING_GALLERY_MAP.landings[0];
  const anchor=room===BELLKEEPERS_LOFT?BELLKEEPERS_LOFT_MAP.ports[0].arrival:
    {x:stage.x+stage.w*.36,y:stage.y+stage.h*.61};
  Object.assign(actor,hogwartsWorldPoint({x:anchor.x+(index%3)*22,y:anchor.y+Math.floor(index/3)*22}),{
    jumpHeight:0,jumpVelocity:0,groundHeight:0,moveSpeed:0,moving:false,slideX:0,slideY:0,
  });
}

export function tickMovingStairs(g,dt,companions=[]){
  const t=g.trainTest,room=t?.design.activeRoom;
  if(!movingStairsMap(room))return;
  const old=movingStairsPoses(t.time-dt),next=movingStairsPoses(t.time);
  if(room===MOVING_GALLERY)for(const [i,flight] of next.entries()){
    if(flight.at&&flight.at!==old[i].at)g.onSound?.('hogwartsMechanism',hogwartsWorldPoint(flight));
  }
  const actors=[...new Set([...g.players,...companions,...(g.villageFollowers||[])])];
  for(const [index,actor] of actors.entries()){
    const player=index<g.players.length;
    if(actor.room||actor.hp<=0&&!player)continue;
    if(!Number.isFinite(actor.x+actor.y)){
      if(player)recoverTraveler(actor,room,index);
      continue;
    }
    const at=hogwartsLocalPoint(actor),radius=8;
    if(room===MOVING_GALLERY){
      const landing=movingStairsLandingAt(at.x,at.y,radius);
      if(landing){lastLanding.set(actor,landing);continue;}
      const flightIndex=old.findIndex(flight=>onFlight(flight,at.x,at.y));
      if(flightIndex>=0){
        const before=old[flightIndex],after=next[flightIndex];
        if(before.x===after.x&&before.y===after.y&&before.angle===after.angle&&movingStairsWalkable(room,at.x,at.y,radius,t.time))continue;
        const local=movingStairsLocalPoint(before,at.x,at.y);
        // On cast-off a rider standing across the joint takes one small step
        // onto the flight. The new world position preserves the foot anchor.
        const x=clamp(local.x,-after.length/2+radius,after.length/2-radius);
        const y=clamp(local.y,-after.width/2+radius,after.width/2-radius);
        Object.assign(actor,hogwartsWorldPoint(movingStairsWorldPoint(after,x,y)));
        continue;
      }
    }
    // A checkpoint carries the same time and position as the moving flight.
    // The fallback also handles a save with stale or externally moved feet.
    if(!movingStairsWalkable(room,at.x,at.y,radius,t.time))recoverTraveler(actor,room,index);
  }
}

const berths=[
  {route:0,landing:'west',x:251,y:482},{route:0,landing:'middle',x:452,y:362},
  {route:1,landing:'middle',x:584,y:342},{route:1,landing:'east',x:797,y:179},
];

export function movingStairHint(g,p){
  const runtime=g.trainTest;
  if(runtime?.design.activeRoom!==MOVING_GALLERY||p.ui||p.hp<=0||p.room)return '';
  const {x,y}=hogwartsLocalPoint(p),flights=movingStairsPoses(runtime.time);
  const land=movingStairsLandingAt(x,y);
  if(!land){
    const flight=flights.find(value=>onFlight(value,x,y));
    return flight?.moving?'RIDE TO THE NEXT LANDING':'';
  }
  const spot=berths.find(berth=>berth.landing===land.id&&Math.hypot(x-berth.x,y-berth.y)<61);
  if(!spot)return '';
  const flight=flights[spot.route];
  if(flight.at===land.id)return 'WALK ONTO THE STAIR';
  const phase=land.id===flight.from?0:halfCycle;
  const until=phaseAt(phase,flight.phase);
  return `STAIR ARRIVES IN ${Math.max(1,Math.ceil(until))}S`;
}

export function partyAtMovingStairGate(g,port){
  if(g.trainTest?.design.activeRoom!==MOVING_GALLERY||!port.landing)return true;
  return g.players.every(actor=>{
    const {x,y}=hogwartsLocalPoint(actor);
    return (actor.jumpHeight||0)<=2&&movingStairsLandingAt(x,y,8)?.id===port.landing;
  });
}
