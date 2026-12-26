import {HOLLOWDEEP_CHAMBERS,hollowdeepChamberAt} from './hollowdeep-gallery.mjs';

// Fixed chamber residents rather than one random pack per arbitrary 512px cell.
// Clear entrance, corridor junctions, crystal quest sites, and Gloamheart's arena.
// Alternate points remain in the same habitat when a prop blocks the preferred home.
const habitats={
 moonstone:[['arcane_eye',.18,-.36]],
 survey:[['crystal_golem',-.45,.05]],
 'west-pocket':[['bat',-.36,.17],['bat',.34,-.28]],
 'echo-west':[['cave_monster',-.15,.08]],
 'echo-east':[['eye_tentacle',.36,-.02]],
 mushroom:[['bat',.34,.12],['cave_monster',-.20,.42]],
 pilgrim:[['crystal_golem',.04,.26]],
};
export const HOLLOWDEEP_POPULATIONS=Object.freeze(HOLLOWDEEP_CHAMBERS.flatMap(chamber=>{
 const residents=habitats[chamber.id];if(!residents)return [];
 const key='caverns:habitat:'+chamber.id;
 const members=residents.map(([kind,rx,ry],i)=>{
  const point={x:chamber.x+Math.round(rx*chamber.rx),y:chamber.y+Math.round(ry*chamber.ry)};
  const positions=[point,...[48,76].flatMap(r=>Array.from({length:8},(_,j)=>({x:Math.round(point.x+r*Math.cos(j*Math.PI/4)),y:Math.round(point.y+r*Math.sin(j*Math.PI/4))})))].filter(p=>hollowdeepChamberAt(p.x,p.y)?.id===chamber.id);
  return {key:key+':'+i,kind,positions,cavernChamber:chamber.id,newArrival:true};
 });
 return [{key,biome:'caverns',members}];
}));
export function hollowdeepHabitatAt(t,member,point,tileAt){
 const {x,y}=point;
 if(hollowdeepChamberAt(x,y)?.id!==member.cavernChamber||tileAt(t,x,y)!=='cave_floor')return false;
 return [[28,0],[-28,0],[0,28],[0,-28]].every(([dx,dy])=>tileAt(t,x+dx,y+dy)==='cave_floor');
}
export const legacyCavernSpawn=e=>e.hp>0&&e.faction==='enemy'&&!e.controlledBy&&e.wildSpawnRoom==='caverns'&&/^caverns:\d+:\d+:/.test(e.wildSpawnKey||'');
