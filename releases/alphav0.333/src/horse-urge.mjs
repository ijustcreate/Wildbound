// A giddy-up has its old peak and hold time, followed by a short smooth
// coast. With no movement input the mounted movement loop still stops.
export const HORSE_URGE_COAST=.8;
export const HORSE_URGE_HOLD=1.3;
export const HORSE_URGE_CUE=.32;
export function horseUrgeSpeed(remaining,normal=92,peak=246,coast=HORSE_URGE_COAST){
 const t=Math.max(0,Math.min(1,(Number(remaining)||0)/Math.max(.001,coast)));
 return normal+(peak-normal)*t*t*(3-2*t);
}
export function horseUrgeGait(speed){
 return speed>=225?'gallop':speed>=155?'run':speed>=114?'trot':'walk';
}
export function tickHorseUrgeCue(rider,dt){
 rider.horseUrgeCue=Math.max(0,(rider.horseUrgeCue||0)-dt);
}
export function beginHorseUrgeCue(rider){rider.horseUrgeCue=HORSE_URGE_CUE;}
export function horseUrgeKick(remaining){
 const t=Math.max(0,Math.min(1,(Number(remaining)||0)/HORSE_URGE_CUE));
 // Single small heel squeeze, with a short attack and relaxed recovery.
 return t>0?Math.sin(Math.PI*(1-t))**1.15:0;
}