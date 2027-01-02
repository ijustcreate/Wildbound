// Retire fresh Walking Elder encounters without deleting legacy actor data.
// An imported authored event may still carry its old kind; preserve every
// economic/reward field and the exact encounter identity.
export const retiredTreeEntKind = kind => kind === 'tree_ent';
const replacement = kind => retiredTreeEntKind(kind) ? 'forest_golem' : kind;
export function migrateTreeEntEvent(event) {
 if(!event)return event;
 const replaceMain=retiredTreeEntKind(event.kind),replaceGroups=event.enemies?.some(e=>retiredTreeEntKind(e.kind)),replaceSquad=event.squad?.some(retiredTreeEntKind),replaceMystery=retiredTreeEntKind(event.mystery?.enemy),replaceStats=Object.hasOwn(event.squadStats||{},'tree_ent');
 if(!replaceMain&&!replaceGroups&&!replaceSquad&&!replaceMystery&&!replaceStats)return event;
 const next={...event};
 if(replaceMain){
  next.kind='forest_golem';
  if(event.name==='The old tree wakes')Object.assign(next,{hp:206,speed:37,damage:19,verse:'Roots pull free of the soil.\nA guardian stands beneath the canopy.',tip:'Dodge its warned heavy strike and spreading roots.'});
 }
 if(replaceGroups)next.enemies=event.enemies.map(e=>retiredTreeEntKind(e.kind)?{...e,kind:'forest_golem'}:e);
 if(replaceSquad)next.squad=event.squad.map(replacement);
 if(replaceMystery)next.mystery={...event.mystery,enemy:'forest_golem'};
 if(replaceStats){const {tree_ent,...stats}=event.squadStats;next.squadStats={forest_golem:tree_ent,...stats};}
 return next;
}
