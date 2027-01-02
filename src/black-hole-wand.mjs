import {drawDirectionalFx} from './directional-fx.mjs';
import {reserveDirectionalParticleFrame} from './particles.mjs';
export const EVENTIDE_WAND='eventide_wand';
export const BLACK_HOLE_RADIUS=112,BLACK_HOLE_DURATION=3.05,BLACK_HOLE_MAX=4;
const EMPTY=Object.freeze([]),states=new WeakMap(),consumed=new WeakSet(),clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const key=g=>g.trainTest||g;
const layer=g=>g.trainTest?.design?.activeRoom||g.generatedEnvironment||'outside';
function state(g,create=false){
 if(!g||typeof g!=='object')return null;
 const k=key(g);let s=states.get(k);
 if(s&&s.layer!==layer(g)){states.delete(k);s=null;}
 if(!s&&create){s={layer:layer(g),holes:[],deaths:[]};states.set(k,s);}
 return s;
}
const live=(h,t)=>t>=h.start&&t<h.start+h.duration;
export function activeBlackHoles(g){
 const s=state(g);if(!s?.holes.length)return EMPTY;
 const t=Number(g.time)||0;
 return s.holes.every(h=>live(h,t))?s.holes:s.holes.filter(h=>live(h,t));
}
export function blackHoleStrength(h,t){
 const age=Math.max(0,t-h.start);
 return clamp(Math.min(age/.18,(h.duration-age)/.42),0,1);
}
function distance(h,p){return Math.hypot(p.x-h.x,p.y-h.y);}
function unobstructed(g,a,b,r=2){
 if(typeof g.projectileBlocked!=='function')return true;
 const dx=b.x-a.x,dy=b.y-a.y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/8));
 for(let i=1;i<n;i++)if(g.projectileBlocked(a.x+dx*i/n,a.y+dy*i/n,r,false,a))return false;
 return true;
}
function blocked(g,x,y,r=3){return !!g.blocked?.(x,y,r,false,false,false,0,0);}
export function spawnBlackHole(g,p,origin,aim,damage,charge){
 if(!p||p.hp<=0||p.room||p.trainRide||p.pirateRide||p.swimming||p.underWildIce||p.succubusCharm)return false;
 const n=Math.hypot(aim.x,aim.y);if(!(n>.01))return false;
 const dx=aim.x/n,dy=aim.y/n,range=96+72*clamp((charge-.62)/.58,0,1);
 let center=null;
 for(let d=range;d>=44;d-=8){
  const q={x:origin.x+dx*d,y:origin.y+dy*d};
  if(!blocked(g,q.x,q.y,10)&&unobstructed(g,origin,q,4)){center=q;break;}
 }
 if(!center)return false;
 const s=state(g,true),t=g.time||0;s.holes=s.holes.filter(h=>live(h,t)&&h.owner!==p.id);
 if(s.holes.length>=BLACK_HOLE_MAX)s.holes.shift();
 const h={...center,owner:p.id,radius:BLACK_HOLE_RADIUS,duration:BLACK_HOLE_DURATION,start:t,
  pulseAt:t+.25,pulseDamage:Math.max(2,Math.round(damage*.28)),faceX:dx,faceY:dy,age:0,strength:0};
 s.holes.push(h);return true;
}
function nearest(g,p,r=0){
 let best=null,bestD=Infinity;
 for(const h of activeBlackHoles(g)){const d=distance(h,p);if(d<h.radius+r&&d<bestD&&unobstructed(g,h,p)){best=h;bestD=d;}}
 return best;
}
export const blackHoleCapturesXP=(g,orb)=>!!nearest(g,orb);
export function blackHoleVegetation(g,x,y){
 const holes=activeBlackHoles(g);if(!holes.length)return null;
 let xForce=0,yForce=0,weight=0;
 for(const h of holes){
  const dx=h.x-x,dy=h.y-y,d=Math.hypot(dx,dy);if(d>=h.radius||d<1)continue;
  const f=(1-d/h.radius)*blackHoleStrength(h,g.time);xForce+=dx/d*f;yForce+=dy/d*f;weight=Math.max(weight,f);
 }
 if(weight<=0)return null;
 return {x:clamp(xForce,-1,1),y:clamp(yForce,-1,1),strength:weight};
}
function step(g,h,p,dt,speed,useActor=false){
 const d=distance(h,p);if(d<2)return;
 const v=Math.min(d,speed*dt*blackHoleStrength(h,g.time)*(1-.62*d/h.radius));
 const x=(h.x-p.x)*v/d,y=(h.y-p.y)*v/d;
 if(useActor&&g.moveActor){g.moveActor(p,x,y);return;}
 if(!blocked(g,p.x+x,p.y+y,3)){p.x+=x;p.y+=y;return;}
 if(!blocked(g,p.x+x,p.y,3))p.x+=x;
 if(!blocked(g,p.x,p.y+y,3))p.y+=y;
}
const movable=e=>!e.stationary&&!e.rootedStructure&&!e.unattackable&&!e.immovable&&!e.railwaySurface&&!e.controlledBy&&!e.pirateRide&&!e.trainRide&&
 !['vine','carnivorous_flower','bee_hive','turret','tiki_crab_witch_doctor'].includes(e.kind)&&!e.ashenDuelBoss&&!e.smokeMonsterRole&&!e.trialRole;
