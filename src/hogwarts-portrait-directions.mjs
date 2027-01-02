import {CASTLE_SCALE,HOGWARTS_CASTLE_PLANS} from './hogwarts-castle-plans.mjs';
import {hogwartsCastleRoomAt} from './hogwarts-castle.mjs';
import {HOGWARTS_GROUND_FLOOR,HOGWARTS_SECOND_FLOOR,HOGWARTS_TUNNEL_ROOM} from './hogwarts-coordinates.mjs';
import {hogwartsBlocked,hogwartsLocalPoint,hogwartsMap,hogwartsWorldPoint} from './hogwarts-layout.mjs';
import {DIVINATION_CLASSROOM,HOGWARTS_DIVINATION_ROOM} from './hogwarts-divination-room.mjs';
import {BELLKEEPERS_LOFT,MOVING_GALLERY,movingStairsLandingAt} from './hogwarts-moving-stairs.mjs';

const during=new WeakMap(),roomBanners=new WeakMap(),pulseGeometry=new WeakMap();
const STEP=12,FOOT=6,OFF_ROUTE=29,EXPIRE=10,FADE=1;
const LANE_CLEARANCE=17,LANE_MARGIN=11;
const directions=[[0,-1],[-1,0],[0,1],[1,0],[-1,-1],[-1,1],[1,1],[1,-1]];
const offsetOptions=[0,-1,1,-2,2];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const interpolate=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const galleryLinks=[[[251,487],[447,367]],[[582,350],[788,191]]];
const floors=[HOGWARTS_GROUND_FLOOR,HOGWARTS_SECOND_FLOOR,'hogwarts-floor-3','hogwarts-b1','hogwarts-b2'];
const towerGroup='towers-and-passages';
const namedDestinations=floors.flatMap(floor=>HOGWARTS_CASTLE_PLANS[floor].rooms.map((room,index)=>{
 const {x1,x2,y1,y2}=room.shape;
 return {id:`${floor}-${index}`,name:room.displayName||room.name,authoredName:room.name,floor,group:floor,shape:room.shape,
  x:(x1+x2)*CASTLE_SCALE/2,y:(y1+y2)*CASTLE_SCALE/2};
}));
const destinations=[...namedDestinations,
 {id:'divination',floor:HOGWARTS_DIVINATION_ROOM,group:towerGroup,name:DIVINATION_CLASSROOM,x:280,y:256},
 {id:'moving-gallery',floor:MOVING_GALLERY,group:towerGroup,name:'Moving Staircase Gallery',x:170,y:508},
 {id:'bellkeeper',floor:BELLKEEPERS_LOFT,group:towerGroup,name:'Bellkeeper’s Loft',x:274,y:275},
 {id:'tunnel',floor:HOGWARTS_TUNNEL_ROOM,group:towerGroup,name:'Secret Passage',x:2810,y:550},
];

export const hogwartsDirectionGroups=()=>[...floors.map(id=>({id,name:hogwartsMap(id).name})),{id:towerGroup,name:'Towers and passages'}];
export const hogwartsDirectionDestinations=group=>destinations.filter(room=>!group||room.group===group).toSorted((a,b)=>a.name.localeCompare(b.name));

function clearLine(grid,from,to,radius=FOOT){
 const count=Math.max(1,Math.ceil(distance(from,to)/1.75));
 for(let i=0;i<=count;i++){
  const {x,y}=interpolate(from,to,i/count);
  if(!grid.open(x,y,radius))return false;
 }
 return true;
}

function centerInPassage(grid,previous,at,next){
 const span=distance(previous,next);
 if(span<STEP)return at;
 const normal={x:(previous.y-next.y)/span,y:(next.x-previous.x)/span};
 const side=(sign)=>{
  let offset=3;
  while(offset<=30&&grid.open(at.x+normal.x*offset*sign,at.y+normal.y*offset*sign))offset+=3;
  return offset;
 };
 const a=side(1),b=side(-1);
 if(a>30||b>30||a+b>48||Math.abs(a-b)<5)return at;
 const shift=Math.max(-8,Math.min(8,(a-b)/2));
 const center={x:at.x+normal.x*shift,y:at.y+normal.y*shift};
 return clearLine(grid,previous,center)&&clearLine(grid,center,next)?center:at;
}

