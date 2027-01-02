import {ITEMS, itemKind} from './items.mjs';
import {equippedGlaiveSlot} from './boomerang-flight.mjs';

// Radial dead zone preserves the ratio of both axes, including tiny angles
// near the cardinal directions. Axis-by-axis clipping made those angles sticky.
export function aimStick(x=0,y=0,deadZone=.18){
 x=Number.isFinite(x)?x:0;y=Number.isFinite(y)?y:0;
 const length=Math.hypot(x,y);if(length<=deadZone)return {x:0,y:0};
 return {x:x/Math.max(1,length),y:y/Math.max(1,length)};
}

export const hasAimWeapon = actor => !!ITEMS[actor.equipment?.hand1]?.hockeyStick || (!actor.glaiveInFlight&&!!equippedGlaiveSlot(actor)) ||
  actor.equipment?.hand1!=='glaive'&&['bow','boomerang'].includes(itemKind(actor.equipment?.hand1)) ||
  ['hand1','hand2'].some(slot => ITEMS[actor.equipment?.[slot]]?.magic);

// Visual-only blend: never delays aim direction, firing or damage.
export function updateBowAimBlend(actor,input,dt){
 if(itemKind(actor.equipment?.hand1)!=='bow'){delete actor.bowAimBlend;delete actor.bowVisualAngle;return;}
 const angle=Math.atan2(-(actor.faceX||0),actor.faceY??1),previous=actor.bowVisualAngle??angle;
 const delta=Math.atan2(Math.sin(angle-previous),Math.cos(angle-previous));
 actor.bowVisualAngle=actor.bowAiming||actor.charge>0?angle:previous+delta*(1-Math.exp(-Math.max(0,dt)*22));
 const target=!actor.swimming&&!actor.sleeping&&actor.hp>0&&!!(actor.bowAiming||input.attack||actor.attack>0)?1:0;
 const current=actor.bowAimBlend??0;
 actor.bowAimBlend=current+(target-current)*(1-Math.exp(-Math.max(0,dt)*18));
 if(Math.abs(actor.bowAimBlend-target)<.001)actor.bowAimBlend=target;
}

// The right stick (and mouse/touch aim) is a ranged control, not a
// melee direction. Keep the guard/charge classification above separate.
export function hasDirectionalAim(actor) {
 const main=actor.equipment?.hand1,off=actor.equipment?.hand2;
 if(equippedGlaiveSlot(actor)&&!actor.glaiveInFlight)return true;
 if(['hand1','hand2'].some(slot=>ITEMS[actor.equipment?.[slot]]?.magic))return true;
 const primary=[main,off].find(id=>ITEMS[id]?.damage&&!ITEMS[id]?.utility);
 if(ITEMS[primary]?.shot)return true;
 return main!=='glaive'&&['bow','boomerang'].includes(itemKind(main))||
   actor.glaiveInFlight&&[main,off].some(id=>id!=='glaive'&&ITEMS[id]?.boomerang);
}
const facingInput=new WeakMap(); // transient input, never serialized into saves
const facing=(a)=>({x:a.faceX||0,y:a.faceY??1});
const face=(a,d)=>{a.faceX=d.x;a.faceY=d.y;};
const equalFacing=(a,d)=>d&&Math.abs(a.faceX-d.x)+Math.abs(a.faceY-d.y)<1e-5;
export const lockedMeleeFacing=a=>a.attack>0?(a.swordFacing||a.meleeFacing||null):null;
export const canTurnFromMovement=(a,input)=>!lockedMeleeFacing(a)&&
 !( (facingInput.get(a)?.allowAim??hasDirectionalAim(a))&&Math.hypot(input.aimX||0,input.aimY||0)>.2 );
export function updateAimFacing(actor,input={},allowAim=hasDirectionalAim(actor)) {
 let state=facingInput.get(actor);
 if(!state){state={move:facing(actor),aimed:null,pending:false};facingInput.set(actor,state);}
 state.allowAim=allowAim;
 const mx=input.x||0,my=input.y||0,move=Math.hypot(mx,my);
 const ax=input.aimX||0,ay=input.aimY||0,aim=Math.hypot(ax,ay);
 const locked=lockedMeleeFacing(actor);
 if(move>.15){state.move={x:mx/move,y:my/move};state.pending=!!locked;}
 if(locked){face(actor,locked);return;}
 if(allowAim&&aim>.2){
  if(move<=.15&&!state.aimed&&!state.pending)state.move=facing(actor);
  state.aimed={x:ax/aim,y:ay/aim};face(actor,state.aimed);return;
 }
 if(move>.15||state.pending||!allowAim&&equalFacing(actor,state.aimed))face(actor,state.move);
 state.pending=false;
 if(!allowAim||move>.15||!equalFacing(actor,state.aimed))state.aimed=null;
}
// A spell/staff or returning throwing weapon can fall through to melee.
// Restore movement facing on that exact branch; do not redirect real shots.
export function turnToMeleeMovement(actor) {
 const state=facingInput.get(actor);
 if(state&&(state.pending||equalFacing(actor,state.aimed)))face(actor,state.move);
 if(state){state.aimed=null;state.pending=false;}
}
export function lockMeleeFacing(actor) {
 turnToMeleeMovement(actor);
 actor.meleeFacing=facing(actor);
}
