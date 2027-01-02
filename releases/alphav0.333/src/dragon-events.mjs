import {applyTimedStatus} from './timed-status.mjs';
import {hostileDamageScene} from './twilight-enemy-damage.mjs';
import {damageDebug,traceCone} from './damage-range-debug.mjs';
import {clearShot} from './navigation.mjs';
import {firePatch} from './hazards.mjs';
export const DRAGON_EVENTS=[
 {name:'Winter on blue wings',kind:'dragon',dragonVariant:'blue',environment:'ice',count:1,hp:310,speed:44,damage:22,weight:2,verse:'A sapphire wing blots out the light.\nThe dragon breathes a frozen night.',tip:'Dodge the blue dragon’s warned cone. Its icy breath freezes explorers.'},
 {name:'The bones that burned violet',kind:'dragon',dragonVariant:'bone',environment:'graveyard',count:1,hp:340,speed:42,damage:25,weight:2,verse:'Old bones rise on wings of night.\nViolet fire gives them light.',tip:'Stay clear of the bone dragon’s purple fire and strike between breaths.'},
];
export function dragonBreath(g,e,targets,cfg){
 const variant=e.dragonVariant||'red',reach=cfg.stats.flameRange||190,color=variant==='blue'?'#8edeea':variant==='bone'?'#ac69e3':'#ed7b39';
 g.effects.push({x:e.x,y:e.y,life:.65,duration:.65,color,dragonBreath:{x:e.faceX,y:e.faceY,reach,variant}});
 g.onSound?.('dragonBreath',e);
 if(damageDebug.enemy)traceCone(g,'enemy',e.x,e.y,reach,e.faceX,e.faceY,.72,'Dragon breath • center test',e);
 for(const q of targets){const dx=q.x-e.x,dy=q.y-e.y,d=Math.hypot(dx,dy)||1;if(d>=reach||(dx*e.faceX+dy*e.faceY)/d<.72||!clearShot(g,e,q,3))continue;
  const hp=q.hp;g.hurt(q,e.damage,e);if(q.hp>=hp)continue;
  if(variant==='blue')applyTimedStatus(q,'frozen',1.25);else{applyTimedStatus(q,'burning',2);q.burnDamage=cfg.stats.burnDamage;q.burnTick=.5;q.burnEnemyDamageScene=hostileDamageScene(g,e);}
 }
 if(variant!=='blue')for(let step=28;step<=reach;step+=28){const x=e.x+e.faceX*step,y=e.y+e.faceY*step;if(g.blocked?.(x,y,3))break;const patch=firePatch(g,x,y,3,cfg.stats.burnDamage,true,e);if(variant==='bone')patch.color='#ac69e3';}
}
export function drawDragonBreath(c,fx){
 const b=fx.dragonBreath,age=1-fx.life/fx.duration;
 if(b.shape==='beam'){
  // The visible beam is the same sampled, obstruction-clipped lane used by
  // gameplay. A descending dragon's beam meets the actual ground anchor.
  if(b.reach<=0)return;const dx=b.x,dy=b.y,nx=-dy,ny=dx,lift=(b.lift||0)+19,fade=Math.min(1,fx.life/.08),color=b.variant==='blue'?'#d9fcff':b.variant==='bone'?'#e1c3ff':'#ffe5a1';
  c.save();const inherited=c.globalAlpha;for(let i=0;i<38;i++){const t=(i/38+age*.34)%1,along=8+t*(b.reach-8),wide=(b.width||15)*(.26+.54*t),offset=Math.sin(i*12.73)*wide,px=fx.x+dx*along+nx*offset,py=fx.y+dy*along+ny*offset-lift*(1-t),size=Math.max(1,Math.round(2+t*3));c.globalAlpha=inherited*fade*(1-t*.65)*.72;c.fillStyle=i%4===0?color:fx.color;c.fillRect(Math.round(px),Math.round(py),size+1,size);}
  c.globalAlpha=inherited*fade*.72;c.strokeStyle=color;c.lineWidth=1.4;c.beginPath();c.moveTo(fx.x+dx*8,fx.y+dy*8-lift);c.lineTo(fx.x+dx*b.reach,fx.y+dy*b.reach);c.stroke();c.restore();return;
 }
 c.save();c.translate(fx.x,fx.y-16);c.rotate(Math.atan2(b.y,b.x));
 for(let i=0;i<30;i++){const t=(i/30+age*.8)%1,x=16+t*(b.reach-16),spread=7+t*31,y=Math.sin(i*17.13)*spread,size=Math.max(2,Math.round(2+t*5));c.globalAlpha=(1-t)*Math.min(1,fx.life*5);c.fillStyle=i%3===0?(b.variant==='blue'?'#e4ffff':b.variant==='bone'?'#e2c3ff':'#ffe2a0'):fx.color;c.fillRect(Math.round(x),Math.round(y),size+2,size);}c.restore();
}
