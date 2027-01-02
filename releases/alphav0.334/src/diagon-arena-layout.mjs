export const DIAGON_ARENA_ROOM='diagon-arena';
export const ARENA_BOUNDS={x:7410,y:4389,w:974,h:731};
// The irregular masonry boundary and recessed circulation follow the annotated atlas.
export const ARENA_OUTER=Object.freeze([{"x":7429,"y":4555},{"x":7562,"y":4446},{"x":7564,"y":4375},{"x":7593,"y":4375},{"x":7593,"y":4438},{"x":7722,"y":4441},{"x":7841,"y":4441},{"x":7951,"y":4449},{"x":7951,"y":4372},{"x":7980,"y":4372},{"x":7980,"y":4451},{"x":8034,"y":4497},{"x":8113,"y":4497},{"x":8112,"y":4649},{"x":8155,"y":4654},{"x":8183,"y":4597},{"x":8321,"y":4597},{"x":8333,"y":4649},{"x":8362,"y":4655},{"x":8373,"y":4693},{"x":8372,"y":4818},{"x":8368,"y":4863},{"x":8370,"y":4994},{"x":8137,"y":4998},{"x":8123,"y":5053},{"x":8076,"y":5055},{"x":8068,"y":5101},{"x":8007,"y":5101},{"x":8007,"y":5087},{"x":7561,"y":5087},{"x":7492,"y":5058},{"x":7434,"y":5024},{"x":7439,"y":4963},{"x":7436,"y":4892},{"x":7432,"y":4826},{"x":7434,"y":4751},{"x":7439,"y":4621}].map(Object.freeze));
export const ARENA_PIT=Object.freeze([{"x":7510,"y":4593},{"x":7614,"y":4515},{"x":7675,"y":4510},{"x":7894,"y":4511},{"x":7944,"y":4520},{"x":8054,"y":4612},{"x":8042,"y":4827},{"x":8027,"y":4852},{"x":7917,"y":4916},{"x":7664,"y":4916},{"x":7530,"y":4830},{"x":7493,"y":4787},{"x":7493,"y":4634}].map(Object.freeze));
export const ARENA_DECK_HEIGHT=14,ARENA_PIT_RAMP=24;
function polygonDistance(vertices,x,y){
 let inside=false,d2=Infinity;
 for(let i=0,j=vertices.length-1;i<vertices.length;j=i++){
  const a=vertices[j],b=vertices[i],dx=b.x-a.x,dy=b.y-a.y;
  if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)inside=!inside;
  const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));
  d2=Math.min(d2,(x-a.x-t*dx)**2+(y-a.y-t*dy)**2);
 }
 return (inside?1:-1)*Math.sqrt(d2);
}
export const arenaFloorContains=(x,y,r=0)=>polygonDistance(ARENA_OUTER,x,y)>=r;
export function arenaFloorHeight(x,y){
 if(onArenaRing({x,y}))return ARENA_DECK_HEIGHT;
 const isGate=Math.abs(y-ARENA_RING_GATE.y)<(ARENA_RING_GATE.bottom-ARENA_RING_GATE.top)/2;
 if(isGate&&x>=ARENA_RING_GATE.x&&x<=ARENA_RING_GATE.x+ARENA_PIT_RAMP){
  return ARENA_DECK_HEIGHT*(1-(x-ARENA_RING_GATE.x)/ARENA_PIT_RAMP);
 }
 const d=polygonDistance(ARENA_PIT,x,y);
 return ARENA_DECK_HEIGHT*Math.max(0,1-Math.max(0,d)/ARENA_PIT_RAMP);
}
export const arenaFloorProjection=(x,y)=>ARENA_DECK_HEIGHT-arenaFloorHeight(x,y);
export function recoverArenaPosition(p){
 if(p.arenaLayoutRevision===2)return false;p.arenaLayoutRevision=2;
 if(!diagonArenaBlocked(p.x,p.y,8))return false;
 for(let r=8;r<=200;r+=8)for(let n=0;n<16;n++){
  const angle=n*Math.PI/8,x=Math.round(p.x+Math.cos(angle)*r),y=Math.round(p.y+Math.sin(angle)*r);
  if(!diagonArenaBlocked(x,y,8)){p.x=x;p.y=y;return true;}
 }
 p.x=ARENA_ARRIVAL.x;p.y=ARENA_ARRIVAL.y;return true;
}
export const ARENA_RING={x:7556,y:4558,w:440,h:298};
export const ARENA_RING_GATE={x:7996,y:4707,top:4681,bottom:4733};
export const ARENA_RING_VERTICES=[
 {x:7644,y:4558},{x:7908,y:4558},{x:7996,y:4618},{x:7996,y:4796},
 {x:7908,y:4856},{x:7644,y:4856},{x:7556,y:4796},{x:7556,y:4618},
];
const perimeter=ARENA_RING_VERTICES.map((a,i)=>({a,b:ARENA_RING_VERTICES[(i+1)%ARENA_RING_VERTICES.length]}));
export const ARENA_FENCE_EDGES=perimeter.flatMap(({a,b})=>a.x===ARENA_RING_GATE.x&&b.x===a.x
 ?[{a,b:{x:a.x,y:ARENA_RING_GATE.top}},{a:{x:a.x,y:ARENA_RING_GATE.bottom},b}]
 :[{a,b}]);