const loose=l=>l&&l.qty>0&&!l.room&&!l.protected&&!l.questItem&&!l.recovery&&!l.recoveryId&&!l.railwaySurface&&!l.surfaceEmbedded&&!l.quicksandHidden&&!l.scavenger&&!l.hidden;
export function tickBlackHoles(g,dt,targets,hit){
 const s=state(g);if(!s)return;
 const t=g.time||0;s.deaths=s.deaths.filter(d=>t-d.start<.48);s.holes=s.holes.filter(h=>live(h,t)&&g.players.some(p=>p.id===h.owner&&p.hp>0&&!p.room));
 if(!s.holes.length)return;
 for(const h of s.holes){
  h.age=t-h.start;h.strength=blackHoleStrength(h,t);
  const owner=g.players.find(p=>p.id===h.owner&&p.hp>0&&!p.room);
  if(!owner)continue;
  const pulse=t+1e-8>=h.pulseAt;if(pulse)h.pulseAt=t+.50;
  h.visualEnergy=Math.max(0,(h.visualEnergy||0)-dt*1.8);let pressure=0;
  let n=0;
  for(const e of targets(g,owner)){
   if(n>=24)break;
   if(!e||!e.kind||g.players.includes(e)||e.hp<=0||e.room||e.defeated||e.unattackable||e.practiceTarget||e.friendly||e.allyOwner!=null||['ally','neutral'].includes(e.faction)||distance(h,e)>=h.radius||!unobstructed(g,h,e)||nearest(g,e)!==h)continue;
   n++;if(movable(e)&&(e.jumpHeight||0)<42)step(g,h,e,dt,e.boss?44:135,true);
   pressure+=Math.max(0,1-distance(h,e)/h.radius);
   if(pulse){
    const hp=e.hp;hit(e,h.pulseDamage,owner,{owner:owner.id,weapon:EVENTIDE_WAND,slot:'hand1',secondary:true});
    if(e.hp<hp){h.visualEnergy=Math.min(1,(h.visualEnergy||0)+.27);
     if(hp>0&&e.hp<=0){consumed.add(e);if(s.deaths.length>=24)s.deaths.shift();s.deaths.push({actor:{...e,hp:Math.max(1,hp),flash:0,attack:0,moving:false,animationAction:'idle'},x:e.x,y:e.y,start:t,cx:h.x,cy:h.y,id:e.id});}
    }
   }
  }
  h.visualCrowd=(h.visualCrowd||0)+(Math.min(1,pressure/2.7)-(h.visualCrowd||0))*Math.min(1,dt*7);
  n=0;
  for(const l of g.loot||[]){
   if(n>=64)break;
   if(!loose(l)||distance(h,l)>=h.radius||nearest(g,l)!==h)continue;
   n++;step(g,h,l,dt,184);
  }
  n=0;
  for(let i=(g.xpOrbs?.length||0)-1;i>=0&&n<96;i--){
   const orb=g.xpOrbs[i];if(distance(h,orb)>=h.radius||nearest(g,orb)!==h)continue;
   n++;step(g,h,orb,dt,290);orb.vx=orb.vy=0;orb.z=Math.max(0,(orb.z||0)-100*dt);orb.vz=0;
   if(distance(h,orb)<=9)g.xpOrbs.splice(i,1); // swallowed; never collectXP
  }
 }
}
// Only the actual lethal gravity pulse marks a cosmetic consumed corpse.
export function blackHoleConsumedActor(a){if(a?.hp>0){consumed.delete(a);return false;}return !!a&&consumed.has(a);}
export function drawBlackHoleDeaths(c,g,visible,paint){
 const s=state(g);if(!s?.deaths.length)return;
 const t=g.time||0;
 for(const d of s.deaths){
  const u=clamp((t-d.start)/.42,0,1);if(u>=1||!visible(d,120))continue;
  const ease=1-(1-u)**3,x=d.x+(d.cx-d.x)*ease,y=d.y+(d.cy-d.y)*ease;
  const scale=Math.max(.03,1-u*u*.97);c.save();c.globalAlpha*=1-u*.72;c.translate(x,y);c.scale(scale,scale);c.translate(-d.x,-d.y);paint(d.actor);c.restore();
  // A small native pixel pop collapses around the real enemy position.
  c.save();c.globalAlpha*=1-u;for(let i=0;i<10;i++){const a=i*Math.PI*.2+u*3,r=(1-u)*14+2;c.fillStyle=i%3?'#fc8438':'#ffe4a1';c.fillRect(Math.round(x+Math.cos(a)*r),Math.round(y-8+Math.sin(a)*r*.58),2,2);}c.restore();
 }
}
const tau=Math.PI*2,fract=v=>v-Math.floor(v);
function ellipsePixels(c,x,y,rx,ry,color){
 c.fillStyle=color;c.beginPath();for(let yy=-Math.round(ry);yy<=ry;yy+=2){const span=Math.round(Math.sqrt(Math.max(0,1-(yy/ry)**2))*rx);if(span)c.rect(Math.round(x-span),Math.round(y+yy),span*2,2);}c.fill();
}
export function blackHoleVisualPose(h,time){
 const age=Math.max(0,time-h.start),f=blackHoleStrength(h,time),energy=h.visualEnergy||0,crowd=h.visualCrowd||0;
 const intensity=clamp(.62+.42*energy+.31*crowd,.6,1.35);
 const pulse=1+.065*Math.sin(age*8.2)+.032*Math.sin(age*17.3)+.09*energy+.07*crowd;
 return {age,f,energy,crowd,intensity,pulse,rx:49*pulse,ry:16*pulse*(1+.095*Math.sin(age*4.6)),orb:14.3*pulse+energy*2+crowd*2,spin:age*7.8+.18*Math.sin(age*11.3)};
}
export function blackHoleLightSources(g){
 return activeBlackHoles(g).map(h=>{
  const v=blackHoleVisualPose(h,g.time||0);
  // Native world-light field uses stable radius and intensity signature;
  // breathing envelope is animated at composite time, not rebuilt per frame.
  const level=clamp(v.f*(.66+.18*v.energy+.13*v.crowd+.08*Math.sin(v.age*9)),0,1);
  const intensity=Math.ceil(level*8)/8;
  return {x:h.x,y:h.y,height:18,radius:135,intensity,color:'#ef692b',owner:'eventide:'+h.owner+':'+h.start,
    flicker:intensity?level/intensity:0,radiusFlicker:v.pulse};
 }).filter(s=>s.flicker>.001);
}
export function drawBlackHoles(c,g,visible=()=>true,front=false){
 for(const h of activeBlackHoles(g)){
  if(!visible(h,h.radius+35))continue;
  const v=blackHoleVisualPose(h,g.time||0),{age,f,energy,crowd,pulse,rx,ry,orb,spin,intensity}=v;if(f<=0)continue;
  const x=h.x,y=h.y-8;
  c.save();const alpha=c.globalAlpha;c.globalAlpha=alpha*f;
  if(!front){
   // Wide, nearly horizontal falloff. Native atlas texture remains as the
   // turbulent amber underpainting, with an accelerated, subtly rocking phase.
   c.globalAlpha=alpha*f*.32;ellipsePixels(c,x,y+8,rx+6,ry+3,'#3a1714');
   
   // Bloom is a warm annulus, never a center-filling glow.
   c.save();c.translate(x,y);c.scale(1,ry/rx);c.globalCompositeOperation='screen';const radius=rx+15;
   const glow=c.createRadialGradient(0,0,0,0,0,radius);glow.addColorStop(0,'#f45e1900');glow.addColorStop(.36,'#f45e1900');glow.addColorStop(.64,'#ab30263b');glow.addColorStop(.80,'#f6652560');glow.addColorStop(1,'#ff841500');c.globalAlpha=alpha*f*Math.min(1,intensity);c.fillStyle=glow;c.fillRect(-radius,-radius,radius*2,radius*2);c.restore();
  }
  // The original atlas already contains separate depth strips. Render the
  // rear half in the world pass, then the opaque core after actors and the
  // foreground strip *over* the core, clipped to the near plane.
  if(front){
   c.globalAlpha=alpha*f;ellipsePixels(c,x,y,orb,orb*.83,'#050207');
  }
  c.save();
  if(front){c.beginPath();c.rect(x-rx-24,y+orb*.29,2*(rx+24),ry+30);c.clip();}
  c.globalAlpha=alpha*f;c.translate(x,y);
  c.transform(1,Math.sin(age*4.4)*.035,Math.sin(age*5.1)*.05,.74+Math.sin(age*4.6)*.045,0,0);
  drawDirectionalFx(c,'black_hole',0,18,age*2.8,{size:Math.min(108,h.radius*.86)*pulse,loop:true,opacity:1,faceX:h.faceX,faceY:h.faceY,layer:front?'front':'back',permit:reserveDirectionalParticleFrame});
  c.restore();
  // Thin incandescent inner rim: the near arc crosses the bottom of the
  // black sphere, never filling its interior with additive light.
  for(let i=0;i<=40;i++){
   const a=i*tau/40,ss=Math.sin(a);if((ss>=0)!==front)continue;
   const rr=orb*1.16+1.6*Math.sin(a*3+spin),hh=orb*.56+1.2*Math.sin(age*8+a*4);
   const hot=.63+.37*Math.sin(a*6-spin*1.8);
   c.globalAlpha=alpha*f*(.73+hot*.27);
   c.fillStyle=hot>.56?'#fff5d0':'#ffb95d';
   c.fillRect(Math.round(x+Math.cos(a)*rr),Math.round(y+ss*hh+3),2,hot>.76?2:1);
  }
  // Counter-twisting pixel arcs, irregular radial phase and warm sparks.
  // 110 bounded native points per pass, no allocation or gameplay RNG.
  for(let band=0;band<3;band++)for(let i=0;i<54;i++){
   const b=i*tau/54,angle=b+spin*(band===2?-.72:1+band*.14)+.17*Math.sin(b*5+age*8+band*2);
   const s=Math.sin(angle);if((s>=0)!==front)continue;
   const wave=.82+band*.075+.045*Math.sin(b*9+age*13+band);
   const r=rx*wave,yy=ry*wave,fade=.35+.65*Math.pow(.5+.5*Math.sin(b*7-age*(12+band*3)+band),2);
   c.fillStyle=band===0?'#a12d24':band===1?'#fa6c22':fade>.72?'#fff0bf':'#ffac3e';
   c.globalAlpha=alpha*f*Math.min(1,fade*intensity);const pixel=band===2&&fade>.8?3:2;
   c.fillRect(Math.round(x+Math.cos(angle)*r),Math.round(y+s*yy+Math.sin(angle*3+age*5)*2),pixel,pixel);
  }
  if(!front){
   for(let i=0;i<36;i++){
    const u=fract(i*.618034+age*(.63+i%5*.072)),r=h.radius*(1-u)*(.86+.1*Math.sin(age*3+i));
    const a=i*2.399963+spin*.66+u*3+.13*Math.sin(age*9+i),wobble=.39+.045*Math.sin(age*4.2+i*1.8);
    const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r*wobble;
    c.fillStyle=i%4?'#f16826':'#fff0a0';c.globalAlpha=alpha*f*Math.sin(Math.PI*u)*.78*intensity;
    c.fillRect(Math.round(px),Math.round(py),i%4?2:3,1);
    if(i%3===0)c.fillRect(Math.round(px-Math.cos(a)*3),Math.round(py-Math.sin(a)*2),1,1);
   }
  }
  c.restore();
 }
}
// World-space optics only: anchored roots remain fixed; upper branches bend
// toward the field and tremble. Call only before local prop composition.
export const blackHoleTreeRoot=p=>Number.isFinite(p.rootY)?p.rootY:p.y+(p.size||0)*(p.kind==='palm'?.19:.35);
export function blackHoleTreeTransform(c,g,p){
 const y=blackHoleTreeRoot(p),q=blackHoleVegetation(g,p.x,y);if(!q)return false;
 const shake=Math.sin((g.time||0)*27+(p.seed||0))*.015*q.strength;
 c.translate(p.x,y);c.transform(1,0,-q.x*.11+shake,1-q.y*.055,0,0);c.translate(-p.x,-y);
 return true;
}