function smoothTrail(grid,points){
 const simplified=[points[0]];
 for(let i=0;i<points.length-1;){
  let end=Math.min(i+5,points.length-1);
  while(end>i+1){
   const radius=points.slice(i,end+1).every(({x,y})=>grid.open(x,y,LANE_MARGIN))?LANE_MARGIN:FOOT;
   if(clearLine(grid,points[i],points[end],radius))break;
   end--;
  }
  simplified.push(points[end]);i=end;
 }
 const curve=[simplified[0]];
 for(let i=1;i<simplified.length-1;i++){
  const a=simplified[i-1],b=simplified[i],c=simplified[i+1];
  const before=distance(a,b),after=distance(b,c),radius=Math.min(16,before*.35,after*.35);
  if(radius<2){curve.push(b);continue;}
  const lead=interpolate(b,a,radius/before),tail=interpolate(b,c,radius/after);
  const turn=Array.from({length:7},(_,n)=>{
   const t=n/6;
   return interpolate(interpolate(lead,b,t),interpolate(b,tail,t),t);
  });
  if(clearLine(grid,curve.at(-1),turn[0])&&turn.slice(1).every((p,j)=>clearLine(grid,turn[j],p)))curve.push(...turn);
  else curve.push(b);
 }
 curve.push(simplified.at(-1));
 const centered=[curve[0]];
 for(let i=1;i<curve.length;i++){
  const a=curve[i-1],b=curve[i],length=distance(a,b),count=Math.max(1,Math.ceil(length/STEP));
  for(let j=1;j<=count;j++)centered.push(interpolate(a,b,j/count));
 }
 for(let i=1;i<centered.length-1;i++)centered[i]=centerInPassage(grid,centered[i-1],centered[i],centered[i+1]);
 const dots=[curve[0]];
 let remainder=STEP,covered=0;
 for(let i=1;i<centered.length;i++){
  const a=centered[i-1],b=centered[i],length=distance(a,b);
  for(;remainder<=length;remainder+=STEP){
   const dot=interpolate(a,b,remainder/length);
   if(!clearLine(grid,dots.at(-1),dot)){
    for(let j=covered+1;j<i;j++)if(distance(dots.at(-1),centered[j])>.5)dots.push(centered[j]);
   }
   dots.push(dot);covered=i-1;
  }
  remainder-=length;
 }
 const end=centered.at(-1);
 if(!clearLine(grid,dots.at(-1),end)){
  for(let j=covered+1;j<centered.length-1;j++)if(distance(dots.at(-1),centered[j])>.5)dots.push(centered[j]);
 }
 if(distance(dots.at(-1),end)>1)dots.push(end);
 else dots[dots.length-1]=curve.at(-1);
 return dots;
}

function addCandidate(queue,node){
 let i=queue.length;queue.push(node);
 while(i>0){
  const parent=(i-1)>>1;
  if(queue[parent].rank<=node.rank)break;
  queue[i]=queue[parent];i=parent;
 }
 queue[i]=node;
}

function nextCandidate(queue){
 const first=queue[0],last=queue.pop();
 if(!queue.length)return first;
 let i=0;
 for(let child=1;child<queue.length;child=i*2+1){
  if(child+1<queue.length&&queue[child+1].rank<queue[child].rank)child++;
  if(queue[child].rank>=last.rank)break;
  queue[i]=queue[child];i=child;
 }
 queue[i]=last;
 return first;
}