export const ARENA_FENCE_RADIUS=2.5;
export const ARENA_SEATING=[
 {id:'north',x:7776,y:4507,w:212,h:24,seats:7,axis:'x',face:0},
 {id:'south',x:7776,y:4895,w:212,h:24,seats:7,axis:'x',face:4},
 {id:'west',x:7506,y:4711,w:32,h:128,seats:4,axis:'y',face:6},
];
export const ARENA_RACK={x:8075,y:4527,w:62,h:15};
export const ARENA_TORCHES=[[7624,4545],[7930,4545],[7549,4688],[7549,4762],[8010,4666],[8010,4749],[7625,4874],[7919,4874]];
export const ARENA_ARRIVAL={x:8032,y:5016,faceX:0,faceY:-1};
export const ARENA_STAIRS={x:8032,y:5087};
export const ARENA_COUNTER={x:8152,y:4694,w:168,h:17};
export const ARENA_BAR={x:ARENA_COUNTER.x+84,y:ARENA_COUNTER.y-10};
export const ARENA_BAR_SERVICE={x:ARENA_BAR.x,y:ARENA_COUNTER.y+33};
export const ARENA_DESK={kind:'registration',x:7894,y:5032,w:70,h:26};
export const ARENA_REGISTRATION={x:ARENA_DESK.x+35,y:ARENA_DESK.y+40};
export const ARENA_ENTRANCES={
 'meridian-hall':{x:7490,y:3661,arrival:{x:7490,y:3705,faceX:0,faceY:1}},
};
export const ARENA_FURNITURE=[
 ARENA_DESK,
 {kind:'post',x:7580,y:4547,w:20,h:22},
 {kind:'post',x:8019,y:4547,w:20,h:22},
 {kind:'post',x:7580,y:4900,w:20,h:22},
 {kind:'post',x:8341,y:4900,w:20,h:22},
 ...[[8090,4852],[8115,4852],[8240,4852],[8265,4852],[8150,4937],[8245,4937]].map(([x,y])=>({kind:'stool',x,y,w:16,h:12})),
 {kind:'table',x:8080,y:4810,w:59,h:35},
 {kind:'table',x:8232,y:4810,w:59,h:35},
 {kind:'table',x:8176,y:4927,w:59,h:35},
];
const obstacles=[ARENA_COUNTER,{...ARENA_RACK,x:ARENA_RACK.x-ARENA_RACK.w/2,y:ARENA_RACK.y-5},
 ...ARENA_FURNITURE,...ARENA_SEATING.map(({x,y,w,h})=>({x:x-w/2,y:y-h/2,w,h}))];

export const inDiagonArena=g=>g.trainTest?.design.activeRoom===DIAGON_ARENA_ROOM;
export const onArenaRing=({x,y})=>perimeter.every(({a,b})=>(b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x)>0);
export function arenaFighter(g,p){
 if(p?.arenaLeagueSafeUntil>(g.trainTest?.time??0))return false;
 const gate=g.trainTest?.arena?.leagueGate;if(gate&&(gate.phase!=='active'||p?.id!==gate.ownerId))return false;
 return Boolean(inDiagonArena(g)&&p?.arenaVisit&&p.arenaVisit===g.trainTest.arena?.visit&&p.hp>0&&!p.room&&onArenaRing(p));
}

export function arenaShotPermit(p){
 return p.arenaVisit&&onArenaRing(p)?{arenaVisit:p.arenaVisit,...(p.arenaLeagueBout?{arenaLeagueBout:p.arenaLeagueBout}:{})}:{};
}

export function arenaPlayerSource(g,source){
 if(!source)return null;
 return (g.players||[]).find(p=>p===source||source.owner!=null&&p.id===source.owner)||null;
}

export function arenaCanFight(g,source,target){
 if(g.trainTest?.arena?.leagueGate)return false;
 const attacker=arenaPlayerSource(g,source);
 return attacker!==target&&arenaFighter(g,attacker)&&arenaFighter(g,target)&&
  (source===attacker||source.arenaVisit===attacker.arenaVisit&&onArenaRing(source));
}

export function diagonArenaBlocked(x,y,radius=7){
 const b=ARENA_BOUNDS;
 if(x-radius<b.x||y-radius<b.y||x+radius>b.x+b.w||y+radius>b.y+b.h||!arenaFloorContains(x,y,radius))return true;
 if(obstacles.some(o=>{
  const dx=x-Math.max(o.x,Math.min(x,o.x+o.w)),dy=y-Math.max(o.y,Math.min(y,o.y+o.h));
  return dx*dx+dy*dy<radius*radius;
 }))return true;
 const torchReach=radius+6;
 if(ARENA_TORCHES.some(([tx,ty])=>(tx-x)**2+(ty-y)**2<torchReach*torchReach))return true;
 const reach=radius+ARENA_FENCE_RADIUS;
 if(x<ARENA_RING.x-reach||x>ARENA_RING.x+ARENA_RING.w+reach||y<ARENA_RING.y-reach||y>ARENA_RING.y+ARENA_RING.h+reach)return false;
 return ARENA_FENCE_EDGES.some(({a,b})=>{
  const ex=b.x-a.x,ey=b.y-a.y;
  const t=Math.max(0,Math.min(1,((x-a.x)*ex+(y-a.y)*ey)/(ex*ex+ey*ey)));
  const dx=x-a.x-ex*t,dy=y-a.y-ey*t;
  return dx*dx+dy*dy<=reach*reach;
 });
}
