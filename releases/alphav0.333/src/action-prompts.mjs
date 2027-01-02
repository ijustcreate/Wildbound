import {DEFAULT_MAPPING,controllerButtonNames,worldShoulderEligible,worldShoulderActionLabel} from './controls.mjs';
export function actionInputLabel(g,p,action){
  if(p.device==='keyboard')return {interact:'E',loot:'E',attack:'F / click',jump:'J',dodge:'Space',potion:'H',inventory:'I',portal:'P'}[action]||action;
  if(['potion','controlCycle','controlCycleReverse'].includes(action)&&worldShoulderEligible(g,p))return worldShoulderActionLabel(g.mapping||DEFAULT_MAPPING,action,p.controllerFamily||'generic');
  if(action==='loot'&&(g.mapping?.loot??1)===1&&worldShoulderEligible(g,p))return controllerButtonNames(p.controllerFamily||'generic')[3];
  const index=g.mapping?.[action]??DEFAULT_MAPPING[action];
  return controllerButtonNames(p.controllerFamily||'generic')[index]||'Button '+index;
}