function routeSolver(g,startFloor,start,target){
 const grids=new Map(),choices=[];
 function grid(floor){
  if(grids.has(floor))return grids.get(floor);
  const map=hogwartsMap(floor);
  if(!map)return null;
  const cols=Math.floor(map.width/STEP),rows=Math.floor(map.height/STEP),size=cols*rows;
  const clearance=new Int8Array(size),costs=new Float64Array(size);
  const gallery=floor===MOVING_GALLERY;
  const open=(x,y,radius=FOOT)=>gallery?Boolean(movingStairsLandingAt(x,y,radius)):
   !hogwartsBlocked(floor,...worldCoordinates(x,y),radius,g.trainTest.time,g.trainTest.design);
  const ports=floor===HOGWARTS_TUNNEL_ROOM?[{...map.entrances.castle,arrival:map.entrances.castle.spawn,to:HOGWARTS_SECOND_FLOOR,toPort:'statue',reach:64}]:map.ports||[];
  const created={floor,map,cols,rows,clearance,costs,open,ports,portApproaches:new Map()};
  grids.set(floor,created);
  return created;
 }
 const key=(grid,x,y)=>y*grid.cols+x;
 const point=(grid,x,y)=>({x:x*STEP+STEP/2,y:y*STEP+STEP/2,floor:grid.floor});
 function valid(grid,x,y){
  if(x<0||y<0||x>=grid.cols||y>=grid.rows)return false;
  const i=key(grid,x,y),p=point(grid,x,y);
  if(!grid.clearance[i])grid.clearance[i]=grid.open(p.x,p.y,LANE_CLEARANCE)?3:
   grid.open(p.x,p.y,LANE_MARGIN)?2:grid.open(p.x,p.y)?1:-1;
  return grid.clearance[i]>0;
 }
 function closest(grid,at){
  if(!grid||!at)return null;
  const x=Math.floor(at.x/STEP),y=Math.floor(at.y/STEP);
  let best=null,bestDistance=Infinity;
  for(const dy of offsetOptions)for(const dx of offsetOptions){
   const a=x+dx,b=y+dy,p=point(grid,a,b),distance=Math.hypot(at.x-p.x,at.y-p.y);
   if(distance>=bestDistance||!valid(grid,a,b))continue;
   if(grid.open(at.x,at.y)&&!clearLine(grid,at,p))continue;
   best={grid,x:a,y:b};bestDistance=distance;
  }
  return best;
 }
 function queue(node,parent,length=1,transition=null){
  if(!node)return;
  const {grid,x,y}=node,i=key(grid,x,y);
  const cost=(parent?.cost||0)+length;
  if(grid.costs[i]&&grid.costs[i]<=cost)return;
  grid.costs[i]=cost;
  addCandidate(choices,{...node,parent,transition,cost,rank:cost+estimate(grid,point(grid,x,y))});
 }
 function goal(p){
  if(p.floor!==target.floor)return false;
  if(!target.shape)return Math.hypot(p.x-target.x,p.y-target.y)<28;
  const {x1,x2,y1,y2}=target.shape;
  return p.x>x1*CASTLE_SCALE+8&&p.x<x2*CASTLE_SCALE-8&&p.y>y1*CASTLE_SCALE+8&&p.y<y2*CASTLE_SCALE-8&&
   hogwartsCastleRoomAt(target.floor,p.x,p.y)===target.authoredName;
 }
 function arrival(port){
  const next=grid(port.to);
  if(!next)return null;
  const spawn=port.to===HOGWARTS_TUNNEL_ROOM?next.map.entrances[port.toPort]?.spawn:
   next.ports.find(candidate=>candidate.id===port.toPort)?.arrival;
  const node=closest(next,spawn);
  return node&&{node,anchor:next.open(spawn.x,spawn.y)?spawn:point(next,node.x,node.y)};
 }
 function approach(grid,port){
  if(grid.portApproaches.has(port))return grid.portApproaches.get(port);
  const heading=port.arrival||port,length=distance(port,heading);
  let anchor=null;
  for(const offset of [13,9,18,5,23,0]){
   const place=length?interpolate(port,heading,offset/length):port;
   if(grid.open(place.x,place.y)&&grid.ports.every(other=>other===port||distance(place,other)>=distance(place,port))){
    anchor=place;break;
   }
  }
  grid.portApproaches.set(port,anchor);
  return anchor;
 }
 // Estimate the remaining distance through linked landings before sampling full walk masks.
 const links=[...new Set(destinations.map(room=>room.floor))].flatMap(floor=>{
  const from=grid(floor);
  return from.ports.flatMap(port=>{
   const to=arrival(port),exit=to&&approach(from,port);
   return exit?[{from,to:to.node.grid,exit,entry:to.anchor,remaining:Infinity}]:[];
  });
 });
 const gallery=grid(MOVING_GALLERY);
 for(const pair of galleryLinks)for(const [i,a] of pair.entries()){
  const b=pair[1-i];
  links.push({from:gallery,to:gallery,exit:{x:a[0],y:a[1]},entry:{x:b[0],y:b[1]},remaining:Infinity});
 }
 const routesByGrid=new Map([...grids.values()].map(from=>[from,links.filter(link=>link.from===from)]));
 for(let pass=0;pass<links.length;pass++){
  let updated=false;
  for(const link of links){
   const cost=1+estimate(link.to,link.entry);
   if(cost<link.remaining){link.remaining=cost;updated=true;}
  }
  if(!updated)break;
 }
 function estimate(grid,p){
  let remaining=grid.floor===target.floor?goalDistance(p):Infinity;
  for(const link of routesByGrid.get(grid)||[]){
   remaining=Math.min(remaining,distance(p,link.exit)/STEP+link.remaining);
  }
  return remaining;
 }
 function goalDistance(p){
  if(!target.shape)return Math.max(0,distance(p,target)-24)/STEP;
  const {x1,y1,x2,y2}=target.shape;
  const dx=Math.max(0,x1*CASTLE_SCALE+8-p.x,p.x-(x2*CASTLE_SCALE-8));
  const dy=Math.max(0,y1*CASTLE_SCALE+8-p.y,p.y-(y2*CASTLE_SCALE-8));
  return Math.hypot(dx,dy)/STEP;
 }
 queue(closest(grid(startFloor),start),null);
 while(choices.length){
  const node=nextCandidate(choices),{grid,x,y}=node,p=point(grid,x,y);
  if(node.cost!==grid.costs[key(grid,x,y)])continue;
  if(goal(p)){
   const reversed=[];
   for(let n=node;n;n=n.parent)reversed.push(n);
   const segments=[];
   for(const {grid,x,y,transition} of reversed.reverse()){
    if(transition?.exit)segments.at(-1).points.push(transition.exit);
    if(!segments.length||transition)segments.push({floor:grid.floor,points:transition?.entry?[transition.entry]:[]});
    segments.at(-1).points.push(point(grid,x,y));
   }
   segments[0].points.unshift(start);
   for(const segment of segments)segment.points=smoothTrail(grids.get(segment.floor),segment.points);
   return segments;
  }
  for(const [dx,dy] of directions){
   const next=point(grid,x+dx,y+dy);
   if(!valid(grid,x+dx,y+dy)||!clearLine(grid,p,next))continue;
   const squeeze=3-grid.clearance[key(grid,x+dx,y+dy)];
   queue({grid,x:x+dx,y:y+dy},node,Math.hypot(dx,dy)+squeeze*.48);
  }
  for(const port of grid.ports){
   if(!port.to||distance(port,p)>(port.reach??37))continue;
   const exit=approach(grid,port),dest=exit&&distance(p,exit)<STEP*1.7&&clearLine(grid,p,exit)&&arrival(port);
   if(dest)queue(dest.node,node,1+distance(p,exit)/STEP,{exit,entry:dest.anchor});
  }
  if(grid.floor===MOVING_GALLERY)for(const pair of galleryLinks)for(const [i,a] of pair.entries()){
   if(Math.hypot(p.x-a[0],p.y-a[1])>=STEP)continue;
   const b=pair[1-i];queue(closest(grid,{x:b[0],y:b[1]}),node,1,{});
  }
 }
 return null;

}

