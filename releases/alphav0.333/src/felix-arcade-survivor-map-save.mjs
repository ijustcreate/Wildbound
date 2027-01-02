// Version 1 checkpoints were written before the doubled-size world. Preserve
// character progress and all active actors, pickups and effects. Keep nearby
// objects in the player's original relative local space rather than stretching
// the current fight. Fixed landmarks keep their semantic position and state.
import {huntLegacyBuildings,huntBuildings,huntInside,HUNT_WORLD_WIDTH,HUNT_WORLD_HEIGHT} from './felix-arcade-survivor-world.mjs';
import {survivorLayout} from './felix-arcade-survivor-layout.mjs';
export const HUNT_MAP_VERSION=2;
export function migrateHuntMap(d){
 if(d.mapVersion===HUNT_MAP_VERSION)return true;
 if(d.mapVersion!==undefined&&d.mapVersion!==1)return false;
 if(!Number.isFinite(d.p?.x)||!Number.isFinite(d.p?.y)||d.p.x<9||d.p.x>1111||d.p.y<12||d.p.y>696||!Number.isFinite(d.runSeed))return false;
 const layout=survivorLayout(d.runSeed),old=huntLegacyBuildings(layout),next=huntBuildings(layout);
 const px=d.p.x,py=d.p.y,room=old.findIndex(b=>huntInside(b,px,py));
 const mapped=room<0?{x:px*2,y:py*2}:{x:px-old[room].x+next[room].x,y:py-old[room].y+next[room].y};
 function point(x,y,local=true){
  const b=old.findIndex(h=>x>=h.x-12&&x<=h.x+h.w+12&&y>=h.y-12&&y<=h.y+h.h+12);
  if(b>=0)return [x-old[b].x+next[b].x,y-old[b].y+next[b].y];
  if(local&&Math.hypot(x-px,y-py)<300)return [mapped.x+x-px,mapped.y+y-py];
  return [x*2,y*2];
 }
 function transform(o,local=true){
  if(!o||!Number.isFinite(o.x)||!Number.isFinite(o.y))return;
  [o.x,o.y]=point(o.x,o.y,local);
  for(const [a,b] of [['x2','y2'],['trailX','trailY'],['targetX','targetY']])if(Number.isFinite(o[a])&&Number.isFinite(o[b]))[o[a],o[b]]=point(o[a],o[b],local);
 }
 for(const k of ['enemies','gems','projectiles','hazards','fx','deaths','trails','friendlyZones'])if(Array.isArray(d[k]))for(const o of d[k])transform(o);
 for(const k of ['shrines','objectives'])if(Array.isArray(d[k]))for(const o of d[k])transform(o,false);
 if(Array.isArray(d.flamePath?.patches))for(const o of d.flamePath.patches)transform(o);
 Object.assign(d.p,{x:Math.max(9,Math.min(HUNT_WORLD_WIDTH-9,mapped.x)),y:Math.max(12,Math.min(HUNT_WORLD_HEIGHT-8,mapped.y))});
 d.mapVersion=HUNT_MAP_VERSION;return true;
}
