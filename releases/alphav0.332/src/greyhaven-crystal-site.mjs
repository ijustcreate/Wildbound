// One authored orb and its presentation anchor. Kept as a leaf so the
// shared crystal-reading feature does not import the castle/world graph.
export const CASTLE_INTERIOR_ORIGIN={x:16000,y:5200};
export const GREYHAVEN_CRYSTAL_ROOM='castle-greyhaven-3';
export const GREYHAVEN_HIGH_SOLAR_ORB=Object.freeze({x:210,y:369,w:52,h:52,kind:'orb'});
export const GREYHAVEN_CRYSTAL=Object.freeze({
 id:'greyhaven-high-solar-orb',x:CASTLE_INTERIOR_ORIGIN.x+GREYHAVEN_HIGH_SOLAR_ORB.x+GREYHAVEN_HIGH_SOLAR_ORB.w/2,
 y:CASTLE_INTERIOR_ORIGIN.y+GREYHAVEN_HIGH_SOLAR_ORB.y+GREYHAVEN_HIGH_SOLAR_ORB.h/2,
});
