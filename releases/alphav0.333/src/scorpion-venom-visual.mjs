// Small, bounded visual-only venom drops. Simulation samples the same native
// tail pose as the actor renderer and stores detached droplets in world space;
// neither poison status nor damage/hazard code is involved.
import {nightMotions,nightAction,nightFrame} from './night-rigs.mjs';
import {poseAt,projectPoint,facingIndex} from './player-motion.mjs';
import {scorpionBossRenderPose,scorpionStingerPoint} from './scorpion-boss-motion.mjs';
const states=new WeakMap(),MAX=4;
function state(e){let s=states.get(e);if(!s){s={drops:[],timer:.28+(Number(e.id)||0)%7*.065,lastTick:null,serial:0,room:e.room||null};states.set(e,s);}return s;}
export function scorpionVenomDrops(e){return states.get(e)?.drops||[];}
export function tickScorpionVenom(g,e,dt){
 if(e?.kind!=='scorpion_boss'||!Number.isFinite(dt)||dt<=0)return;
 const s=state(e),time=g.time||0;if(s.lastTick===time)return;s.lastTick=time;dt=Math.min(.09,dt);
 if(s.room!==(e.room||null)){s.room=e.room||null;s.drops.length=0;}
 for(let i=s.drops.length-1;i>=0;i--){const p=s.drops[i];p.age+=dt;if(p.age>p.life){s.drops.splice(i,1);continue;}p.vz-=84*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z=Math.max(0,p.z+p.vz*dt);if(p.z===0&&!p.landed){p.landed=true;p.vx=p.vy=p.vz=0;p.life=Math.min(p.life,p.age+.13);}}
 if(e.hp<=0||e.room||e.dead)return;
 s.timer-=dt;if(s.timer>0||s.drops.length>=MAX)return;
 const model=nightMotions.scorpion_boss,action=nightAction(e.kind,e,model),frame=nightFrame(e.kind,e,time,model),raw=poseAt(model,action,frame),pose=scorpionBossRenderPose(model,raw,{...e,scorpionIdlePose:poseAt(model,'idle',0)}),tip=scorpionStingerPoint(pose);
 if(!tip)return;const d=facingIndex(e.faceX,e.faceY),p=projectPoint(tip,d),scale=e.scorpionRenderScale||.96;
 const jitter=((++s.serial*37+(Number(e.id)||0)*19)%9-4)*.24;s.drops.push({x:e.x+p.x*scale,y:e.y+(p.y+tip[2])*scale,z:Math.max(1,tip[2]*scale+(e.jumpHeight||0)),vx:jitter,vy:-jitter*.34,vz:-2,age:0,life:1.12,landed:false});s.timer=.67+(s.serial%3)*.12;
}
export function drawScorpionVenom(c,e){const drops=scorpionVenomDrops(e);if(!drops.length)return;c.save();for(const p of drops){const fade=Math.min(1,(p.life-p.age)*5);const x=Math.round(p.x),y=Math.round(p.y-p.z);if(p.landed){c.fillStyle='rgba(140,205,68,'+(.26*fade)+')';c.fillRect(x-1,y,3,1);continue;}c.fillStyle='rgba(58,112,31,'+(.75*fade)+')';c.fillRect(x,y,1,3);c.fillStyle='rgba(184,232,105,'+(.88*fade)+')';c.fillRect(x,y+1,1,1);}c.restore();}
