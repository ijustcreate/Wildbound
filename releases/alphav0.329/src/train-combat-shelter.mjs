import {railServiceOfRide} from './railway-service-id.mjs';
// Transient per service, not player and not saved. The authoritative train
// simulation records arrival/restart; legacy saves safely restart the dwell.
const stopped=new WeakMap(),STOP_SPEED=.01,STOP_DWELL=1;
function stateFor(t,service){return t?.railServiceState&&t.railService!==service?t.railServiceState[service]:t;}
function clock(t,service){let records=stopped.get(t);if(!records){records=new Map();stopped.set(t,records);}const state=stateFor(t,service),now=t.time||0;if(!state||state.derailed||Math.abs(state.speed||0)>STOP_SPEED){records.delete(service);return null;}const prior=records.get(service);if(prior==null||prior>now){records.set(service,now);return now;}return prior;}
export function recordTrainCombatMotion(t){if(t)clock(t,t.railService??railServiceOfRide(t,{})??'A');}
export function trainCompanionOwner(g,actor){if(!actor||g.players?.includes(actor))return null;return (g.players||[]).find(p=>actor===p.hunterPet||actor===p.ritualPet||actor===p.scoobyPet||actor.allyOwner!=null&&actor.allyOwner===p.id||actor.controlledBy!=null&&actor.controlledBy===p.id||(actor.pet||actor.hunterPet||actor.ritualPet||actor.crownSkeleton)&&actor.owner===p.id||actor.ownerKey!=null&&String(actor.ownerKey)===String(p.profileId||p.id))||null;}
function protectedService(g,actor){const t=g?.trainTest;if(!t||!actor)return null;const subject=actor.trainRide?actor:trainCompanionOwner(g,actor);if(!subject?.trainRide)return null;const service=railServiceOfRide(t,subject.trainRide),state=stateFor(t,service);if(!state||state.derailed)return null;const since=clock(t,service);return since===null||(t.time||0)-since<=STOP_DWELL?service:null;}
export const trainCombatSheltered=(g,actor)=>protectedService(g,actor)!==null;
export function trainOutsideCombatBlocked(g,source,target){if(!g?.trainTest||!source||!target)return false;const a=protectedService(g,source),b=protectedService(g,target);if(!a&&!b)return false;const t=g.trainTest;return !(source.trainRide&&target.trainRide&&railServiceOfRide(t,source.trainRide)===railServiceOfRide(t,target.trainRide));}