function worldCoordinates(x,y){
 const point=hogwartsWorldPoint({x,y});
 return [point.x,point.y];
}

export function startHogwartsDirections(g,p,id){
 const destination=destinations.find(room=>room.id===id),floor=g.trainTest.design.activeRoom;
 if(!destination||!hogwartsMap(floor))return null;
 const segments=routeSolver(g,floor,hogwartsLocalPoint(p),destination);
 if(!segments)return null;
 during.set(p,{destination,segments,index:0,lastOn:g.time,startedAt:g.time});
 return destination;
}

export function hogwartsDirectionTrail(p){return during.get(p)||null;}

const closeTo=(p,points,distance)=>points.some(at=>Math.hypot(p.x-at.x,p.y-at.y)<distance);

export function tickHogwartsDirections(g,p,floor){
 const route=during.get(p);
 if(!route)return;
 const point=hogwartsLocalPoint(p),segment=route.segments[route.index],next=route.segments[route.index+1];
 if(next?.floor===floor&&(floor!==segment.floor||closeTo(point,next.points.slice(0,4),25)))route.index++;
 const current=route.segments[route.index];
 if(current.floor===floor&&closeTo(point,current.points,OFF_ROUTE))route.lastOn=g.time;
 if(g.time-route.lastOn>=EXPIRE+FADE){during.delete(p);return;}
 if(route.index===route.segments.length-1&&current.floor===floor&&closeTo(point,current.points.slice(-1),13)){
  during.delete(p);g.message?.(`You’ve reached ${route.destination.name}.`);
 }
}

