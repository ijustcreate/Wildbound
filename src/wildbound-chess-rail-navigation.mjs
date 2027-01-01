// Presentation-only sideline packing and small, deterministic walking paths.
// No chess position, move history, input or rules are read or written here.
import {CHESS_BOARD_RIM,CHESS_PHONE_RIM} from './wildbound-chess-view.mjs';
const DEFAULT={left:-72,right:464,top:-44,bottom:314};
// Captured figures are intentionally miniature, distinct from active pieces.
// This is the absolute scale: density may reduce it only when needed.
export const CAPTURED_SCALE=.76;
const SLOTS=[7,3,11,1,9,5,13,0,8,4,12,2,10,6,14];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function railCell(side,i){
 const slot=SLOTS[i]??i;
 return [side==='w'?(slot%2?-.90:-1.72):(slot%2?8.90:9.72),4+(slot-7)*.42];
}
function hull(points){
 const p=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const side=ps=>{const out=[];for(const v of ps){while(out.length>1&&cross(out.at(-2),out.at(-1),v)<=0)out.pop();out.push(v);}out.pop();return out;};
 return side(p).concat(side(p.slice().reverse()));
}
export function railBoardPolygon(view,bounds={},meadow=false){
 const rim=meadow?0:bounds.phone?CHESS_PHONE_RIM:CHESS_BOARD_RIM;
 const lower=meadow?0:bounds.phone?3:10;
 const points=[[-rim,-rim],[-rim,8+rim],[8+rim,8+rim],[8+rim,-rim]].map(([x,y])=>view.point(x,y));
 return hull(points.concat(points.map(([x,y])=>[x,y+lower])));
}
function geometry(view,bounds,meadow,scale){
 const b={...DEFAULT,...bounds},poly=railBoardPolygon(view,b,meadow);
 // Broadest standard spectator (crown/horse/shield) fits this conservative
 // footprint. The canvas clip is only a last safety net, not the layout.
 const rx=27*scale+1,above=35*scale+2,below=8*scale+1;
 const axes=[[1,0],[0,1],...poly.map((a,i)=>{const z=poly[(i+1)%poly.length],dx=z[0]-a[0],dy=z[1]-a[1],d=Math.hypot(dx,dy)||1;return [-dy/d,dx/d];})].map(([ux,uy])=>{
  const p=poly.map(([x,y])=>x*ux+y*uy);return {ux,uy,lo:Math.min(...p),hi:Math.max(...p)};
 });
 const valid=({x,y})=>{
  if(x-rx<b.left||x+rx>b.right||y-above<b.top||y+below>b.bottom)return false;
  if(b.meadow&&Math.hypot((x-196)/b.meadow.rx,(y-135)/b.meadow.ry)>.94)return false;
  const cy=y+(below-above)/2,hy=(above+below)/2;
  return axes.some(({ux,uy,lo,hi})=>{
   const mid=x*ux+cy*uy,r=Math.abs(ux)*rx+Math.abs(uy)*hy;
   return mid+r<lo-1||mid-r>hi+1;
  });
 };
 return {b,poly,valid,scale,rx,above,below};
}
const spacing=(a,b,s)=>Math.hypot((a.x-b.x)/(22*s+1),(a.y-b.y)/(15*s+1));
function packing(view,bounds,meadow,scale,need){
 const g=geometry(view,bounds,meadow,scale),{b,valid,rx,above,below}=g;
 const dx=23*scale+1,dy=16*scale+1,points=[];
 // Fixed center-relative lattice avoids accumulating a bias toward a screen
 // edge. Adjacent rows stagger their feet for a natural readable crowd.
 let row=0;for(let y=b.top+above+1;y<=b.bottom-below;y+=dy,row++){
  for(let x=b.left+rx+1+(row%2?dx*.5:0);x<=b.right-rx;x+=dx){
   const q={x,y};if(!valid(q))continue;
   const [col]=view.cell(x,y-7);q.side=col<4?'w':'b';points.push(q);
  }
 }
 const home={w:[],b:[]};const used=[];
 for(let i=0;i<15;i++)for(const side of ['w','b']){
  if(i>=need[side])continue;
  const [tx,ty]=view.point(...railCell(side,i));let best=null,score=Infinity;
  for(const q of points){
   if(q.side!==side||used.some(a=>spacing(a,q,scale)<.999))continue;
   const d=(q.x-tx)**2+(q.y-(ty+7))**2;if(d<score){best=q;score=d;}
  }
  if(!best)return null;home[side].push(best);used.push(best);
 }
 return {...g,home};
}
export function createRailLayout(view,bounds,meadow,need={w:15,b:15}){
 for(const scale of [CAPTURED_SCALE,.7,.6,.52,.45,.38,.32,.28]){
  const result=packing(view,bounds,meadow,scale,need);if(result)return result;
 }
 // Extreme tiny / momentarily detached responsive layout: never push a
 // spectator onto a rank or on top of another actor. Refit next render.
 const g=geometry(view,bounds,meadow,.28);return {...g,home:{w:[],b:[]}};
}
// At the handheld's straight-on 45° detents, the previous square-only
// fit could leave space for a full crowd only at 32% sprite size. Reserve
// the smallest stable extra margin that fits 70% spectators. This uses
// the measured playable column, not the window; regular sets are untouched.
export function railLandscapeFit(view,width,height,meadow,need){
 const key=[...view.point(0,0),...view.point(8,0),width,height,view.scale,view.offsetY,meadow?1:0,need.w,need.b].map(v=>Number(v).toFixed(2)).join('/');
 for(const factor of [1,.96,.92,.88,.84,.8,.76,.72]){
  const scale=view.scale*factor,offset=view.offsetY*factor,hw=width/(2*scale),hh=height/(2*scale);
  const b={left:Math.max(-72,196-hw),right:Math.min(464,196+hw),
   top:Math.max(-44,135-hh-offset/scale),bottom:Math.min(314,135+hh-offset/scale),phone:true};
  if(meadow)b.meadow={rx:Math.max(171,Math.min(246,Math.floor(width/(2*scale))-20)),ry:view.rankScale>1.05?152:116};
  if(packing(view,b,meadow,.7,need))return {factor,key};
 }
 return {factor:.72,key};
}
export function railLayoutKey(view,bounds,meadow,need){
 const b={...DEFAULT,...bounds};return [...view.point(0,0),...view.point(8,0),b.left,b.right,b.top,b.bottom,b.phone?1:0,b.meadow?.rx||0,b.meadow?.ry||0,meadow?1:0,need.w,need.b].map(v=>Number(v).toFixed(2)).join('/');
}
function open(q,layout,others){return layout.valid(q)&&others.every(a=>spacing(a,q,layout.scale)>=.998);}
function segment(a,b,layout,others){
 const sx=22*layout.scale+1,sy=15*layout.scale+1,dx=(b.x-a.x)/sx,dy=(b.y-a.y)/sy,den=dx*dx+dy*dy;
 for(const q of others){
  const x=(q.x-a.x)/sx,y=(q.y-a.y)/sy,u=den?Math.max(0,Math.min(1,(x*dx+y*dy)/den)):0;
  if(Math.hypot(x-dx*u,y-dy*u)<.999)return false;
 }
 const d=dist(a,b),n=Math.max(1,Math.ceil(d/1.2));
 for(let i=1;i<=n;i++){const t=i/n,q={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};if(!open(q,layout,others))return false;}return true;
}
function route(from,to,layout,others){
 if(segment(from,to,layout,others))return [from,to];
 const s=layout.scale,step=5*s+1,pad=30*s+8;
 const left=Math.min(from.x,to.x)-pad,top=Math.min(from.y,to.y)-pad;
 const cols=Math.ceil((Math.abs(from.x-to.x)+2*pad)/step)+1,rows=Math.ceil((Math.abs(from.y-to.y)+2*pad)/step)+1,N=cols*rows;
 if(N>4800)return null;
 const nodes=Array.from({length:N},(_,i)=>({x:left+(i%cols)*step,y:top+Math.floor(i/cols)*step}));
 const valid=nodes.map(q=>open(q,layout,others)),start=[],goals=new Set();
 for(let i=0;i<N;i++)if(valid[i]){
  const q=nodes[i];if(dist(q,from)<step*1.6&&segment(from,q,layout,others))start.push(i);
  if(dist(q,to)<step*1.6&&segment(q,to,layout,others))goals.add(i);
 }
 if(!start.length||!goals.size)return null;
 const costs=new Float32Array(N).fill(Infinity),parent=new Int32Array(N).fill(-1),closed=new Uint8Array(N),queue=[];
 for(const i of start){costs[i]=dist(from,nodes[i]);queue.push(i);}
 let end=-1;
 for(let k=0;k<N&&queue.length;k++){
  let j=0;for(let q=1;q<queue.length;q++)if(costs[queue[q]]+dist(nodes[queue[q]],to)<costs[queue[j]]+dist(nodes[queue[j]],to))j=q;
  const i=queue.splice(j,1)[0];if(closed[i])continue;closed[i]=1;
  if(goals.has(i)){end=i;break;}
  const x=i%cols,y=Math.floor(i/cols);
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
   const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=cols||ny>=rows)continue;
   const z=ny*cols+nx;if(closed[z]||!valid[z]||!segment(nodes[i],nodes[z],layout,others))continue;
   const c=costs[i]+dist(nodes[i],nodes[z]);if(c>=costs[z])continue;costs[z]=c;parent[z]=i;if(!queue.includes(z))queue.push(z);
  }
 }
 if(end<0)return null;
 const raw=[to];for(let i=end;i>=0;i=parent[i])raw.push(nodes[i]);raw.push(from);raw.reverse();
 const path=[from];for(let i=0;i<raw.length-1;){let j=raw.length-1;while(j>i+1&&!segment(raw[i],raw[j],layout,others))j--;path.push(raw[j]);i=j;}
 return path;
}
const lengthOf=path=>path.slice(1).reduce((v,q,i)=>v+dist(path[i],q),0);
function sample(path,d){
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],len=dist(a,b);if(d<=len||i===path.length-1){const t=Math.min(1,d/(len||1));return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,dx:b.x-a.x,dy:b.y-a.y};}d-=len;
 }
 return {...path[0],dx:0,dy:0};
}
export function planRailScene(scene,people,layout){
 const byId=new Map(people.map(p=>[p.id,p])),actors=scene.actors.map(a=>byId.get(a.id));if(actors.some(a=>!a))return null;
 const host=actors[scene.move==='approach'?1:0],s=layout.scale;
 const nearby=actors.every(a=>dist(a,host)<55*s+7);
 let walks=[],out=0;
 const current=new Map(people.map(p=>[p.id,{x:p.x,y:p.y}]));
 // Reserve vacant arrival homes too; a newly captured figure cannot appear
 // underneath a walker mid-conversation. Other occupied seats act as bodies.
 const vacant=Object.values(layout.home).flat().filter(p=>!people.some(a=>dist(a,p)<.1));
 for(let i=0;i<actors.length;i++){
  const a=actors[i],travels=scene.move==='gather'?i>0:scene.move==='approach'&&i===0;
  if(!travels)continue;
  const from=current.get(a.id),others=[...current].filter(([id])=>id!==a.id).map(([,p])=>p).concat(vacant);
  const targets=[];for(const radius of [1.12,1.48,1.85])for(let j=0;j<16;j++){
   const t=j*Math.PI/8,q={x:host.x+Math.cos(t)*(22*s+1)*radius,y:host.y+Math.sin(t)*(15*s+1)*radius};
   if(open(q,layout,others)&&dist(q,from)>4*s)targets.push(q);
  }
  targets.sort((x,y)=>dist(x,from)-dist(y,from));
  let path=null,len=Infinity;for(const target of targets.slice(0,10)){
   if(dist(target,from)>95*s+8)continue;const p=route(from,target,layout,others);
   if(p){const l=lengthOf(p);if(l<len){path=p;len=l;}}
  }
  if(!path||len>105*s+8){
   // Dense crowd has no route, not permission to glide through an actor.
   // Only speak in place if the group is already close enough.
   if(!nearby)return null;walks=[];out=0;break;
  }
  const duration=Math.max(220,len/(27*s+3)*1000);
  walks.push({id:a.id,path,len,start:out,duration});out+=duration+70;current.set(a.id,path.at(-1));
 }
 if(scene.move==='none'&&!nearby)return null;
 const talk=scene.move==='gather'?2450:2000;let end=out+talk;
 for(const walk of walks.slice().reverse()){walk.returnAt=end;end+=walk.duration+70;}
 return {walks,out,talk,duration:end};
}
export function railScenePose(plan,id,elapsed){
 const w=plan.walks.find(a=>a.id===id);if(!w)return null;
 const go=elapsed>=w.start&&elapsed<w.start+w.duration,back=elapsed>=w.returnAt&&elapsed<w.returnAt+w.duration;
 const progress=go?(elapsed-w.start)/w.duration:back?1-(elapsed-w.returnAt)/w.duration:elapsed<w.start||elapsed>=w.returnAt+w.duration?0:1;
 const d=w.len*Math.max(0,Math.min(1,progress)),q=sample(w.path,d);
 if(back){q.dx=-q.dx;q.dy=-q.dy;}
 return {...q,moving:go||back,phase:((back?w.len-d:d)/(12))%1};
}
