// The opening is intentionally sparse: these are living/arriving population
// targets, not simultaneous spawn batches. Kills make room for replacements;
// falling targets do not erase existing enemies or their loot.
export const HUNT_OPENING_TARGETS=Object.freeze([1,2,2,3,2,3,3,5,3,4,5,5,5]);
export function huntOpeningPhase(time,waveSeconds=40){
 const duration=Math.max(.1,Number(waveSeconds)||40);
 return Math.max(0,Math.min(HUNT_OPENING_TARGETS.length-1,Math.floor(Math.max(0,time)/duration*HUNT_OPENING_TARGETS.length)));
}
export function huntOpeningTarget(time,waveSeconds=40){return HUNT_OPENING_TARGETS[huntOpeningPhase(time,waveSeconds)];}
export function huntOpeningKind(phase,roll){
 // Skeletons remain the main opener. Low-HP grave rats introduce quick
 // targets; a single tougher walker occasionally arrives late in wave one.
 if(phase>=9&&roll>.87)return 1;
 return roll<.34?14:0;
}
// A mean-one intensity envelope, applied to admission rate rather than HP,
// damage, projectile windups or existing pack size. The slowest quarter
// gives the player a chance to collect drops before a sustained surge.
export function huntSpawnIntensity(time,waveSeconds=40){
 const duration=Math.max(.1,Number(waveSeconds)||40),cycle=duration/4;
 const phase=((time%cycle)+cycle)%cycle/cycle;
 return phase<.20?.55:phase<.40?.90:phase<.80?1.35:.85;
}
