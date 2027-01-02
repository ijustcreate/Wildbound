import {yardPads} from './maple-yard-layout.mjs';
import {X,Y,unit,cottages,lots,play,inCottage,onCourtBridge,courtWater,earlyBird} from './maple-court.mjs';
import {earlyBirdStageHeight} from './early-bird-layout.mjs';
import {WILD_HOMESTEAD} from './overlook-maze-layout.mjs';
import {contains} from './maple-court-lots.mjs';
import {PARK_CARS,parkApproach,parkGarageApproach} from './maple-park-layout.mjs';
import {mapleRiverBridgeAt} from './maple-north-river.mjs';

// Each segment ends at its last pair. Earlier pairs are Bezier controls.
export const roads=[[[23,-160],[23,64],[23,119,51,170,53,210],[62,238,62,350],[62,420]],[[-100,64],[122,64],[160,64,175,87,175,130],[175,185,143,210,97,210],[-100,210]],[[-100,321],[62,321]]];
// Every trail runs through to a sidewalk, a bridge or another path.
export const trails=[
 [[95,103],[102,103]],[[119,145],[122,166,128,168]],[[100,126],[104,145,96,159]],[[60,105],[69,109,76,103]],[[28,85],[56,122,100,126],[124,112,142,66]],
 [[39,181],[89,156,100,126],[132,158,163,178]],
 [[100,126],[91,97,96,64]],[[109,119],[130,108,160,111],[176,111]],
 [[146,216],[146,236],[146,271],[146,280,138,282],[131,285,131,297],[133,314,139,334],[144,410]],
 [[320,132],[250,189],[236,210,209,219],[191,228,195,248],[199,275,149,278,191,332],[210,408]],
 [[62,297],[175,297],[187,284,201,292],[217,301,226,301],[236,283,227,269],[212,268,201,292]],
 [[201,292],[211,296]]
];
export const drives=[[[170,91],[177,92,182,93]],[[215,128],[175,128]],[[189,169],[164,169]],[[29,302],[29,321]]];

export const pads=[...PARK_CARS.map(([x,y])=>[x-3.6,y-6,7.2,12]),[183,165,12,8],
 [15,302,35,11],[111,39,10,25],[139,38,4,26]];
export const walks=cottages.map(({entry:e},i)=>{
 const x=(e.x-X(0))/unit,y=(e.y-Y(0))/unit,street=[64,71,175,168,220,216,62,42][i];
 return {line:i===1?[[x,y],[x,36],...parkApproach.slice(1)]:[[x,y],[e.nx?street:x,e.ny?street:y]],width:i===4||i===5?3.9:i?4.5:8};
}).concat([{line:parkGarageApproach,width:7.2},{line:[[145.78,50],[146,54,145.3,59]],width:4.6}]);
export function trace(line){
 const p=new Path2D();
 p.moveTo(...line[0]);
 for(const a of line.slice(1)){
  if(a.length===2)p.lineTo(...a);
  else if(a.length===4)p.quadraticCurveTo(...a);
  else p.bezierCurveTo(...a);
 }
 return p;
}

// Flatten the same curves once for foot contacts, including headless tests.
function strokeTest(line,r,round=true){
 const edges=[];
 let [x,y]=line[0];
 for(const a of line.slice(1)){
  const u=x,v=y,n=a.length===2?1:48;
  for(let i=1;i<=n;i++){
   const t=i/n,s=1-t;
   const point=(p,k)=>n===1?a[k]:a.length===4?s*s*p+2*s*t*a[k]+t*t*a[k+2]:
    s*s*s*p+3*s*s*t*a[k]+3*s*t*t*a[k+2]+t*t*t*a[k+4];
   const b=point(u,0),c=point(v,1),dx=b-x,dy=c-y;
   edges.push({x,y,dx,dy,len:dx*dx+dy*dy});
   x=b;y=c;
  }
 }
 return (x,y)=>edges.some((e,i)=>{
  const u=x-e.x,v=y-e.y,t=(u*e.dx+v*e.dy)/e.len;
  if(!round&&(i===0&&t<0||i===edges.length-1&&t>1))return false;
  const k=Math.min(1,Math.max(0,t));
  return (u-k*e.dx)**2+(v-k*e.dy)**2<=r*r;
 });
}
const streets=roads.map(line=>strokeTest(line,11.35));
const paving=[...drives.map(line=>strokeTest(line,5,false)),
 ...walks.map(({line,width})=>strokeTest(line,width/2,false)),
 ...trails.map(line=>strokeTest(line,2.57))];
export const streetAt=(u,v)=>streets.some(hit=>hit(u,v));
// The villa redraws its own meadow and buildings inside this clip.
export const villaGround={x:WILD_HOMESTEAD.x-480,y:WILD_HOMESTEAD.y-656,w:960,h:1328};
export function courtMeadowAt(x,y){
 if(contains(villaGround,x,y))return false;
 // Keep roots and their short projections clear of thresholds and deck edges.
 for(const b of cottages){
  if(x>=b.left-10&&x<=b.right+10&&y>=b.top-10&&y<=b.front+10)return false;
  if(b.porch&&contains(b.porch,x,y,10))return false;
 }
 return courtWater(x,y)==='grass'&&courtMaterial(x,y)==='grass';
}
export function courtMaterial(x,y){
 if(earlyBirdStageHeight(earlyBird,x,y)>0)return 'wood';
 if(onCourtBridge(x,y)||mapleRiverBridgeAt(x,y))return 'wood';
 for(const b of cottages){
  if(b.porch&&contains(b.porch,x,y))return 'wood';
  if(!inCottage(b,{x,y}))continue;
  if(b.rugs.some(r=>contains(r,x,y)))return 'carpet';
  return b.bathroom&&contains(b.bathroom,x,y)?'tile':'wood';
 }
 for(const l of lots){
  if(l.garage&&contains(l.garage,x,y))return 'stone';
  for(const f of l.props){
   if(f.kind==='sand'&&contains(f,x,y))return 'sand';
   const pad=yardPads[f.kind];
   if(!pad)continue;
   const [dx,dy,w,h]=pad,a=w*10-Math.abs(x-f.cx-dx),b=h*7-Math.abs(y-f.cy-dy);
   if(a>=0&&b>=0&&(a>=20||b>=14))return 'stone';
  }
 }
 const u=(x-X(0))/unit,v=(y-Y(0))/unit;
 for(const [a,b,w] of play){
  if(w>7&&((u-a)/(w*.55+.7))**2+((v-b)/(a===59||a===132?5.4:2.3))**2<=1)return 'sand';
  if(w<=7&&Math.abs(u-a)<=2.9&&Math.abs(v-b)<=1.75)return 'stone';
 }
 if(Math.abs(u-100)+Math.abs(v-126)<=6)return 'tile';
 if(streetAt(u,v)||pads.some(([a,b,w,h])=>u>=a&&v>=b&&u<=a+w&&v<=b+h)||paving.some(hit=>hit(u,v)))return 'stone';
 return 'grass';
}
