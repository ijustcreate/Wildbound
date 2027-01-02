// One source of truth for Ironwood bat elevation above the belt plane.
// Approach cruises; visible windup descends into a short contact strike;
// recovery rises. Combat and drawing use exactly this height, not a shifted
// ground lane. The shadow remains attached to the actual projected footprint.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*clamp(t);
export function ironwoodBatHeight(actor){
 if(actor?.type!=='bat')return 0;
 if(Number.isFinite(actor.life))return (actor.deathHeight??12)*clamp(actor.life/.7);
 const cruise=15+3*Math.sin((actor.anim||0)*5.5+(actor.id||0)*.37);
 if(actor.stun>0)return lerp(5,cruise,1-actor.stun/.22);
 if(actor.phase==='windup')return lerp(cruise,5,1-(actor.timer||0)/.28);
 if(actor.phase==='strike')return 5+Math.sin((1-clamp((actor.timer||0)/.23))*Math.PI)*1.5;
 if(actor.phase==='recover')return lerp(5,cruise,1-(actor.timer||0)/.52);
 return cruise;
}
export function ironwoodBatCenter(actor){return ironwoodBatHeight(actor)+8;}
export function ironwoodBatMeleeReach(actor,move){
 if(actor?.type!=='bat')return true;
 const center=ironwoodBatCenter(actor),height=move.nova?22:move.kind==='heavy'?21:move.combo===2?19:17,tolerance=move.nova?20:move.kind==='heavy'?14:9;
 return Math.abs(center-height)<=tolerance;
}
export function ironwoodBatProjectileReach(actor,bolt){
 if(actor?.type!=='bat')return true;
 return Math.abs(ironwoodBatCenter(actor)-(bolt.style==='arrow'?19:12))<=(bolt.style==='arrow'?10:14);
}
export function ironwoodAirContact(a,b){return Math.abs(ironwoodBatHeight(a)-ironwoodBatHeight(b))<=10;}
