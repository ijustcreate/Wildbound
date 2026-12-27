export const UNDER_ICE_CEILING_DEPTH=.65;
export function underIceDepthFraction(p){
 return Math.max(0,Math.min(1,((p.diveDepth??UNDER_ICE_CEILING_DEPTH)-UNDER_ICE_CEILING_DEPTH)/(1-UNDER_ICE_CEILING_DEPTH)));
}
export function atWildIceCeiling(p,input){
 return !input.attack&&(p.diveDepth??UNDER_ICE_CEILING_DEPTH)<=UNDER_ICE_CEILING_DEPTH+1e-6;
}
