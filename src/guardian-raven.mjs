// Animation state belongs to the renderer, never the save or the enemy list.
const clamp=t=>Math.min(1,Math.max(0,t));
export function guardianFlight(states,actor,time){
 const moving=!!actor.moving||['walk','run','cast'].includes(actor.animationAction);
 const old=states.get(actor);
 const amount=old&&time>=old.at?clamp(old.from+(time-old.at)*(old.moving?1/.38:-1/.6)):Number(moving);
 if(!old||time<old.at||moving!==old.moving)states.set(actor,{moving,at:time,from:amount});
 return {amount,moving};
}

// Card actors are rebuilt for every frame. Synchronize with the five-second
// idle and cast cycle without depending on the window's render rate.
export function albumFlight(time){
 const t=(time%5+5)%5;
 return {portrait:true,moving:t>=3.6,amount:t>=3.6?clamp((t-3.6)/.38):clamp(1-t/.6)};
}

export function guardianRavenPose(flight,time,cap,body){
 const {amount,moving}=flight;
 const weight=amount*amount*(3-2*amount);
 const phase=moving?(amount<1?'takeoff':'fly'):amount===0?'perch':'landing';
 const dx=body.faceX||0,dy=body.faceY||0;
 const orbit=flight.portrait?time*Math.PI*2/5:time*3.2;
 const x=flight.portrait?body.x-10+6*Math.cos(orbit):body.x-17*dx+8*Math.cos(orbit);
 const y=flight.portrait?body.y-21+2*Math.sin(orbit):body.y-20-5*dy+3*Math.sin(orbit);
 return {kind:'raven',hp:1,id:0,faceX:weight>.75&&dx<-.3?-1:1,faceY:0,
  raven:{phase,phaseTime:moving?amount*.38:(1-amount)*.45},
  x:cap.x+(x-cap.x)*weight,y:cap.y+(y-cap.y)*weight-(flight.portrait?2:5)*Math.sin(Math.PI*weight)};
}
