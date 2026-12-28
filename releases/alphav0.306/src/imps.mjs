import {hostileDamageScene} from './twilight-enemy-damage.mjs';
import {heatGround} from './terrain-fire.mjs';
import {damageDebug,traceCircle} from './damage-range-debug.mjs';
import {drawImpLob,drawImpScorch,drawImpWarning,IMP_LANDING_SECONDS} from './imp-fire-art.mjs';
import {requestEnemyGroupTurn} from './enemy-group-combat.mjs';
import {clearShot,navigateEnemy} from './navigation.mjs';
import {waterAt} from './environment.mjs';
import {ignite} from './hazards.mjs';
import {isCharmed} from './succubus-charm.mjs';
import {spawnParticleEffect} from './particles.mjs';
export const IMP_BOMB_LIMIT=24,IMP_FIRE_LIMIT=16,IMP_FIRE_SECONDS=3.2,IMP_FIRE_RADIUS=30;
export const IMP_EVENT=Object.freeze({name:'Three sparks of trouble',kind:'imp',count:3,hp:60,speed:70,damage:14,weight:6,verse:'Three little devils skim the air.\nTheir falling embers scorch the square.',tip:'The imps lob fire toward marked circles. Move before impact; burning circles fade after 3 seconds. Interrupt a glowing hand to stop a throw.'});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function initializeImp(e){e.equipment={head:'imp_horns',shoulders:'imp_wings',...e.equipment};e.impFlightHeight??=20;e.cooldown=Math.max(e.cooldown||0,.6+(e.id%3)*.55);}
function cancel(e){e.impWindup=0;e.impAim=null;}
export function tickImp(g,e,targets,dt,stats={},behaviors={}){
 if(e.hp<=0||e.faction==='ally'){cancel(e);return;}if(e.frozen>0){e.moving=false;return;}
 if(e.state==='snared'){cancel(e);e.timer-=dt;if(e.timer<=0)e.hp=0;return;}
 if(e.flash>0){cancel(e);e.cooldown=Math.max(e.cooldown,.8);return;}
 const p=targets.filter(p=>!isCharmed(p)&&distance(e,p)<=(stats.detection||500)).reduce((a,b)=>!a||distance(e,b)<distance(e,a)?b:a,null);
 if(!p){cancel(e);e.moving=false;return;}
 if(e.impWindup>0){
  e.impWindup=Math.max(0,e.impWindup-dt);e.moving=false;if(e.impWindup>0)return;
  const aim=e.impAim;cancel(e);e.cooldown=stats.rangedCooldown||3;e.attack=.4;
  if(aim&&behaviors.ranged!==false&&clearShot(g,e,aim)){
   const bombs=(g.impBombs||=[]);if(bombs.length<IMP_BOMB_LIMIT){const d=distance(e,aim),duration=Math.max(.65,Math.min(1.25,d/220));bombs.push({id:g.nextId++,owner:e.id,enemyDamageScene:hostileDamageScene(g,e),x:e.x,y:e.y,originX:e.x,originY:e.y,targetX:aim.x,targetY:aim.y,age:0,duration,z:32,damage:e.damage,flightClock:true});}
  }return;
 }
 const d=distance(e,p)||1,visible=clearShot(g,e,p);e.faceX=(p.x-e.x)/d;e.faceY=(p.y-e.y)/d;
 if(e.cooldown<=0&&behaviors.ranged!==false&&d<=(stats.rangedRange||330)&&visible&&requestEnemyGroupTurn(g,e,p,{flightSpeed:180})){
  e.impWindup=e.impWindupDuration=Math.max(.6,stats.windup||.9);e.impAim={x:p.x,y:p.y};e.moving=false;return;
 }
 if(behaviors.hunt===false)return;
 const speed=e.speed*(e.rooted>0?.45:1);
 // Keep following the route even inside attack range when masonry blocks a throw.
 // A direct shove before every route step would undo detours around corners.
 if(!visible||d>230)navigateEnemy(g,e,p,Math.min(dt,visible?(d-230)/speed:dt)*(e.rooted>0?.45:1));
 else if(d<110)g.moveActor(e,-e.faceX*speed*dt,-e.faceY*speed*dt);
 else e.moving=false;
}
function hitCircle(g,patch,amount,initial=false){
 if(!(amount>0))return;
 if(damageDebug.enemy)traceCircle(g,'enemy',patch.x,patch.y,patch.radius,'Imp blast • height filtered',patch);
 for(const p of g.players)if(p.hp>0&&!p.room&&!isCharmed(p)&&(p.jumpHeight||0)<(initial?28:10)&&distance(p,patch)<=patch.radius&&clearShot(g,patch,p,1)){
  const hp=p.hp;g.hurt(p,amount,initial?patch:undefined,{damageOrigin:patch.enemyDamageScene});if(p.hp<hp)ignite(p,.8,2,patch.enemyDamageScene);
 }
}
export function explodeImpBomb(g,b){
 if(b.exploded)return false;b.exploded=true;
 const wet=['water','shallow','floodbridge'].includes(waterAt(g,b.x,b.y));
 if(wet){spawnParticleEffect(g,'arrow-splash',b.x,b.y,b.id||0);return false;}
 heatGround(g,b.x,b.y,{radius:26,room:b.room||null,vegetationOnly:true});
 const effects=g.effects||=[];
 if(effects.filter(fx=>fx.impLanding).length<IMP_BOMB_LIMIT)effects.push({impLanding:true,x:b.x,y:b.y,seed:b.id||0,life:IMP_LANDING_SECONDS,duration:IMP_LANDING_SECONDS});
 const fires=(g.impFireCircles||=[]);if(fires.length>=IMP_FIRE_LIMIT)return false;
 const patch={id:g.nextId++,owner:b.owner,enemyDamageScene:hostileDamageScene(g,b),x:b.x,y:b.y,radius:IMP_FIRE_RADIUS,life:IMP_FIRE_SECONDS,age:0,tick:.45,damage:b.damage>0?4:0};fires.push(patch);
 hitCircle(g,patch,Math.max(0,b.damage||0),true);return true;
}
export function tickImpHazards(g,dt){
 if(!g.impBombs?.length&&!g.impFireCircles?.length)return;
 const bombs=(g.impBombs||[]).slice(-IMP_BOMB_LIMIT);
 for(const b of bombs){
  if(![b.x,b.y,b.originX,b.originY,b.targetX,b.targetY,b.age,b.duration].every(Number.isFinite)||b.duration<=0){b.exploded=true;continue;}
  if(b.exploded)continue;const owner=g.enemies.find(e=>e.id===b.owner);if(owner?.faction==='ally'){b.exploded=true;continue;}
  const old=b.age,next=Math.min(b.duration,b.age+dt),d=Math.hypot(b.targetX-b.originX,b.targetY-b.originY),steps=Math.max(1,Math.ceil(d*(next-old)/b.duration/4));
  for(let n=1;n<=steps&&!b.exploded;n++){
   const age=old+(next-old)*n/steps,u=Math.min(1,age/b.duration),x=b.originX+(b.targetX-b.originX)*u,y=b.originY+(b.targetY-b.originY)*u;
   if(g.projectileBlocked(x,y,2,true)){explodeImpBomb(g,b);break;}
   b.x=x;b.y=y;b.age=age;b.z=32*(1-u)+72*Math.sin(Math.PI*u);
   if(u>=1){b.z=0;explodeImpBomb(g,b);}
  }
 }
 g.impBombs=bombs.filter(b=>!b.exploded);
 const fires=(g.impFireCircles||[]).slice(-IMP_FIRE_LIMIT);
 for(const f of fires){f.life-=dt;f.age=(f.age||0)+dt;f.tick-=dt;if(g.enemies.find(e=>e.id===f.owner)?.faction==='ally'){f.life=0;continue;}if(f.life>0&&f.tick<=0){f.tick=.45;hitCircle(g,f,f.damage);}}
 g.impFireCircles=fires.filter(f=>f.life>0);
}
export function discardStalledWildLandsLobs(g){
 // Old Wild Lands checkpoints could pile up warnings without ever starting their flight.
 for(const layer of [g,...Object.values(g.trainTest?.expeditionRoomActors||{})]){
  if(layer.impBombs?.length)layer.impBombs=layer.impBombs.filter(b=>b.flightClock||b.age>0);
 }
}
export function drawImpGround(c,g){
 const windups=g.enemies.filter(e=>e.kind==='imp'&&e.hp>0&&e.impWindup>0&&e.impAim).slice(-IMP_BOMB_LIMIT);
 if(!g.impBombs?.length&&!g.impFireCircles?.length&&!windups.length)return;
 c.save();
 for(const fire of (g.impFireCircles||[]).slice(-IMP_FIRE_LIMIT))drawImpScorch(c,fire);
 for(const e of windups)drawImpWarning(c,e.impAim.x,e.impAim.y,IMP_FIRE_RADIUS,.35*(1-e.impWindup/(e.impWindupDuration||.9)));
 for(const bomb of (g.impBombs||[]).slice(-IMP_BOMB_LIMIT))drawImpWarning(c,bomb.targetX,bomb.targetY,IMP_FIRE_RADIUS,.35+.65*bomb.age/bomb.duration);
 c.restore();
}
export function drawImpBombs(c,g){
 for(const bomb of (g.impBombs||[]).slice(-IMP_BOMB_LIMIT))drawImpLob(c,bomb);
}
