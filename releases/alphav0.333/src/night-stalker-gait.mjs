// Ground-contact speeds measured from the imported native paw tracks:
// walk 2.30 model units/frame, run 5.95. Native panther is drawn at .8
// and 47/48 world scale. Use the actual projected forward direction.
const WALK_CONTACT=2.3028,RUN_CONTACT=5.9536,MODEL_SCALE=.8*47/48;
export const nightStalkerGaitChoice=(a,speed=a.locomotionSpeed)=>a.movementGait==='walk'?'walk':a.movementGait==='run'?'run':
 Number.isFinite(speed)&&speed>.01?(speed<=65?'walk':'run'):a.walking?'walk':a.night?.phase==='recover'?'run':'walk';
export function nightStalkerStride(a,action,clipLength=action==='walk'?24:20){
 const dx=Number(a.faceX)||0,dy=Number(a.faceY)||0,n=Math.hypot(dx,dy)||1;
 // Match projected paw motion along true world travel. A north/south
 // quadruped is foreshortened to .5 by the native actor projection.
 const projection=Math.max(.5,(dx*dx+.5*dy*dy)/(n*n));
 return (action==='walk'?WALK_CONTACT:RUN_CONTACT)*clipLength*MODEL_SCALE*projection;
}
export function advanceNightStalkerGait(a,moved,speed){
 if(a.kind!=='night_stalker'||!Number.isFinite(moved)||moved<0)return;
 const action=nightStalkerGaitChoice(a,speed);
 const stride=nightStalkerStride(a,action);
 const previous=Number.isFinite(a.nightStalkerGaitPhase)?a.nightStalkerGaitPhase:Math.max(0,((a.step||0)/.13-moved)/stride)%1;
 a.nightStalkerGaitPhase=(previous+moved/stride)%1;
 a.nightStalkerGaitStep=a.step||0;
 a.nightStalkerGait=action;
}
export function nightStalkerGaitFrame(a,action,clipLength){
 if(!a.moving&&Number.isFinite(a.playerFrame))return a.playerFrame;
 if(!a.moving&&Number.isFinite(a.poseTime))return Math.max(0,Math.min(1,a.poseTime))*(clipLength-1);
 if(Number.isFinite(a.nightStalkerGaitPhase)&&Math.abs((a.step||0)-a.nightStalkerGaitStep)<1e-6)
  return a.nightStalkerGaitPhase*clipLength;
 // The independent sandbox/controller and older saves only need the
 // authoritative distance counter; this still animates from translation.
 if(Number.isFinite(a.step))return a.step/(.13*nightStalkerStride(a,action,clipLength))*clipLength;
 return Number.isFinite(a.playerFrame)?a.playerFrame:0;
}
