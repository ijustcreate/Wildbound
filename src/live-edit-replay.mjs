import {applyBlendStroke,applyFoliageStroke} from './live-edit-soft-brush.mjs';
import {applyUnitRoute} from './live-edit-routes.mjs';
import {applyPlacement,getPlacement,placementValue,restorePlacementOverrides} from './live-edit-placement.mjs';
import {applyCollisionCell,applyTerrainCell} from './live-edit-terrain.mjs';
import {applySpawn} from './live-edit-spawns.mjs';
import {applyHeadwear} from './live-edit-headwear.mjs';

export const applyEdit={collision:applyCollisionCell,route:applyUnitRoute,placement:applyPlacement,terrain:applyTerrainCell,blend:applyBlendStroke,foliage:applyFoliageStroke,spawn:applySpawn,headwear:applyHeadwear};
export function restoreScene(state,game,scene,original){
  const placement=state.records(scene,'placement');
  if(placement){
    for(const id of Object.keys(placement))original.set(id,placementValue(getPlacement(game,id)));
    restorePlacementOverrides(game,placement);
  }
  for(const kind of ['terrain','blend','foliage','collision','spawn','route']){
    for(const [id,value] of Object.entries(state.records(scene,kind)||{}))applyEdit[kind](game,id,value);
  }
}
