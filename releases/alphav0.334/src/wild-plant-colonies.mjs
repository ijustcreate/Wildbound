// Forest-edge colonies share the house invasion's painted maw and articulated
// tendrils without becoming board-event actors. No map-wide tree scans.
import {isRailwayTree} from './railway-tree-clearance.mjs';
import {creatures} from './definitions.mjs';
export const WILD_PLANT_LAYOUT='woodland-colony-v1';
export const WILD_PLANT_ROLES=Object.freeze({
 giant:{scale:1.7,health:1.65,damage:1.18,tendrils:3,range:315},
 sprout:{scale:.68,health:.48,damage:.68,tendrils:1,range:178},
 root:{scale:1,health:1,damage:1,tendrils:1,range:225},
});
export const isWildPlant=e=>e?.kind==='carnivorous_flower'&&Object.hasOwn(WILD_PLANT_ROLES,e.wildPlantRole);
export function initializeWildPlant(e,role,healthFraction=1){
 const cfg=WILD_PLANT_ROLES[role];if(!cfg)return false;
 const stats=creatures.carnivorous_flower.stats;
 Object.assign(e,{kind:'carnivorous_flower',skin:'carnivorous_flower',name:role==='giant'?'Giant Maw Bloom':role==='sprout'?'Maw Sprout':'Maw Bloom',wildPlantRole:role,
  wildSpawnLayout:WILD_PLANT_LAYOUT,plantVariant:'maw',plantScale:cfg.scale,vineTendrilCount:cfg.tendrils,speed:0,damage:Math.round(stats.damage*cfg.damage),
  maxHp:Math.round(stats.hp*cfg.health),state:'idle',moving:false,attack:0});
 e.hp=Math.max(1,Math.round(e.maxHp*Math.max(0,Math.min(1,healthFraction))));delete e.sprite;delete e.houseVines;delete e.speciesCombat;delete e.tactics;delete e.night;delete e.wildAwareOf;delete e.returningToWildSpawn;return true;
}
export function woodlandPlantPack(key,angle,count=3){
 const members=[{kind:'carnivorous_flower',key:key+':0',wildPlantRole:'giant',offset:{x:0,y:0}}];
 for(let i=0;i<count;i++){
  const bearing=angle+i*2*Math.PI/count,radius=82+(i%2)*13;
  members.push({kind:'carnivorous_flower',key:key+':plant:'+i,wildPlantRole:'sprout',offset:{x:Math.round(Math.cos(bearing)*radius),y:Math.round(Math.sin(bearing)*radius)}});
 }
 return members;
}
// The native collision bucket already contains actual accepted trees (including
// player-edited positions). An edge has trees on one side and open ground on
// another; dense interior and completely bare meadow are rejected.
export function woodlandPlantEdge(t,point){
 const index=t.nativeCollision;if(!index)return false;
 const {x,y}=point,range=190;let near=Infinity;const sectors=new Set();
 for(let cy=Math.floor((y-range)/256);cy<=Math.floor((y+range)/256);cy++)
 for(let cx=Math.floor((x-range)/256);cx<=Math.floor((x+range)/256);cx++)
 for(const prop of index.get(cx+':'+cy)||[]){
  if(!isRailwayTree(prop)||prop.depleted||prop.falling)continue;
  const dx=prop.x-x,dy=(prop.rootY??prop.y)-y,d=Math.hypot(dx,dy);if(d>range)continue;
  near=Math.min(near,d);sectors.add(Math.floor((Math.atan2(dy,dx)+Math.PI)/(Math.PI/2))%4);
 }
 return near>=36&&near<=160&&sectors.size>0&&sectors.size<=3;
}
// The visible fringe, not a trunk hidden behind a foreground canopy. The
// tree root is its depth sort point; plants north of it can be obscured.
export function woodlandPlantViewClear(t,point,role){
 const {x,y}=point,index=t.nativeCollision;if(!index)return false;
 const pad=role==='giant'?25:12;
 for(let cy=Math.floor((y-40)/256);cy<=Math.floor((y+280)/256);cy++)
 for(let cx=Math.floor((x-190)/256);cx<=Math.floor((x+190)/256);cx++)
 for(const prop of index.get(cx+':'+cy)||[]){
  if(!isRailwayTree(prop)||prop.depleted||prop.falling)continue;
  const dy=(prop.rootY??prop.y)-y,size=prop.size||100;
  if(dy>0&&dy<size*.82+pad&&Math.abs(prop.x-x)<size*.49+pad)return false;
 }
 return true;
}
export function upgradeLegacyWildPlants(g){
 for(const e of g.enemies||[]){
  if(e.hp<=0||e.wildPlantRole||!e.wildSpawnKey?.startsWith('surface:')||e.faction!=='enemy'||e.controlledBy||e.allyOwner||e.ownerKey||e.boardPlantRole||!['vine','carnivorous_flower'].includes(e.kind))continue;
  const role=['forest','jungle'].includes(e.wildSpawnBiome)?'giant':'root';initializeWildPlant(e,role,e.hp/(e.maxHp||e.hp));
 }
}
