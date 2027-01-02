// Durable world positions are expedition state, not player-profile inventory.
// The original fixture IDs stay stable, even when the same physical bike is
// carried into the Wild Lands. The runtime session is only ownership/controls.
const kinds=new Set(['bike','repair','scooter']),isRide=f=>kinds.has(f?.kind);
export const rideId=f=>f?.rideId??f?.yardKey??null;
const valid=f=>isRide(f)&&Number.isFinite(f.x)&&Number.isFinite(f.y);
function position(f,id){return {rideId:id,kind:f.kind,x:f.x,y:f.y,faceX:Number.isFinite(f.faceX)?f.faceX:1,faceY:Number.isFinite(f.faceY)?f.faceY:0};}
export function initializeYardParking(state,authored){
 if(!state)return {court:[],wild:[]};
 const byId=new Map(authored.filter(isRide).map(f=>[f.yardKey,f])),used=new Set(),wild=[],court=[];
 // Older checkpoints held an anonymous homeRides list. Give each saved
 // physical ride one compatible authored ID, nearest source first; preserve
 // distinct same-kind scooters and their exact saved positions.
 for(const [i,f] of (Array.isArray(state.homeRides)?state.homeRides:[]).entries()){
  if(!valid(f))continue;
  let id=rideId(f);
  if(id&&used.has(id))continue;
  if(!id){
   const source=[...byId.values()].filter(a=>a.kind===f.kind&&!used.has(a.yardKey)).sort((a,b)=>Math.hypot(a.cx-f.x,a.cy-f.y)-Math.hypot(b.cx-f.x,b.cy-f.y))[0];
   id=source?.yardKey??'legacy-yard:'+f.kind+':'+i;
  }
  if(used.has(id))continue;used.add(id);wild.push(position(f,id));
 }
 for(const f of Array.isArray(state.courtRides)?state.courtRides:[]){
  const id=rideId(f),source=byId.get(id);
  if(!valid(f)||!source||source.kind!==f.kind||used.has(id))continue;
  used.add(id);court.push(position(f,id));
 }
 if(wild.length||state.homeRides)state.homeRides=wild;
 if(court.length||state.courtRides)state.courtRides=court;
 return {court:state.courtRides??court,wild:state.homeRides??wild};
}
export function rememberYardRide(state,scene,fixture,at){
 const key=scene==='court'?'courtRides':'homeRides',id=rideId(fixture);
 if(!id||!state||!isRide(fixture))return null;
 const list=state[key]??=[],existing=list.find(f=>rideId(f)===id);
 const record=existing??position({...at,kind:fixture.kind},id);
 if(!existing)list.push(record);
 updateYardRidePosition(record,at);return record;
}
export function updateYardRidePosition(record,at){
 if(!record||!Number.isFinite(at.x)||!Number.isFinite(at.y))return false;
 record.x=at.x;record.y=at.y;
 if(Number.isFinite(at.faceX)&&Number.isFinite(at.faceY)){record.faceX=at.faceX;record.faceY=at.faceY;}
 return true;
}
export function rideTransferred(state,fixture){
 const id=rideId(fixture);return !!id&&!!state?.homeRides?.some(f=>rideId(f)===id);
}
export function transferRememberedRides(state,inside){
 const court=state.courtRides||[],wild=state.homeRides??=[],known=new Set(wild.map(rideId));
 const stay=[];
 for(const ride of court){
  if(!inside(ride)){stay.push(ride);continue;}
  if(!known.has(rideId(ride))){wild.push(ride);known.add(rideId(ride));}
 }
 state.courtRides=stay;
 return wild;
}
