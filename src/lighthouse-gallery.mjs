import {lighthouseBeamTime} from './lighthouse-restoration.mjs';
// Gallery fixtures share the native lighthouse world anchor and never change
// the deck bounds. Broken rail panels are persisted on the existing beacon
// progress object; a broken decorative rail is not permission to fall off.
export const LIGHTHOUSE_GALLERY_ROOM='twilight-lighthouse-lantern';
export const galleryActive=t=>t?.design?.activeRoom===LIGHTHOUSE_GALLERY_ROOM;
export const galleryRailPanels=Object.freeze(Array.from({length:24},(_,index)=>{
 const a=index*Math.PI/12,b=(index+1)*Math.PI/12;
 const at=t=>[Math.round(118*Math.cos(t)),Math.round(82*Math.sin(t))];
 return Object.freeze({index,a,b,from:at(a),to:at(b),center:at((a+b)/2)});
}));
export function galleryRailBroken(t,index){return (t?.twilightLighthouse?.brokenGalleryRail||[]).includes(index);}
export function galleryLanternBlocked(room,dx,dy,radius=0){
 return room===LIGHTHOUSE_GALLERY_ROOM&&((dx)/(29+radius))**2+((dy+16)/(12+radius))**2<1;
}
export function strikeGalleryRail(g,p,origin,damage,range=54,spin=false){
 const t=g.trainTest;if(!galleryActive(t)||!Number.isFinite(damage)||damage<=0||p.hp<=0||p.ui)return false;
 const dx=p.x-origin.x,dy=p.y-origin.y,fx=p.faceX||0,fy=p.faceY||0,n=Math.hypot(fx,fy)||1;
 const candidates=galleryRailPanels.filter(panel=>!galleryRailBroken(t,panel.index)).map(panel=>{
  const u=panel.center[0]-dx,v=panel.center[1]-dy,d=Math.hypot(u,v);return {panel,d,aim:(u*fx+v*fy)/(d*n||1)};
 }).filter(q=>q.d<=range&&q.d>1&&(spin||q.aim>=.5)).sort((a,b)=>a.d-b.d);
 const hit=candidates[0];if(!hit)return false;
 const progress=t.twilightLighthouse??={};const damageByPanel=progress.galleryRailDamage??={};
 const index=hit.panel.index;damageByPanel[index]=Math.min(32,(Number(damageByPanel[index])||0)+damage);
 if(damageByPanel[index]>=32){const broken=progress.brokenGalleryRail??=[];if(!broken.includes(index))broken.push(index);}
 g.onSound?.('mine',p);g.persist?.();return true;
}
export function lighthouseBeamAngle(progress,time){return lighthouseBeamTime(progress,time)*.35;}
export function lighthouseGalleryLights(g,origin){
 const t=g.trainTest,progress=t?.twilightLighthouse;if(!galleryActive(t)||!progress?.lit)return [];
 const angle=lighthouseBeamAngle(progress,g.time||0),fx=Math.cos(angle),fy=Math.sin(angle),lights=[];
 for(const p of g.players||[]){
  if(p.hp<=0||p.room)continue;
  // Compare body to the same projected cone emitted by the native lens.
  const dx=p.x-origin.x,dy=p.y-origin.y+28;
  const along=dx*fx+dy*fy,side=Math.abs(dx*fy-dy*fx),width=7+Math.max(0,along)*.16;
  if(along<0||along>420||side>=width+7)continue;
  const intensity=Math.max(.15,1-side/(width+10))*(1-along/490);
  lights.push({owner:'lighthouse-beam:'+p.id,x:p.x-fx*11,y:p.y-fy*11,height:24,radius:42,intensity:Math.min(1.8,intensity*2),color:'#ffe7a8'});
 }
 return lights;
}
