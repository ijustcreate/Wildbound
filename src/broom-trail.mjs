import {broomPoint,BROOM_SEAT_DROP} from './broom-art.mjs';
import {playerModelFor,playerRenderPose,playerProjector,facingIndex} from './player-motion.mjs';
import {PLAYER_RENDER_SIZE} from './render-settings.mjs';
import {expeditionSceneFor} from './expedition-player-layers.mjs';

// Visual history stays out of player saves and advances once per simulation tick,
// never once per camera. Each mote keeps its original world position through turns.
const histories=new WeakMap();
export const BROOM_TRAIL_STYLES=Object.freeze({
 flying_broom:{tail:-34,colors:['#b194f5','#d8adf4','#83bbed'],core:'#fff0ff',spread:8,life:.72},
 nimbus_2000:{tail:-45,colors:['#83c9ee','#b8e8f4','#a5a9f2'],core:'#f0fbff',spread:6,life:.76},
 firebolt:{tail:-49,colors:['#efb96f','#e5a0ce','#b19ae8'],core:'#fff2cb',spread:7,life:.64},
});
const noise=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
export function broomTrailAnchor(p,time){
 const style=BROOM_TRAIL_STYLES[p.broomMount?.item?.type];
 if(!style)return null;
 const model=playerModelFor(p),d=facingIndex(p.faceX,p.faceY);
 const pelvis=playerProjector(model)(playerRenderPose(p,time,model).pelvis,d);
 const tail=broomPoint(d,style.tail),scale=PLAYER_RENDER_SIZE*(model.gameplayScale??1)/48;
 const lift=(p.jumpHeight||0)+(p.groundHeight||0)+(p.trainVisualLift||0);
 return {x:p.x+(pelvis.x+tail.x)*scale,y:p.y-lift+(pelvis.y+BROOM_SEAT_DROP+tail.y)*scale,
  depth:p.y+Math.cos(d*Math.PI/4)*style.tail*.52*scale,lift};
}
export function tickBroomTrails(g,dt){
 let state=histories.get(g);
 if(!state&&!g.players.some(p=>BROOM_TRAIL_STYLES[p.broomMount?.item?.type]))return;
 const world=g.trainTest||g.terrain;
 if(!['play','won'].includes(g.phase)){histories.delete(g);return;}
 if(g.paused||g.trainTest?.preparing||g.worldTravel)return;
 if(!state||state.world!==world||g.time<state.time){state={world,time:g.time,players:new Map()};histories.set(g,state);}
 dt=Math.max(0,Math.min(dt,.05));
 if(!dt)return;
 state.time=g.time;
 const present=new Set(g.players);
 for(const p of state.players.keys())if(!present.has(p))state.players.delete(p);
 for(const p of g.players){
  const scene=g.trainTest?expeditionSceneFor(g,p):'board';
  let trail=state.players.get(p);
  if(!trail||trail.scene!==scene){trail={scene,particles:[],serial:0,distance:0};state.players.set(p,trail);}
  const moved=trail.last?Math.hypot(p.x-trail.last.x,p.y-trail.last.y):0;
  if(moved>80){trail.particles.length=0;trail.distance=0;} // travel/teleport, not a flight segment
  for(const q of trail.particles)q.age+=dt;
  trail.particles=trail.particles.filter(q=>q.age<q.life);
  const style=BROOM_TRAIL_STYLES[p.broomMount?.item?.type];
  const flying=style&&p.broomMount.kind!=='astral-steed'&&p.hp>0&&p.jumpHeight>0&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.vehicleId;
  const anchor=flying?broomTrailAnchor(p,g.time):null;
  const previous=trail.last;
  if(anchor&&previous?.anchor&&previous.mount===p.broomMount&&moved>.15&&moved<=80&&!p.ui){
   // Fixed distance sampling keeps the same density at 30, 60 or 120 Hz.
   const spacing=4.5,carry=trail.distance,count=Math.min(12,Math.floor((carry+moved)/spacing));
   trail.distance=(carry+moved)%spacing;
   for(let i=1;i<=count;i++){
    const n=++trail.serial,t=Math.min(1,(i*spacing-carry)/moved),seed=n+(Number(p.id)||0)*193;
    const side=(noise(seed)-.5)*style.spread;
    const dx=p.x-previous.x,dy=p.y-previous.y,len=Math.hypot(dx,dy)||1;
    const x=previous.anchor.x+(anchor.x-previous.anchor.x)*t-dy/len*side;
    const y=previous.anchor.y+(anchor.y-previous.anchor.y)*t+dx/len*side*.65;
    trail.particles.push({x,y,depth:previous.anchor.depth+(anchor.depth-previous.anchor.depth)*t,lift:anchor.lift,
     age:(1-t)*dt,life:style.life*(.75+noise(seed+2)*.4),seed,star:noise(seed+3)>.73,
     color:style.colors[n%3],core:style.core,vx:-dy/len*side*2,vy:dx/len*side*1.3-2});
   }
  }else trail.distance=0;
  if(trail.particles.length>96)trail.particles.splice(0,trail.particles.length-96);
  trail.last={x:p.x,y:p.y,anchor,mount:p.broomMount};
 }
}
export function broomTrailParticles(g){
 const state=histories.get(g);
 if(!state||state.world!==(g.trainTest||g.terrain))return [];
 const scene=g.trainTest?expeditionSceneFor(g):'board';
 return [...state.players.values()].filter(t=>t.scene===scene).flatMap(t=>t.particles);
}
export function drawBroomTrailParticle(c,q){
 const t=q.age/q.life,fade=Math.min(1,(1-t)*2.4)*Math.min(1,(q.age+.025)/.07),x=Math.round(q.x+q.vx*q.age),y=Math.round(q.y+q.vy*q.age);
 const twinkle=.78+.22*Math.sin(q.seed+q.age*9);
 c.save();
 c.globalAlpha*=fade;
 const alpha=c.globalAlpha;
 c.fillStyle=q.color;c.globalAlpha=alpha*.13;
 const halo=q.star?3:2;
 c.fillRect(x-halo,y-1,halo*2+1,3);
 if(q.star)c.fillRect(x-1,y-3,3,7);
 c.globalAlpha=alpha*twinkle*.8;
 if(q.star&&t<.85){c.fillRect(x-2,y,5,1);c.fillRect(x,y-2,1,5);}
 else c.fillRect(x,y,t<.45?2:1,1);
 c.globalAlpha=alpha*twinkle;c.fillStyle=q.star?q.core:q.color;c.fillRect(x,y,1,1);
 c.restore();
}
