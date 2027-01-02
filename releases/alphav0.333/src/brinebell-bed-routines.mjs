import {brinebellBuildings,brinebellBlocked} from './brinebell-layout.mjs';
const beds=new Set(['bunks','twinbeds','quilt','redbed','yellowbed','bluebed']);
export function brinebellBedFor(design,spec){
 const h=brinebellBuildings(design).find(h=>h.key===spec.site);if(!h)return null;
 const list=h.furniture.filter(f=>beds.has(f.brinebellPart)&&!f.destroyed);
 const bed=spec.key==='jory'?list.find(f=>f.brinebellPart==='redbed'):spec.key==='rowan'||spec.key==='rowan_native'?list.find(f=>f.brinebellPart==='bunks'):list[0];
 if(!bed)return null;
 const pair=['bunks','twinbeds'].includes(bed.brinebellPart),slot=spec.key==='rowan_native'?1:0;
 const width=pair?Math.min((bed.w-8)/2,31):Math.min(bed.w-4,31),center=pair?bed.x+(slot?bed.w-width/2-2:width/2+2):bed.x+bed.w/2;
 const y=bed.y+bed.h+12,midY=bed.y+bed.h/2;
 const candidates=[{x:center,y},{x:bed.x-12,y:midY},{x:bed.x+bed.w+12,y:midY},{x:bed.x+bed.w/2,y},{x:center,y:y+8},{x:center,y:bed.y-12},{x:bed.x+bed.w/2,y:bed.y-16}];
 const inRoom=p=>h.floors.some(f=>p.x>f.x+8&&p.y>f.y+8&&p.x<f.x+f.w-8&&p.y<f.y+f.h-8);
 const approach=candidates.find(p=>inRoom(p)&&!brinebellBlocked(design,p.x,p.y,8));
 if(!approach)return null;
 return {bedId:bed.id,houseId:h.id,slot,...approach,rest:{x:center-width/2,y:bed.y-bed.artLift+17,w:width,h:Math.min(40,bed.h+bed.artLift-17)}};
}
