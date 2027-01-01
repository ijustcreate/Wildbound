// Pure railway identity helpers. Do not import track, world, creature, or simulation modules here.
// Route IDs match northern-rail-layout.mjs and remain stable save identifiers.
const MAIN_ROUTE_ID='wild-loop',NORTH_ROUTE_ID='north-island-service';
export function railServiceForRoute(route){
 const id=typeof route==='string'?route:route?.id;
 return id===MAIN_ROUTE_ID?'A':id===NORTH_ROUTE_ID?'B':null;
}

export function railServiceOfRide(t,ride){
 if(!ride)return null;
 if(!t?.railServiceState)return t?.railService??railServiceForRoute(t?.route)??'A';
 return ride.service==='A'||ride.service==='B'?ride.service:t.legacyRailService??'A';
}

