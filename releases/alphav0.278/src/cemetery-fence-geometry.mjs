// Physical geometry uses the same root and panel width as cemetery ironwork.
// Old saves may have missing/scaled or untranslated blocker metadata.
export const CEMETERY_IRON_HP=72;
export const isCemeteryIron=p=>['cemetery_fence','grave_fence','cemetery_gate','grave_gate'].includes(p?.kind);
export const isCemeteryGate=p=>p.kind==='cemetery_gate'||p.kind==='grave_gate';
export function cemeteryIronRects(p){
 if(!isCemeteryIron(p)||p.depleted||p.destroyed)return [];
 const x=p.x,y=p.rootY??p.y;
 if(!Number.isFinite(x)||!Number.isFinite(y))return [];
 if(!isCemeteryGate(p)){
  const w=Math.max(24,p.width||32);
  return [p.orientation==='vertical'?{x:x-5,y:y-w/2,w:10,h:w}:{x:x-w/2,y:y-5,w,h:10}];
 }
 if(p.small){const vertical=p.orientation==='vertical';return [-1,1].map(side=>vertical?{x:x-6,y:y+side*36-5,w:12,h:10}:{x:x+side*36-5,y:y-6,w:10,h:12});}
 return [{x:x-106,y:y-10,w:10,h:24},{x:x+96,y:y-10,w:10,h:24},{x:x-106,y:y+14,w:8,h:46},{x:x+98,y:y+14,w:8,h:46}];
}
export function cemeteryIronBlocked(p,x,y,r=8){return cemeteryIronRects(p).some(b=>Math.hypot(x-Math.max(b.x,Math.min(x,b.x+b.w)),y-Math.max(b.y,Math.min(y,b.y+b.h)))<=r);}
export function prepareCemeteryIron(p,damage=0){
 if(!isCemeteryIron(p))return p;
 p.maxHp=Number.isFinite(p.maxHp)?p.maxHp:CEMETERY_IRON_HP;
 if(!Number.isFinite(p.hp))p.hp=p.maxHp;
 if(Number.isFinite(damage)&&damage>0)p.hp=Math.min(p.hp,Math.max(0,p.maxHp-damage));
 if(p.hp<=0){p.hp=0;p.depleted=true;}return p;
}
export function strikeCemeteryIron(g,p,props,damage,range=54,{feet=14,persist=null}={}){
 if(!g||g.phase!=='play'||g.paused||!p||p.hp<=0||p.room||p.ui||!Number.isFinite(damage)||damage<=0)return false;
 const fx=p.faceX??0,fy=p.faceY??1,f=Math.hypot(fx,fy)||1;
 let hit=null,nearest=range;
 for(const o of props){if(!isCemeteryIron(o)||o.depleted)continue;
  for(const b of cemeteryIronRects(o)){const x=Math.max(b.x,Math.min(p.x,b.x+b.w)),y=Math.max(b.y,Math.min(p.y+feet,b.y+b.h)),dx=x-p.x,dy=y-p.y-feet,d=Math.hypot(dx,dy);if(d>nearest||d&&((dx*fx+dy*fy)/d/f)<.45)continue;hit=o;nearest=d;}}
 if(!hit)return false;prepareCemeteryIron(hit);hit.hp=Math.max(0,hit.hp-damage);hit.harvest=hit.maxHp-hit.hp;hit.hitAt=g.time||g.trainTest?.time||0;
 g.onSound?.('mine',p);p.gatherAction='mine';p.gatherTime=.25;if(!hit.hp)hit.depleted=true;
 persist?.(hit);g.persist?.();return true;
}

export function harvestCemeteryIron(g,p,damage,range){
 const t=g.trainTest;
 if(t?.design?.wildLands&&!t.design.activeRoom){
  const list=[];
  for(let y=Math.floor((p.y-range-65)/256);y<=Math.floor((p.y+range+65)/256);y++)for(let x=Math.floor((p.x-range-115)/256);x<=Math.floor((p.x+range+115)/256);x++)
   for(const prop of t.nativeCollision?.get(x+':'+y)||[])if(isCemeteryIron(prop))list.push(prop);
  return strikeCemeteryIron(g,p,list,damage,range,{feet:0,persist:hit=>{(t.nativeCemeteryIronDamage??={})[hit.id]=hit.maxHp-hit.hp;}});
 }
 return strikeCemeteryIron(g,p,g.scenery||[],damage,range);
}
