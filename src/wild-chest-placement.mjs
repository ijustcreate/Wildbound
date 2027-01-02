// Chest anchors remain stable across saves, world-layer changes and loot actions.
// Eastwood was surveyed in the actual native map: this is the closest clear
// off-trail point in front of a ruin base (13634,5133), not behind its sprite.
export const EASTWOOD_CHEST_POSITION=Object.freeze({x:13620,y:5180});
export const EASTWOOD_CAMP_POSITION=Object.freeze({x:13700,y:5100});
const pathKinds=new Set(['path','road','bridge','boardwalk']);
export function supplyChestOffPath(g,x,y){
 // Check the whole chest footprint and a walkable buffer, not its center alone.
 for(const dx of [-24,0,24])for(const dy of [-24,0,24]){
  const tx=Math.floor((x+dx)/32),ty=Math.floor((y+dy)/32);
  if(tx>=0&&tx<50&&ty>=0&&ty<50&&pathKinds.has(g.terrain?.[ty*50+tx]))return false;
 }
 for(const r of g.house?.paths||[])if(x+24>=r.x&&x-24<=r.x+r.w&&y+24>=r.y&&y-24<=r.y+r.h)return false;
 return true;
}
export function supplyShelterRank(a,scenery=[]){
 let rank=0;
 for(const p of scenery){
  if(p.fallen||p.falling||p.depleted)continue;
  const kind=p.kind||'',ruin=/ruin|pillar|arch|wall/.test(kind),natural=/tree|boulder|rock|shelf|stump|log/.test(kind);
  if(!ruin&&!natural)continue;
  const root=p.rootY??(p.y+(p.size||64)*(/tree/.test(kind)?.35:.19)),dx=a.x-p.x,dy=a.y-root;
  // Place in front of or alongside a base, never directly under artwork.
  const d=Math.hypot(dx,dy),near=Math.max(36,Math.min(72,(p.size||64)*.35+16));
  if(d<near||d>near+52||dy<8)continue;
  rank=Math.max(rank,ruin?2:1);if(rank===2)return rank;
 }
 return rank;
}
export function migrateSavedChestAnchors(chests){
 const chest=chests?.['east-lookout'];if(chest)Object.assign(chest,EASTWOOD_CHEST_POSITION);return chests;
}
