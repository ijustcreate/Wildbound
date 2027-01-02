// Replacement surface-only wheat school; retired shark IDs stay retired.
import {startJump,tickJump} from './jumping.mjs';
import {FIELD_SHARK_SIZE_MULTIPLIER} from './reed-shark-data.mjs';
export const FIELD_SHARK_KIND='reed_shark_field';
const offsets=[[28,0],[-26,-26],[-26,26]],dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const inside=(f,p,pad=0)=>(Math.abs(p.x-f.x)/(f.w/2+pad))**4+(Math.abs(p.y-f.y)/(f.h/2+pad))**4<1;
const hash=id=>{let h=2166136261;for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296;};
export function wakeFieldSharks(g,t,anchors,live,active,spawn,maxLive,fields,surfaceAt,streamRegion){
 if(t.design.activeRoom||t.activeTwilightReality)return;
 for(const f of fields){if(!anchors.some(p=>dist(p,f)<725))continue;
  const plan={key:'field-shark:'+f.id,biome:'forest'},saved=t.wildBiomeSpawns??={};
  const pending=offsets.map(([x,y],i)=>{const key=plan.key+':'+i,record=saved[key];return {key,record,i,point:record?.home||{x:f.x+x,y:f.y+y}};}).filter(v=>!active.has(v.key)&&(v.record?.defeatedAt==null||t.time-v.record.defeatedAt>=480));
  if(!pending.length||live.length+pending.length>maxLive||live.filter(e=>dist(e,f)<725).length+pending.length>12)continue;
  if(!streamRegion(t,f.x,f.y,4)||pending.some(({point})=>!inside(f,point)||surfaceAt(t.design,point.x,point.y)!=='grass'||g.blocked(point.x,point.y,10)||anchors.some(p=>dist(p,point)<46)))continue;
  for(const {key,record,i,point} of pending){const e=spawn(g,plan,{kind:FIELD_SHARK_KIND,key},point,record);if(!e)continue;
   Object.assign(e,{fieldSharkField:f.id,fieldSharkSlot:i,displayName:'Reed Shark',state:'idle',faceX:1,faceY:0});e.cooldown=.9+i*.22;
   if(record?.defeatedAt!=null)delete saved[key];active.add(key);live.push(e);
  }
 }
}
export function fieldSharkTargets(g,e,targets,fields){
 const f=fields.find(f=>f.id===e.fieldSharkField);if(!f||e.fieldSharkReturning||dist(e,f)>Math.max(f.w,f.h)*.5+210)return [];
 const target=targets.find(p=>p.id===e.fieldSharkTarget||p.id===e.wildRetaliation?.owner&&e.wildRetaliation.until>g.time);
 if(target&&dist(e,target)<245&&dist(f,target)<Math.max(f.w,f.h)*.5+205)return [target];
 return targets.filter(p=>dist(e,p)<105&&inside(f,p,30));
}
function move(g,e,target,dt,speed,surfaceAt,field){const dx=target.x-e.x,dy=target.y-e.y,d=Math.hypot(dx,dy);if(d<1)return false;const step=Math.min(d,speed*dt),aim=Math.atan2(dy,dx);
 for(const turn of [0,.55,-.55]){const a=aim+turn,x=e.x+Math.cos(a)*step,y=e.y+Math.sin(a)*step;if(surfaceAt(g.trainTest.design,x,y)!=='grass'||field&&!inside(field,{x,y}))continue;if(g.moveActor(e,x-e.x,y-e.y)>step*.12){e.faceX=Math.cos(a);e.faceY=Math.sin(a);e.moving=true;e.walking=speed<e.speed*.85;e.movementGait=e.walking?'walk':'run';return true;}}return false;}
