/** Clip native actor silhouettes in desktop coordinates without inspecting
 * window contents. All inputs are the already-authorized rectangle bounds. */
import {desktopGhostFootY} from './wildbound-desktop-ghosts.mjs';
const pool=[],scratch={};let slot=0;
function surface(owner,key,w,h){
 let cv=owner[key];if(!cv)cv=owner[key]=document.createElement('canvas');
 if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
 const c=cv.getContext('2d');c.resetTransform();c.globalAlpha=1;c.globalCompositeOperation='source-over';c.imageSmoothingEnabled=false;c.clearRect(0,0,w,h);return cv;
}
const overlap=(a,b)=>!!b&&a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
const rect=(c,r,x,y)=>{if(r)c.fillRect(Math.floor(r.x-x),Math.floor(r.y-y),Math.ceil(r.width),Math.ceil(r.height));};
const frameRect=(bounds,p)=>({x:bounds.x+p.x,y:bounds.y+p.y,width:p.w,height:p.h});
function path(c,poly,x,y){c.beginPath();poly.forEach(([px,py],i)=>i?c.lineTo(px+x,py+y):c.moveTo(px+x,py+y));c.closePath();}
function masks(p,scene,owner){
 const {bounds,content,frame,holes,platforms}=scene,box=frameRect(bounds,p),{x,y}=box;
 const cover=surface(owner,'cover',p.w,p.h),opening=surface(owner,'opening',p.w,p.h),cc=cover.getContext('2d'),oc=opening.getContext('2d');
 const overlapping=platforms.filter(w=>w.id!==p.platformId&&p.lift<w.heightZ&&overlap(box,w));
 p.covered=!!overlapping.length||overlap(box,frame);
 cc.fillStyle='#fff';for(const w of overlapping)rect(cc,w,x,y);
 if(overlap(box,frame))rect(cc,frame,x,y);
 if(content&&overlap(box,frame)){
  oc.fillStyle='#fff';for(const hole of holes||[]){if(hole.length>=3){path(oc,hole,content.x-x,content.y-y);oc.fill('evenodd');}}
  // Openings are unioned individually, then subtracted from all solid masks.
  cc.globalCompositeOperation='destination-out';cc.drawImage(opening,0,0);cc.globalCompositeOperation='source-over';
 }
 p.cover=cover;p.opening=opening;
}
export function beginDesktopBodyFrame(){slot=0;}
function packet(x,y,w,h,scene,lift,platformId,occluded,opacity,draw){
 const owner=pool[slot]??(pool[slot]={});slot++;
 const p={x:Math.floor(x),y:Math.floor(y),w:Math.ceil(w),h:Math.ceil(h),lift,platformId,occluded,opacity};
 p.body=surface(owner,'body',p.w,p.h);draw(p.body.getContext('2d'),p);
 masks(p,scene,owner);return p;
}
export function desktopPlayerPacket(actor,image,x,y,scene){
 if(!image)return null;
 const scale=actor.sizeFactor??1,lift=Math.round(Math.max(0,actor.lift||0)),w=Math.ceil(image.width*scale),h=Math.ceil(image.height*scale);
 const left=Math.round(x-(actor.anchorX??60)*scale)-3,top=Math.round(y-lift-(actor.anchorY??80)*scale)-3;
 const p=packet(left,top,w+6,h+6,scene,lift,actor.platformId,actor.occluded,.96,(c)=>c.drawImage(image,3,3,w,h));
 p.depth=y;p.sortX=x;return p;
}
export function desktopGhostPacket(ghost,x,y,scene,draw){
 const p=packet(x-34,y-40,68,76,scene,0,null,false,1,(c)=>draw(c,ghost,34,40,'desktop'));
 p.depth=y+(desktopGhostFootY(ghost)-ghost.y);p.sortX=x;return p;
}
// Connected dirty rectangles union the body silhouettes before expanding the
// shared outline. This removes double outlines where ghosts overlap one
// another or a player, while never iterating the whole monitor's pixels.
function groups(packets){
 const result=[];
 for(const p of packets.filter(p=>p?.covered&&!p.occluded)){
  let group={x:p.x,y:p.y,width:p.w,height:p.h,members:[p]};
  for(let i=result.length-1;i>=0;i--){
   const q=result[i];if(!overlap(group,q))continue;
   const x=Math.min(group.x,q.x),y=Math.min(group.y,q.y);
   group={x,y,width:Math.max(group.x+group.width,q.x+q.width)-x,height:Math.max(group.y+group.height,q.y+q.height)-y,members:[...q.members,...group.members]};
   result.splice(i,1);i=result.length;
  }
  result.push(group);
 }
 return result;
}
function outlines(c,packets){
 for(const g of groups(packets)){
  const w=g.width,h=g.height,union=surface(scratch,'union',w,h),cover=surface(scratch,'cover',w,h),outline=surface(scratch,'outline',w,h);
  const u=union.getContext('2d'),m=cover.getContext('2d'),o=outline.getContext('2d');
  for(const p of g.members){u.drawImage(p.body,p.x-g.x,p.y-g.y);m.drawImage(p.cover,p.x-g.x,p.y-g.y);}
  for(const [x,y] of [[-2,0],[2,0],[0,-2],[0,2],[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]])o.drawImage(union,x,y);
  o.globalCompositeOperation='source-in';o.fillStyle='#c7dce3';o.fillRect(0,0,w,h);
  o.globalCompositeOperation='destination-out';o.drawImage(union,0,0);o.drawImage(union,0,0);
  o.globalCompositeOperation='destination-in';o.drawImage(cover,0,0);
  c.save();c.globalAlpha=.72;c.drawImage(outline,g.x,g.y);c.restore();
 }
}
export const desktopBodyDepthOrder=packets=>packets.filter(Boolean).sort((a,b)=>(a.depth??a.y)-(b.depth??b.y)||(a.sortX??a.x)-(b.sortX??b.x));
export function paintDesktopBodies(c,packets){
 packets=desktopBodyDepthOrder(packets);outlines(c,packets);
 for(const p of packets){
  p.before?.(c);
  const cv=surface(scratch,'paint',p.w,p.h),pc=cv.getContext('2d');
  pc.drawImage(p.body,0,0);pc.globalCompositeOperation='destination-out';pc.drawImage(p.cover,0,0);pc.drawImage(p.opening,0,0);
  c.save();c.globalAlpha=p.opacity;c.drawImage(cv,p.x,p.y);c.restore();
  pc.globalCompositeOperation='source-over';pc.clearRect(0,0,p.w,p.h);pc.drawImage(p.body,0,0);pc.globalCompositeOperation='destination-in';pc.drawImage(p.opening,0,0);
  c.save();c.globalAlpha=p.opacity*.82;c.drawImage(cv,p.x,p.y);c.restore();
  p.after?.(c);
 }
}
