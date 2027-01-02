import {tickFlameSkullParticles} from './flame-skull-trail.mjs';
import {damageDebug,traceCircle} from './damage-range-debug.mjs';
import {inscription} from './cemetery-vaults.mjs';
import {wildCemeteryGraves} from './wild-cemetery-site.mjs';
import {clearShot} from './navigation.mjs';

export const FLAME_SKULL_EVENT=Object.freeze({
 name:'The flame skull',kind:'flame_skull',count:1,hp:420,speed:54,damage:22,
 weight:10,boss:true,role:'boss',graveyard:true,environment:'graveyard',times:['night'],
 verse:'A green gaze burns above the stone.\nThe dead have claimed a voice their own.',
 tip:'Watch the marked circles. Move away before the flames erupt.',
});
export const skullLaugh={synthesis:'flame-skull-laugh',key:'flame-skull-laugh',
 bus:'sfx',group:'critical',priority:85,cooldown:900,polyphony:3,gain:.32,distance:620,maxDuration:1.8};

export function skullName(g,e){
 const stones=(g.scenery||[]).filter(s=>s.kind==='gravestone'&&!s.depleted);
 const candidates=stones.length?stones:wildCemeteryGraves();
 const nearest=candidates.reduce((a,b)=>!a||Math.hypot(b.x-e.x,b.y-e.y)<Math.hypot(a.x-e.x,a.y-e.y)?b:a,null);
 return inscription(nearest.id);
}
export const skullPhase=e=>e.hp>e.maxHp*2/3?1:e.hp>e.maxHp/3?2:3;
export function awakenSkull(g,e){
 e.boss=true;e.skullName=skullName(g,e);e.displayName=e.skullName;
 e.flameSkull={phase:1,mode:'idle',timer:1.1,clock:0,vx:0,vy:0,trail:[]};
 g.onSound?.(skullLaugh,e);
}
function steerSkull(g,e,s,p,dt){
 s.clock=(s.clock||0)+dt;
 const dx=p?p.x-e.x:0,dy=p?p.y-e.y:0,d=Math.hypot(dx,dy)||1;
 const ux=dx/d,uy=dy/d;
 s.orbitSign??=(e.id%2?-1:1);
 const radial=Math.max(-.75,Math.min(1,(d-88)/58));
 const tangent=p?s.orbitSign*(d>180?.24:.72):0;
 const speed=(e.speed||54)*(s.mode==='windup'?.38:1);
 let vx=(ux*radial-uy*tangent)*speed,vy=(uy*radial+ux*tangent)*speed;
 const length=Math.hypot(vx,vy);
 if(length>speed){vx*=speed/length;vy*=speed/length;}
 const blend=1-Math.exp(-3.2*dt);
 s.vx=(s.vx||0)+(vx-(s.vx||0))*blend;s.vy=(s.vy||0)+(vy-(s.vy||0))*blend;
 const ox=e.x,oy=e.y;
 if(!e.rooted&&!e.stun)g.moveActor(e,s.vx*dt,s.vy*dt,true);
 e.moving=Math.hypot(e.x-ox,e.y-oy)>.001;
 const aim=s.mode==='windup'&&p?{x:ux,y:uy}:Math.hypot(s.vx,s.vy)>3?{x:s.vx,y:s.vy}:{x:ux,y:uy};
 const n=Math.hypot(aim.x,aim.y)||1,turn=1-Math.exp(-6*dt);
 const fx=(e.faceX||0)+(aim.x/n-(e.faceX||0))*turn,fy=(e.faceY||0)+(aim.y/n-(e.faceY||0))*turn;
 const fn=Math.hypot(fx,fy)||1;e.faceX=fx/fn;e.faceY=fy/fn;
 // Existing saves may contain an old sampled trail; never reuse it.
 if(s.trail?.length)s.trail=[];
}
export function tickFlameSkull(g,e,targets,dt){
 const s=e.flameSkull??(awakenSkull(g,e),e.flameSkull);
 const players=targets.filter(p=>p.hp>0&&!p.room&&(!g.players||g.players.includes(p)));
 const p=players.reduce((a,b)=>!a||Math.hypot(b.x-e.x,b.y-e.y)<Math.hypot(a.x-e.x,a.y-e.y)?b:a,null);
 steerSkull(g,e,s,p,dt);tickFlameSkullParticles(e,dt,g.time);
 const phase=skullPhase(e);
 if(phase!==s.phase){
  s.phase=phase;s.mode='idle';s.timer=.8;g.onSound?.(skullLaugh,e);
  g.effects?.push({x:e.x,y:e.y-32,text:'FLAME SURGES',color:'#87ff68',life:1.1});
 }
 e.attack=Math.max(0,(e.attack||0)-dt);
 s.timer-=dt;
 if(s.mode==='windup'){
  e.state='windup';
  if(s.timer<=0){
   skullImpact(g,e,s,targets);
   s.mode='recover';s.timer=s.recoverDuration=1.35-phase*.22;e.state='recover';
  }
  return;
 }
 if(s.mode==='recover'){e.state='recover';if(s.timer<=0)s.mode='idle';return;}
 if(!p)return;
 const d=Math.hypot(p.x-e.x,p.y-e.y)||1;
 if(d<=145&&s.timer<=0&&clearShot(g,e,p)){
  const aimX=(p.x-e.x)/d,aimY=(p.y-e.y)/d;
  s.points=[{x:p.x,y:p.y,r:30+phase*4}];
  if(phase>=2)s.points.push({x:e.x,y:e.y,r:32+phase*3});
  if(phase===3)s.points.push({x:p.x+Math.round(-aimY*60),y:p.y+Math.round(aimX*60),r:32});
  s.mode='windup';s.timer=s.windupDuration=1.3-phase*.19;e.attack=s.timer;e.state='windup';
 }
}
export function drawSkullTells(c,e){
 const s=e.flameSkull;if(s?.mode!=='windup'||e.hp<=0)return;
 c.save();c.strokeStyle='#aaff73';c.fillStyle='#6bff3825';c.lineWidth=2;
 for(const p of s.points){c.beginPath();c.ellipse(p.x,p.y,p.r,p.r*.83,0,0,Math.PI*2);c.fill();c.stroke();}
 c.restore();
}