// The existing dots are already ordered from the portrait to the destination.
// Cache cumulative arc length and tangent once per segment: a pulse advances at
// constant world speed through rounded corners and never re-solves the route.
const PULSE_SPEED=72,PULSE_SPACING=96,PULSE_TAIL=32;
function trailPulseGeometry(segment){
 let data=pulseGeometry.get(segment);if(data)return data;
 const points=segment.points,arc=new Float32Array(points.length),tx=new Int8Array(points.length),ty=new Int8Array(points.length);
 for(let i=0;i<points.length;i++){
  if(i)arc[i]=arc[i-1]+distance(points[i-1],points[i]);
  const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],d=distance(a,b)||1;
  tx[i]=Math.round(2*(b.x-a.x)/d);ty[i]=Math.round(2*(b.y-a.y)/d);
 }
 data={arc,tx,ty};pulseGeometry.set(segment,data);return data;
}
// Behind the leading front, the light decays rather than flashing the whole
// route at once. Multiple waves repeat so even a cropped/split viewport shows
// direction; no random calls, canvas gradients, or per-frame geometry rebuild.
export function hogwartsTrailPulseStrength(arc,elapsed){
 const phase=((elapsed*PULSE_SPEED-arc)%PULSE_SPACING+PULSE_SPACING)%PULSE_SPACING;
 return phase>=PULSE_TAIL?0:phase<8?3:phase<18?2:1;
}
export function drawHogwartsDirectionTrails(ctx,g,party,room,view,cameraOwnerIds){
 for(const p of party){
  const route=during.get(p),segment=route?.segments[route.index];
  if(segment?.floor!==room||cameraOwnerIds?.length&&!cameraOwnerIds.includes(p.id))continue;
  const alpha=Math.max(0,Math.min(1,1-(g.time-route.lastOn-EXPIRE)/FADE));
  const primary=p===party[0],color=primary?'#d2a55f':'#81b8b6',glow=primary?'#edcb86':'#b4dfdc',tail=primary?'#f7d483':'#afe5df',beam=primary?'#ffe9a4':'#ddfff8',head=primary?'#fff7d0':'#f4fffa';
  const {arc,tx,ty}=trailPulseGeometry(segment),elapsed=Math.max(0,g.time-(route.startedAt??g.time));
  ctx.save();ctx.globalAlpha*=alpha;
  for(let i=0;i<segment.points.length;i++){
   const at=segment.points[i];if(at.x<view.left||at.x>view.right||at.y<view.top||at.y>view.bottom)continue;
   const x=Math.round(at.x),y=Math.round(at.y),strength=hogwartsTrailPulseStrength(arc[i],elapsed);
   ctx.fillStyle='#392817b2';ctx.fillRect(x-3,y-1,7,3);
   ctx.fillStyle=strength>=2?beam:strength===1?tail:color;ctx.fillRect(x-2,y,5,2);ctx.fillRect(x-1,y-1,3,4);
   ctx.fillStyle=strength===3?head:glow;ctx.fillRect(x-1,y,3,1);
   if(strength===3){ctx.fillRect(x+tx[i]-1,y+ty[i]-1,3,2);ctx.fillRect(x+tx[i]+Math.sign(tx[i]),y+ty[i]+Math.sign(ty[i]),1,1);}
  }
  ctx.restore();
 }
}

export function drawHogwartsRoomBanner(ctx,g,p,name,w){
 if(!p||!name)return;
 let state=roomBanners.get(p);
 if(state?.name!==name){state={name,since:g.time};roomBanners.set(p,state);}
 const age=g.time-state.since;
 if(age>4.1)return;
 const alpha=Math.min(1,age*8+.15,(4.1-age)*2.3),x=Math.round(w/2),y=34;
 ctx.save();ctx.globalAlpha*=alpha;ctx.font='700 13px system-ui';ctx.textAlign='center';
 const labelWidth=Math.min(w-16,Math.ceil(ctx.measureText(name).width)+38);
 ctx.fillStyle='#192521ef';ctx.fillRect(x-labelWidth/2,y,labelWidth,23);
 ctx.fillStyle='#c6a46d';ctx.fillRect(x-labelWidth/2+8,y,labelWidth-16,1);ctx.fillRect(x-labelWidth/2+8,y+22,labelWidth-16,1);
 ctx.fillStyle='#fff0c8';ctx.fillText(name,x,y+16,labelWidth-10);
 ctx.restore();
}
