import {businesses} from './maple-court.mjs';
import {poleView,anchor,spans} from './maple-power.mjs';
import {cols,rows,sectionRect} from './structure-sections.mjs';
import {bells} from './maple-woodland.mjs';
import {gates} from './maple-court-details.mjs';
import {plantings,lanterns} from './maple-court-square.mjs';
import {residents,standOpen} from './maple-court-people.mjs';
import {drawOutdoorSunShadows} from './outdoor-lighting.mjs';
import {addPixelShadowPolygon} from './pixel-shadow.mjs';
import {wildHomestead} from './wild-homestead-layout.mjs';
import {poleBroken,yardBroken,X,Y,unit,poles,play,bridge,courtStructures,inCottage,doorNear} from './maple-court.mjs';
import {borrower,parking} from './maple-yard-play.mjs';
import {courtSeatPose,swingOffset} from './maple-court-life.mjs';

import {cableHeight,wireBirdCasters} from './wire-sparrows.mjs';
export {cableHeight};

export function courtShadows(c,bounds,g,grove,flowers,plants,grassAt=()=>true){
 const visible=(x,y,r)=>x+r>bounds.left&&x-r<bounds.right&&y+r>bounds.top&&y-r<bounds.bottom;
 const volumes=[],lines=[];
 wireBirdCasters(g,lines);
 function box(x,y,w,h,maxZ,minZ=0,shape='box'){
  if(visible(x,y,Math.max(w,h)/2+maxZ*2))volumes.push({x,y,rx:w/2,ry:h/2,minZ,maxZ,shape});
 }
 const props=[{kind:'structure',lightGeometry:{volumes}}];
 for(const tree of [...grove.values(),...(g.house.trees||[])])if(visible(tree.x,tree.y,550)){
  props.push(tree);
  if(!g.trainTest?.finalGame?.western&&!tree.id)for(const side of [-1,1])box(tree.x+side*29,tree.y+8,24,12,12,0,'round');
 }
 for(const [u,v,,i] of bells)box(X(u),Y(v),i===3?42:31,15,i===3?24:51);
 for(const p of [...lanterns,...gates])box(p.x,p.y,8,8,59);
 for(const p of plantings)if(grassAt(p.x,p.y,19))box(p.x,p.y,28,18,16,0,'round');
 if(!g.trainTest?.finalGame?.western)for(const p of plants)if(visible(p.x,p.y,50))box(p.x,p.y,10,5,p.kind==='short_grass'?6:14,0,'round');
 if(!g.trainTest?.finalGame?.western)for(const [x,y,w] of flowers)if(grassAt(X(x),Y(y),w*.44))box(X(x),Y(y),w,w*.53,19,0,'round');
 for(const [a,b,w] of play){
  const x=X(a),y=Y(b),span=w*unit/2-16;
  if(w<7){box(x,y,w*unit,15,18);box(x,y-7,w*unit,4,34,16);continue;}
  box(x,y,span*2+18,9,95,85);
  for(const side of [-1,1]){
   const u=x+side*span,{dx,dy}=swingOffset(g,a,side),mid=x+side*span*.48;
   for(const sign of [-1,1]){
    lines.push([u+sign*14,y+sign*20,0,u,y,88,8]);
    lines.push([mid+sign*13,y,85,mid+sign*13+dx,y,85-dy,2]);
   }
   box(mid+dx,y,34,8,87-dy,79-dy);
  }
 }
 for(const sign of [-1,1])box(X(bridge[0]),Y(bridge[1]+sign*4),bridge[2]*unit,5,8,4);
 if(!g.trainTest?.finalGame?.western)for(const [i,[a,b]] of poles.entries()){
  const x=X(a),y=Y(b);
  if(poleBroken(g,i))continue;
  const arm=poleView(i);
  box(x,y,15,12,147);box(x+arm.x*.66,y+arm.y*.55,21,16,118,83);
  lines.push([x-arm.x*1.23,y-arm.y*1.23,136,x+arm.x*1.23,y+arm.y*1.23,136,9]);
  for(const side of [-1,1])box(x+side*arm.x,y+side*arm.y,10,10,151,138);
  if(!i||poleBroken(g,i-1))continue;
  const [u,v]=poles[i-1],dx=x-X(u),dy=y-Y(v),length=Math.hypot(dx,dy);
  if(!visible(x-dx/2,y-dy/2,length/2+330))continue;
  for(const side of [-1,1])for(let j=0;j<32;j++){
   const point=t=>{const p=anchor(spans[i-1],t,side);return [p.x,p.y,cableHeight(length,t)];};
   lines.push([...point(j/32),...point((j+1)/32),2.5]);
  }
 }
 const model=courtStructures(g.trainTest.finalGame);
 for(const l of model.lots){
  for(const f of l.fences){
   if(f.destroyed)continue;
   if(!f.sectionDamage)box(f.x+f.w/2,f.y+f.h/2,f.w,f.h,22);
   else for(let i=0;i<cols(f)*rows(f);i++)if(!f.sectionDamage[i]?.broken){
    const {x,y,w,h}=sectionRect(f,i);
    box(x+w/2,y+h/2,w,h,22);
   }
  }
  for(const f of l.props)if(!yardBroken(g,f)&&f.z&&(f.kind!=='scooter'||!borrower(g,f)&&!parking(g).has(f)))box(f.cx,f.cy,f.w,f.h,f.z);
  if(l.garage)for(const wall of l.garage.walls)asset(wall);
 }

 for(const b of g.trainTest.finalGame.western?businesses:model.cottages){
  if(!visible(b.cx,b.front-200,680))continue;
  const open=b.doors.some(d=>d.sectionDamage)||b.walls.some(w=>w.sectionDamage)||g.players.some(p=>!p.room&&(inCottage(b,p)||doorNear(b,p)));
  if(!open){
   box((b.left+b.right)/2,(b.top+b.front)/2,b.right-b.left,b.front-b.top,74);
   if(!b.porch)for(const s of [-1,1])box(b.entry.x+b.entry.ny*s*46,b.entry.y-b.entry.nx*s*46,8,8,53);
  }
  for(const f of [...b.walls,...b.furniture])if(open||f.y>=b.front)asset(f);
 }
 function asset(f){
  if(f.destroyed||f.kind==='rug')return;
  if(f.kind==='shower'){
   box(f.x+f.w-3,f.y+f.h/2,5,f.h,38);
   box(f.x+f.w/2,f.y+f.h-2,f.w,4,38);
   return;
  }
  const z=({wall:38,window:36,porch_post:45,plant:22,bed:14,chair:21,table:18})[f.kind]||20;
  box(f.x+f.w/2,f.y+f.h/2,f.w,f.h,z);
 }
 const home=wildHomestead(g.trainTest.design);
 if(home)for(const f of [...home.walls,...home.furniture])asset(f);
 for(const v of g.house.vehicles||[]){
  const a=v.heading||0;
  for(const k of [-1,0,1])box(v.x-Math.sin(a)*k*v.h*.27,v.y+Math.cos(a)*k*v.h*.27,v.w,v.w*.82,k?24:38,0,'round');
 }
 box(X(29),Y(299),196,140,64);
 if(standOpen(g))box(X(76),Y(101),86,14,48);
 drawOutdoorSunShadows(c,g,props,residents(g).filter(a=>!a.indoors).map(a=>a.courtSeat?courtSeatPose(g,a,a.size):a),{bounds,moonlight:true,extraCasters(mask,dx,dy,step){
  for(const [x,y,z,u,v,h,width] of lines){
   const a=x+dx*z,b=y+dy*z,e=u+dx*h,f=v+dy*h;
   const scale=Math.max(width,step)/2/(Math.hypot(e-a,f-b)||1),i=(f-b)*scale,j=(a-e)*scale;
   addPixelShadowPolygon(mask,[[a+i,b+j],[e+i,f+j],[e-i,f-j],[a-i,b-j]],step,bounds);
  }
 }});
}