function skullImpact(g,e,s,targets,damageEnemy){
 for(const point of s.points||[]){
  if(damageDebug.enemy&&!e.controlledFlameSkull)traceCircle(g,'enemy',point.x,point.y,point.r,'Flame skull blast',e);
  g.effects?.push({x:point.x,y:point.y,radius:point.r,radiusAspect:.83,color:'#77f54b',life:.45});
  for(const p of targets)if(p!==e&&p.hp>0&&!p.room&&Math.hypot(p.x-point.x,p.y-point.y)<point.r&&clearShot(g,point,p)&&!g.shieldBlocks?.(p,e)){
   const damage=e.damage+(s.phase-1)*3;
   if(e.controlledFlameSkull&&typeof damageEnemy==='function'&&g.enemies?.includes(p)){const owner=g.players?.find(q=>q.id===e.controlledBy);p.killedBy=owner?.id;damageEnemy(p,damage,'fire',{g,p:owner,secondary:true});}
   else g.hurt(p,damage,e,{shieldChecked:true});
  }
 }
}
export function beginControlledFlameSkull(g,e,target){
 if(e?.kind!=='flame_skull'||e.controlledBy==null||e.hp<=0||e.cooldown>0||e.controlledFlameSkull||!target||target.hp<=0)return false;
 const d=Math.hypot(target.x-e.x,target.y-e.y)||1;if(d>145||!clearShot(g,e,target))return false;
 const phase=skullPhase(e),aimX=(target.x-e.x)/d,aimY=(target.y-e.y)/d,s=e.flameSkull??={phase,mode:'idle',timer:0,clock:0};
 s.phase=phase;s.points=[{x:target.x,y:target.y,r:30+phase*4}];if(phase>=2)s.points.push({x:e.x,y:e.y,r:32+phase*3});if(phase===3)s.points.push({x:target.x+Math.round(-aimY*60),y:target.y+Math.round(aimX*60),r:32});
 s.mode='windup';s.timer=s.windupDuration=1.3-phase*.19;e.controlledFlameSkull=true;e.attack=s.timer;e.faceX=aimX;e.faceY=aimY;e.state='windup';g.onSound?.('castRise',e);return true;
}
export function tickControlledFlameSkull(g,e,dt,targets=[],damageEnemy){
 if(e?.kind!=='flame_skull'||e.controlledBy==null)return false;
 tickFlameSkullParticles(e,dt,g.time);e.cooldown=Math.max(0,(e.cooldown||0)-dt);
 if(e.hp<=0){delete e.controlledFlameSkull;return false;}if(!e.controlledFlameSkull)return false;
 const s=e.flameSkull;e.attack=Math.max(0,(e.attack||0)-dt);s.timer=Math.max(0,s.timer-dt);
 if(s.mode==='windup'&&s.timer===0){skullImpact(g,e,s,targets.filter(p=>p.faction!=='ally'&&p.faction!=='neutral'),damageEnemy);s.mode='recover';s.timer=s.recoverDuration=1.35-s.phase*.22;e.state='recover';g.onSound?.('endCastRise',e);}
 else if(s.mode==='recover'&&s.timer===0){s.mode='idle';e.state='idle';delete e.controlledFlameSkull;e.cooldown=.4;}
 return true;
}
