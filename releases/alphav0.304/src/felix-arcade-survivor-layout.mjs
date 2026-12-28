// Authored trunk and destination branches; no tiled graph or isolated cell dots.
// The coordinate sketch uses the original map proportions, doubled in world
// pixels. Only interior waypoints receive small seeded variation.
import {huntBuildings,HUNT_WORLD_WIDTH,HUNT_WORLD_HEIGHT} from './felix-arcade-survivor-world.mjs';
const W=HUNT_WORLD_WIDTH,H=HUNT_WORLD_HEIGHT,S=2;
const cache=new WeakMap();
const hash=(x,y,s)=>((Math.imul(x+357,0x45d9f3b)^Math.imul(y+83,0x119de1f3)^Math.imul(s+31,0x27d4eb2d))>>>0);
function build(id){
 const layout={id};
 const buildings=huntBuildings(layout);
 const door=i=>{const b=buildings[i];return [(b.x+b.w/2)/2,(b.y+b.h+3)/2]};
 const fork=[560,352],west=[407,344],lakeFork=[365,565],east=[800,342],north=[650,225],south=[670,540];
 const routes=[
  {width:9,points:[fork,[508,332],[456,318],west,[338,324],[279,344],[221,375],[171,381],door(1)]},
  {width:6,points:[west,[385,284],[407,246],[436,230],door(0)]},
  {width:6,points:[[338,324],[293,285],[252,220],[217,195],[200,158]]},
  {width:9,points:[fork,[616,365],[682,347],[734,318],east,[854,325],[901,307],[949,302],door(3)]},
  {width:6,points:[east,[803,278],[842,212],[880,181],[914,164]]},
  {width:6,points:[fork,[602,310],[624,265],north,[688,202],[714,155]]},
  {width:9,points:[fork,[579,410],[552,463],[601,509],south,[713,564],[766,530],[835,510],[907,528],[927,538]]},
  {width:7,points:[south,[698,587],[679,620],door(2)]},
  {width:6,points:[[601,509],[553,543],[483,548],[429,575],lakeFork,[307,573],[248,562],[171,540]]},
  {width:6,points:[[907,528],[947,552],[1003,523],door(4)]},
  {width:5,points:[[221,375],[186,435],[158,479],[171,540]]}
 ];
 const shared=new Map();for(const r of routes)for(const p of r.points){const key=p.join(',');shared.set(key,(shared.get(key)||0)+1)}
 layout.routes=Object.freeze(routes.map(r=>Object.freeze({width:r.width,points:Object.freeze(r.points.map((p,i)=>{
  const h=hash(Math.round(p[0]),Math.round(p[1]),id),fixed=i===0||i===r.points.length-1||shared.get(p.join(','))>1;
  return Object.freeze({x:p[0]*2+(fixed?0:(h%19-9)),y:p[1]*2+(fixed?0:((h>>>8)%19-9))});
 }))})));
 // Quiet ruins are placed intentionally away from the route graph.
 layout.ruins=Object.freeze([[124,112],[330,220],[480,100],[706,87],[1000,110],[987,335],[1080,581],[720,620],[425,654],[78,593],[110,246],[515,480]].map((p,i)=>Object.freeze({x:p[0]*2+(hash(...p,id)%17-8),y:p[1]*2,variant:(i+id)%3})));
 return Object.freeze(layout);
}
export const SURVIVOR_LAYOUTS=Object.freeze(Array.from({length:10},(_,i)=>build(27031+i*7919)));
export function survivorLayout(seed){return SURVIVOR_LAYOUTS[(Number(seed)>>>0)%SURVIVOR_LAYOUTS.length]}
function spline(a,b,c,d,t){const t2=t*t,t3=t2*t;return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3)}
function pathMask(layout){
 if(cache.has(layout))return cache.get(layout);
 const cols=Math.ceil(W/S),rows=Math.ceil(H/S),bits=new Uint8Array(cols*rows);
 for(const r of layout.routes)for(let i=0;i<r.points.length-1;i++){
  const a=r.points[Math.max(i-1,0)],b=r.points[i],c=r.points[i+1],d=r.points[Math.min(i+2,r.points.length-1)],n=Math.ceil(Math.hypot(c.x-b.x,c.y-b.y)/1.4);
  for(let k=0;k<=n;k++){
   const t=k/n,x=spline(a.x,b.x,c.x,d.x,t),y=spline(a.y,b.y,c.y,d.y,t);
   const width=r.width+1.6*Math.sin(x*.029+y*.017)+.9*Math.cos(x*.061-y*.045);
   for(let gy=Math.max(0,Math.floor((y-width-2)/S));gy<Math.min(rows,Math.ceil((y+width+2)/S));gy++)for(let gx=Math.max(0,Math.floor((x-width-2)/S));gx<Math.min(cols,Math.ceil((x+width+2)/S));gx++){
    const q=Math.hypot(gx*S+1-x,gy*S+1-y),edge=width+(hash(gx,gy,layout.id)%3-1)*.48;
    if(q<=edge)bits[gy*cols+gx]=1;
   }
  }
 }
 const o={cols,rows,bits};cache.set(layout,o);return o;
}
export function survivorPathAt(layout,x,y){
 if(x<0||y<0||x>=W||y>=H)return false;
 const m=pathMask(layout);return !!m.bits[Math.floor(y/S)*m.cols+Math.floor(x/S)];
}
