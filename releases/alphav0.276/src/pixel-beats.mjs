// Presentation beats are subdivisions of the 60 Hz world clock. Offsetting the
// sampling instant spreads updates without changing the direction of a gust.
export const beats=Object.freeze({run:15,walk:12,fire:12,grass:10,water:10,bush:6,branch:6,leaf:5,distant:3,cloud:2});
export function beatFrame(time,hz,group=0){
 const period=60/hz;
 return Math.floor((time*60+1e-7-group%period)/period);
}
export function beatTime(time,hz,group=0){
 return (beatFrame(time,hz,group)+group%(60/hz)*hz/60)/hz;
}
export const plantGroup=(x,y)=>Math.abs((Math.floor(x)*17+Math.floor(y)*31)|0);
const breezeSamples=new WeakMap();
export function sampleBreeze(prop,time,hz,x,y,strength,wind){
 const t=beatTime(time,hz,plantGroup(x,y));
 let last=breezeSamples.get(prop);
 if(last&&last.t===t&&last.x===x&&last.y===y&&last.strength===strength)return last.value;
 if(!last){last={};breezeSamples.set(prop,last);}
 last.t=t;last.x=x;last.y=y;last.strength=strength;
 return last.value=wind(x,y,t,strength);
}
// Hold the pose, never the actor's position, direction, hitbox or action.
export class GaitSamples{
 samples=new Map();
 sample(actor,action,time){
  // The interpolation pass can supply a fresh presentation copy each draw.
  const key=actor.id??actor;
  if((action!=='walk'&&action!=='run')||!Number.isFinite(actor.step)){
   this.samples.delete(key);return actor;
  }
  const frame=beatFrame(time,beats[action]);
  let last=this.samples.get(key);
  if(!last||last.frame!==frame||last.action!==action){
   if(this.samples.size>=64)this.samples.clear();
   this.samples.set(key,{action,frame,step:actor.step});return actor;
  }
  return last.step===actor.step?actor:{...actor,step:last.step};
 }
}