function schoolPoint(g,e,f){const t=g.trainTest.time*.42+hash(f.id)*Math.PI*2,dx=Math.cos(t),dy=-Math.sin(t),[fore,side]=offsets[e.fieldSharkSlot]||offsets[0];return {x:f.x+Math.sin(t)*f.w*.21+dx*fore-dy*side*.72,y:f.y+Math.cos(t)*f.h*.2+dy*fore+dx*side*.72};}
export function tickFieldShark(g,e,targets,dt,fields,surfaceAt,clearShot){
 const f=fields.find(f=>f.id===e.fieldSharkField);if(!f)return true;e.moving=false;e.walking=false;e.attack=Math.max(0,(e.attack||0)-dt);e.flash=Math.max(0,(e.flash||0)-dt);e.cooldown=Math.max(0,(e.cooldown||0)-dt);
 if(e.hp<=0)return true;if(e.frozen>0||e.stun>0||e.state==='snared'){delete e.fieldSharkPounce;tickJump(e,dt,g);delete e.fieldSharkStrike;delete e.poseTime;delete e.animationAction;e.frozen=Math.max(0,(e.frozen||0)-dt);e.stun=Math.max(0,(e.stun||0)-dt);if(e.state==='snared'){e.timer-=dt;if(e.timer<=0)e.hp=0;}return true;}
 const p=targets[0];if(e.fieldSharkPounce){const s=e.fieldSharkPounce;s.age+=dt;if(s.age<.18)return true;
  if(!s.launched){s.launched=true;if(!startJump(e)){delete e.fieldSharkPounce;return true;}e.state='pounce';delete e.animationAction;}
  if(e.jumpHeight>0&&s.travel<s.limit){const step=Math.min(e.speed*1.65*dt,s.limit-s.travel),x=e.x+s.dx*step,y=e.y+s.dy*step;if(surfaceAt(g.trainTest.design,x,y)==='grass'){const moved=g.moveActor(e,s.dx*step,s.dy*step);s.travel+=moved;if(moved<step*.2)s.travel=s.limit;}else s.travel=s.limit;}
  tickJump(e,dt,g);if(e.jumpHeight<=0){for(const q of targets){const d=dist(e,q)||1;if(d<42*FIELD_SHARK_SIZE_MULTIPLIER&&((q.x-e.x)*s.dx+(q.y-e.y)*s.dy)/d>.1&&(q.jumpHeight||0)<22&&clearShot(g,e,q))g.hurt(q,e.damage,e);}e.attack=.2;e.state='recover';e.cooldown=2;e.fieldSharkRecover=.55;delete e.fieldSharkPounce;}return true;}
 if(e.jumpHeight>0||e.landTime>0)tickJump(e,dt,g);
 if(e.fieldSharkStrike){const s=e.fieldSharkStrike;s.age+=dt;e.poseTime=Math.min(1,s.age/.62);if(s.age<.43)return true;
  if(!s.hit){s.hit=true;e.state='bite';e.attack=.2;e.animationAction='bite';for(const q of targets){const d=dist(e,q)||1;if(d<42*FIELD_SHARK_SIZE_MULTIPLIER&&((q.x-e.x)*s.dx+(q.y-e.y)*s.dy)/d>.44&&(q.jumpHeight||0)<22&&clearShot(g,e,q))g.hurt(q,e.damage,e);}g.onSound?.('attack',e);}
  if(s.age>=.64){delete e.fieldSharkStrike;delete e.poseTime;e.animationAction='idle';e.state='recover';e.cooldown=1.25+(e.fieldSharkSlot||0)*.13;e.fieldSharkRecover=.65;}return true;}
 if(e.fieldSharkRecover>0){e.fieldSharkRecover-=dt;if(e.fieldSharkRecover>0)return true;delete e.fieldSharkRecover;}
 if(p&&!e.fieldSharkReturning&&dist(e,f)<Math.max(f.w,f.h)*.5+205){e.fieldSharkTarget=p.id;const d=dist(e,p)||1;e.faceX=(p.x-e.x)/d;e.faceY=(p.y-e.y)/d;e.state='hunt';delete e.animationAction;
  if(d<40*FIELD_SHARK_SIZE_MULTIPLIER&&e.cooldown<=0&&clearShot(g,e,p)){e.fieldSharkStrike={age:0,dx:e.faceX,dy:e.faceY,hit:false};e.state='windup';e.animationAction='windup';e.poseTime=0;return true;}if(d>52&&d<92&&e.cooldown<=0&&clearShot(g,e,p)&&surfaceAt(g.trainTest.design,p.x,p.y)==='grass'){e.fieldSharkPounce={age:0,dx:e.faceX,dy:e.faceY,limit:d-20,travel:0,launched:false};e.state='windup';return true;}if(d>26*FIELD_SHARK_SIZE_MULTIPLIER)move(g,e,p,dt,e.speed*1.18,surfaceAt);return true;}
 if(e.fieldSharkTarget!=null||!inside(f,e)){e.fieldSharkReturning=true;delete e.fieldSharkTarget;}
 if(e.fieldSharkReturning){e.state='hunt';delete e.animationAction;move(g,e,{x:e.homeX,y:e.homeY},dt,e.speed*.8,surfaceAt);if(inside(f,e)&&dist(e,{x:e.homeX,y:e.homeY})<35){delete e.fieldSharkReturning;e.cooldown=.65;}return true;}
 e.state='idle';delete e.animationAction;move(g,e,schoolPoint(g,e,f),dt,e.speed*.52,surfaceAt,f);return true;
}
