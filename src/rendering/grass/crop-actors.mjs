// Crop foreground is a local depth mask, not an arbitrary global actor list.
export const MAX_CROP_ACTORS=32;
export function cropActorRadius(size){return Math.max(26,Math.min(68,36*(size||43)/43));}
export function cropActorCandidates(actors,patches,camera,w,h,{present=a=>a,sizeOf=()=>43}={}){
 const result=[];
 for(const original of actors){
  if(original.room||!(original.hp>0)||original.swimming||original.trainRide||original.pirateRide||original.vehicleId||original.ghost||original.spiritGhost||Math.max(original.jumpHeight||0,original.flightHeight||0,original.owlHeight||0)>8)continue;
  const a=present(original),grassRadius=cropActorRadius(sizeOf(a));
  if(Math.abs(a.x-camera.x)>w/camera.zoom||Math.abs(a.y-camera.y)>h/camera.zoom)continue;
  if(!patches.some(p=>Math.abs(p.x-a.x)<grassRadius+52&&Math.abs((p.rootY??p.y)-a.y)<grassRadius+33))continue;
  result.push({...a,grassRadius});
 }
 return result;
}
export function cropActorsForBatch(actors,b){
 const candidates=actors.filter(a=>{const margin=Math.max(56,(a.grassRadius||36)*1.4);return a.x>=b.x-margin&&a.x<b.x+256+margin&&a.y>=b.y-margin&&a.y<b.y+256+margin;});
 if(candidates.length<=MAX_CROP_ACTORS)return candidates;
 const cx=b.x+128,cy=b.y+128;
 return candidates.sort((a,b)=>Math.hypot(a.x-cx,a.y-cy)-Math.hypot(b.x-cx,b.y-cy)).slice(0,MAX_CROP_ACTORS);
}
