// Opt-in renderer CPU timings. Only one category runs at a time, even
// when a carriage calls back into passenger drawing or a rider uses a mask.
export function travelProfile(costs, players, now = () => performance.now()) {
 let current = null, start = 0;
 function switchTo(next) {
  const previous = current;
  if (previous !== next) {
   const end = now();
   if (previous) costs[previous] = (costs[previous] || 0) + end - start;
   current = next;
   start = end;
  }
  return previous;
 }
 function count(name) { costs[name] = (costs[name] || 0) + 1; }
 function subject(o) {
  if (!o) return switchTo('focusMs');
  if (o.tree || o.sceneryBatch) {
   count('sceneryDraws');
   return switchTo('sceneryMs');
  }
  if (o.car) return switchTo('trainBodyMs');
  if (o.player && players.includes(o.player)) return switchTo('playersMs');
  if (o.player || o.resident || o.enemy || o.pirateActor || o.hogsmeade?.npc ||
      o.owl || o.frog || o.gardenCritter || o.subject?.stationCat || o.flooCompanion) {
   count('npcSubjects');
   return switchTo('npcMs');
  }
  if (o.hovercar) return switchTo('vehicleMs');
  if (o.subject) return switchTo('stationMs');
  return switchTo('otherSubjectsMs');
 }
 return {switchTo, subject, count};
}
