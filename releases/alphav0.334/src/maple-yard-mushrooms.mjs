import {lots,onCourt} from './maple-court.mjs';
import {courtMaterial} from './maple-ground.mjs';
// This registry is built from the renderer's exact seeded lawn plant list.
// Only visible porcini in authored residential yards receive native pickup IDs.
// The list contains immutable geometry, never a player's picked state.
let mushrooms=[];
export function registerMapleYardMushrooms(plants){
 mushrooms=[];
 for(const p of plants)if(p.kind==='forest_porcini_pair'&&lots.some(l=>p.x>l.left+8&&p.x<l.right-8&&p.y>l.top+8&&p.y<l.bottom-8)&&courtMaterial(p.x,p.y)==='grass'){
  p.id='maple-yard-mushroom:'+Math.round(p.x)+':'+Math.round(p.y)+':'+p.tuftSeed;p.mapleYardMushroom=true;mushrooms.push(p);
 }
}
export function mapleYardMushrooms(g){return onCourt(g.trainTest)&&!g.trainTest.finalGame.western?mushrooms:[];}
export function mapleYardMushroomPicked(g,p){return !!p.mapleYardMushroom&&!!g.trainTest?.pickedWildMushrooms?.[p.id];}
export function mapleYardMushroomCandidates(g,p,range){return mapleYardMushrooms(g).filter(o=>!mapleYardMushroomPicked(g,o)&&Math.abs(o.x-p.x)<range+8&&Math.abs(o.y-p.y)<range+8).map(o=>({...o}));}
