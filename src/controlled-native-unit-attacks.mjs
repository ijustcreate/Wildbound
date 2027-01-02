import {startBouncerHop,bouncerContactRadius} from './bouncer-locomotion.mjs';
import {ELDRITCH_ATTACKS} from './eldritch-attack-logic.mjs';
import {shoreGoblinMotion} from './shore-goblin-motion.mjs';
import {shoreStrikeCanReach} from './enemy-flight-combat.mjs';
import {damageEnemy} from './enemy-damage.mjs';
import {clearShot} from './navigation.mjs';
import {chargeContactRadius} from './counterattack.mjs';
import {scoutRushContactRadius} from './olthoi-scout-flight.mjs';
import {SPECIES_ATTACKS,speciesPhase} from './enemy-species-combat.mjs';
// The native encounter keeps its hostile AI. This controller exposes the same
// authored phases to an explicitly controlled actor without ticking enemy AI.
export const isControlledNativeStrike=a=>['carrion_pack','cave_monster','bullywug','shore_goblin','drowned_reef','flying_raptor','ogre','gorilla_modern','triceratops'].includes(a?.kind)||['olthoi_classic_queen','olthoi_classic_scout','jumping_spider'].includes(a?.kind)||a?.kind==='rainwright'||a?.rainwright===true;
const queen=a=>a.kind==='olthoi_classic_queen';
const sameRoom=(a,b)=>(a.room??null)===(b.room??null);
function targets(g,a,owner){return (g.enemies||[]).filter(e=>e!==a&&e.id!==owner?.id&&e.hp>0&&!e.defeated&&!e.practiceTarget&&e.faction!=='ally'&&e.faction!=='neutral'&&sameRoom(a,e));}
function aim(owner,a){const x=Number.isFinite(owner?.faceX)?owner.faceX:a.faceX||0,y=Number.isFinite(owner?.faceY)?owner.faceY:a.faceY||1,n=Math.hypot(x,y)||1;return [x/n,y/n];}
function hit(g,a,owner,e,mult=1){const amount=Math.max(1,(a.damage||(queen(a)?38:20))*mult);e.killedBy=owner?.id??a.allyOwner;damageEnemy(e,amount,'physical',{g,p:owner});e.aggro=true;g.effects?.push({x:e.x,y:e.y-24,text:String(Math.round(amount)),color:queen(a)?'#ffe8ad':'#9ce8e3',life:.5});}
export function startControlledNativeStrike(g,owner,a,charge=0){
 if(!isControlledNativeStrike(a))return false;
 if(a.hp<=0||a.frozen>0||a.stun>0||a.cooldown>0||a.controlledAttack)return true;
 const [dx,dy]=aim(owner,a);Object.assign(a,{faceX:dx,faceY:dy,moving:false,walking:false});delete a.playerFrame;delete a.poseTime;delete a.animationAction;
 if(a.kind==='triceratops'){a.controlledAttack={nativeUnit:'triceratops',phase:'windup',timer:.72,windup:.72,dx,dy};a.animationAction='warn';a.state='windup';g.onSound?.('attack',a);return true;}
 if(a.kind==='gorilla_modern'){
  const charged=charge>=.52,windup=charged?.76:.36;a.controlledAttack={nativeUnit:'gorilla_modern',phase:'windup',timer:windup,windup,charged,dx,dy};a.state='windup';g.onSound?.('attack',a);return true;
 }
 if(a.kind==='ogre'){
  const charged=charge>=.52,windup=charged?.14:.46;
  delete a.ogreHeldCharge;a.controlledAttack={nativeUnit:'ogre',phase:'windup',timer:windup,windup,charged,dx,dy};a.animationAction=charged?'club_hold':'windup';a.poseTime=charged?1:0;a.state='windup';g.onSound?.('attack',a);return true;
 }
 if(a.kind==='drowned_reef'){
  a.controlledAttack={nativeUnit:'drowned_reef',phase:'windup',timer:.48,dx,dy,hit:false};a.animationAction='unarmed';a.poseTime=0;a.state='windup';g.onSound?.('attack',a);return true;
 }
 if(['carrion_pack','cave_monster','flying_raptor'].includes(a.kind)){
  const cave=a.kind!=='carrion_pack',windup=cave?ELDRITCH_ATTACKS[a.kind].windup:.6;
  a.controlledAttack={nativeUnit:a.kind,phase:'windup',timer:windup,windup,dx,dy,hits:[]};
  a.animationAction=a.kind==='flying_raptor'?'dive':cave?'windup':'bite';a.poseTime=0;a.state='windup';g.onSound?.('attack',a);return true;
 }
 if(a.kind==='bullywug'||a.kind==='shore_goblin'){
  const nativeAction=a.shoreRole==='spear'?'spear':'attack',clip=shoreGoblinMotion.clips[nativeAction],duration=(clip.length-1)/clip.fps;
  a.controlledAttack={nativeUnit:a.kind,nativeAction,duration,timer:duration,phase:'strike',dx,dy,hit:false};
  a.animationAction=nativeAction;a.poseTime=0;a.attack=duration;a.state='attack';g.onSound?.('attack',a);return true;
 }
 if(a.kind==='olthoi_classic_scout'||a.kind==='jumping_spider'){const cfg=SPECIES_ATTACKS[a.kind];a.controlledAttack={nativeUnit:a.kind==='jumping_spider'?'bouncer':'olthoiScout',phase:'windup',timer:cfg.windup,dx,dy,hits:[]};speciesPhase(a,'windup',cfg.windup);g.onSound?.('attack',a);return true;}
 if(queen(a)){
  const cfg=SPECIES_ATTACKS.olthoi_classic_queen;a.controlledAttack={nativeUnit:'queen',phase:'windup',timer:cfg.windup,windup:cfg.windup,dx,dy,hit:false};speciesPhase(a,'windup',cfg.windup);
  g.onSound?.('attack',a);return true;
 }
 const candidates=targets(g,a,owner).map(e=>({e,d:Math.hypot(e.x-a.x,e.y-a.y),dot:(e.x-a.x)*dx+(e.y-a.y)*dy})).filter(q=>q.dot>0&&q.d<=220&&q.dot/Math.max(1,q.d)>=.35&&clearShot(g,a,q.e)).sort((u,v)=>u.d-v.d);
 const mark=candidates[0]?.e||{x:a.x+dx*110,y:a.y+dy*110};Object.assign(a,{rainwright:true,markX:mark.x,markY:mark.y,radius:a.hp<a.maxHp/2?35:26,windup:1,clamped:false,rainwrightRelease:0,state:'attack',controlledAttack:{nativeUnit:'rainwright',phase:'windup',timer:1,windup:1,dx,dy}});g.onSound?.('magic',a);return true;
}
export function tickControlledNativeStrike(g,a,dt){
 const s=a.controlledAttack;if(!s?.nativeUnit)return false;
 const owner=g.players?.find(p=>p.id===(a.allyOwner??a.controlledBy));
 const clear=()=>{delete a.controlledAttack;delete a.speciesCombat;delete a.animationAction;delete a.playerFrame;delete a.poseTime;a.windup=0;a.rainwrightRelease=0;a.attack=0;a.state='idle';};
 if(a.hp<=0||a.frozen>0||a.stun>0){clear();return true;}
 a.faceX=s.dx;a.faceY=s.dy;a.moving=false;a.walking=false;
 s.timer=Math.max(0,s.timer-dt);
 if(s.nativeUnit==='triceratops'){
  if(s.phase==='windup'){a.state='windup';a.animationAction='warn';if(s.timer<=0){s.phase='pounce';s.timer=.62;}return true;}
  if(s.phase==='pounce'){a.state='charge';a.animationAction='charge';const step=(a.speed||44)*2.7*dt,n=Math.max(1,Math.ceil(step/4));let traveled=0;
   for(let i=0;i<n;i++){const moved=g.moveActor(a,s.dx*step/n,s.dy*step/n);traveled+=moved||0;if(moved<step/n*.3){s.timer=0;break;}
    const list=targets(g,a,owner).filter(e=>{const x=e.x-a.x,y=e.y-a.y,r=Math.hypot(x,y);return r<40&&(x*s.dx+y*s.dy)/Math.max(1,r)>.2&&clearShot(g,a,e);}).sort((u,v)=>Math.hypot(u.x-a.x,u.y-a.y)-Math.hypot(v.x-a.x,v.y-a.y));
    if(list.length){hit(g,a,owner,list[0]);s.phase='impact';s.timer=.25;a.moving=false;a.state='attack';a.animationAction='impact';return true;}}
   a.moving=traveled>.01;if(s.timer<=0){s.phase='recover';s.timer=.9;a.moving=false;}return true;}
  if(s.phase==='impact'){a.state='attack';a.animationAction='impact';if(s.timer<=0){s.phase='recover';s.timer=.9;}return true;}
  a.state='recover';a.animationAction='recover';a.moving=false;if(s.timer<=0){a.cooldown=.1;clear();}return true;
 }
 if(s.nativeUnit==='gorilla_modern'){
  if(s.phase==='windup'){a.state='windup';if(s.timer<=0){s.phase='active';s.duration=s.charged?.48:.32;s.timer=s.duration;}return true;}
  if(s.phase==='active'){a.state='attack';if(!s.hit&&1-s.timer/s.duration>=.55){s.hit=true;for(const e of targets(g,a,owner)){const x=e.x-a.x,y=e.y-a.y,r=Math.hypot(x,y);if(r<=(s.charged?105:74)&&(s.charged||(x*s.dx+y*s.dy)/Math.max(1,r)>.25)&&clearShot(g,a,e))hit(g,a,owner,e,s.charged?1.15:1);}}if(s.timer<=0){s.phase='recover';s.recovery=s.charged?1.1:.7;s.timer=s.recovery;}return true;}
  a.state='recover';if(s.timer<=0){a.cooldown=.15;clear();}return true;
 }
 if(s.nativeUnit==='ogre'){
  if(s.phase==='windup'){
   a.state='windup';a.animationAction=s.charged?'club_hold':'windup';a.poseTime=s.charged?1:1-s.timer/s.windup;
   if(s.timer<=0){s.phase='active';s.duration=s.charged?.46:.32;s.timer=s.duration;}return true;
  }
  if(s.phase==='active'){
   a.state='attack';a.animationAction=s.charged?'club_slam':'club_swipe';a.poseTime=1-s.timer/s.duration;
   if(!s.hit&&a.poseTime>=.55){s.hit=true;for(const e of targets(g,a,owner)){const x=e.x-a.x,y=e.y-a.y,r=Math.hypot(x,y);if(r<=(s.charged?96:82)&&(x*s.dx+y*s.dy)/Math.max(1,r)>(s.charged?.55:.2)&&clearShot(g,a,e))hit(g,a,owner,e,s.charged?1.15:1);}}
   if(s.timer<=0){s.phase='recover';s.recovery=s.charged?1.4:.8;s.timer=s.recovery;}return true;
  }
  a.state='recover';a.animationAction='recover';a.poseTime=1-s.timer/s.recovery;
  if(s.timer<=0){a.cooldown=.1;clear();}return true;
 }
 if(s.nativeUnit==='drowned_reef'){
  a.animationAction='unarmed';
  if(s.phase==='windup'){
   a.state='windup';a.poseTime=(1-s.timer/.48)*.6;
   if(s.timer<=0){s.phase='recover';s.timer=.28;for(const e of targets(g,a,owner)){const x=e.x-a.x,y=e.y-a.y,r=Math.hypot(x,y);if(r<=49&&(x*s.dx+y*s.dy)/Math.max(1,r)>.25&&shoreStrikeCanReach(a,e)&&clearShot(g,a,e))hit(g,a,owner,e);}}
   return true;
  }
  a.state='attack';a.poseTime=.6+(1-s.timer/.28)*.4;
  if(s.timer<=0){a.cooldown=1.5;clear();}return true;
 }
 if(['carrion_pack','cave_monster','flying_raptor'].includes(s.nativeUnit)){
  const raptor=s.nativeUnit==='flying_raptor',cave=s.nativeUnit!=='carrion_pack',cfg=ELDRITCH_ATTACKS[s.nativeUnit]||ELDRITCH_ATTACKS.cave_monster;
  if(s.phase==='windup'){
   a.state='windup';a.animationAction=raptor?'dive':cave?'windup':'bite';a.poseTime=cave?1-s.timer/s.windup:(1-s.timer/s.windup)*.5;
   if(s.timer<=0){
    if(cave){s.phase='pounce';s.timer=cfg.duration;}
    else{for(const e of targets(g,a,owner)){const x=e.x-a.x,y=e.y-a.y,r=Math.hypot(x,y);if(r<=42&&(x*s.dx+y*s.dy)/Math.max(1,r)>.25&&clearShot(g,a,e))hit(g,a,owner,e);}s.phase='recover';s.timer=1;}
   }return true;
  }
  if(s.phase==='pounce'){
   const step=cfg.speed*dt,n=Math.max(1,Math.ceil(step/4));a.animationAction=raptor?'dive':'pounce';a.state='attack';a.poseTime=1-s.timer/cfg.duration;
   for(let i=0;i<n;i++){const moved=g.moveActor(a,s.dx*step/n,s.dy*step/n,!!cfg.fly);if(moved<step/n*.3){s.timer=0;break;}for(const e of targets(g,a,owner)){if(!s.hits.includes(e.id)&&Math.hypot(e.x-a.x,e.y-a.y)<=cfg.width&&clearShot(g,a,e)){s.hits.push(e.id);hit(g,a,owner,e);}}}
   a.moving=true;if(s.timer<=0){s.phase='recover';s.timer=cfg.recovery;}return true;
  }
  const duration=cave?cfg.recovery:1;a.animationAction=cave?'recover':'bite';a.poseTime=cave?1-s.timer/duration:.5+(1-s.timer/duration)*.5;a.state='recover';
  if(s.timer<=0){a.cooldown=.1;clear();}return true;
 }
 if(s.nativeUnit==='bullywug'||s.nativeUnit==='shore_goblin'){
  const progress=1-s.timer/s.duration,spear=s.nativeAction==='spear';
  a.state='attack';a.animationAction=s.nativeAction;a.poseTime=Math.min(1,progress);a.attack=s.timer;
  if(!s.hit&&progress>=.6){
   s.hit=true;
   for(const e of targets(g,a,owner)){
    const x=e.x-a.x,y=e.y-a.y,r=Math.hypot(x,y),dot=(x*s.dx+y*s.dy)/Math.max(1,r),lateral=Math.abs(x*s.dy-y*s.dx);
    if(r<=(spear?86:52)&&dot>(spear?.78:.35)&&(!spear||lateral<19)&&shoreStrikeCanReach(a,e)&&clearShot(g,a,e))hit(g,a,owner,e);
   }
   g.onSound?.('swing',a);
  }
  if(s.timer<=0){a.cooldown=.85;clear();}return true;
 }
 if(s.nativeUnit==='olthoiScout'||s.nativeUnit==='bouncer'){
  const bouncer=s.nativeUnit==='bouncer',cfg=SPECIES_ATTACKS[a.kind];if(a.speciesCombat){a.speciesCombat.remaining=s.timer;a.timer=s.timer;}
  if(s.phase==='windup'){if(s.timer<=0){s.phase='active';s.timer=cfg.active;speciesPhase(a,'active',cfg.active);a.attack=cfg.active;if(bouncer)startBouncerHop(a,true);}return true;}
  if(s.phase==='active'){const travel=cfg.speed*dt,steps=Math.max(1,Math.ceil(travel/4));for(let i=0;i<steps&&!s.contact;i++){const moved=g.moveActor(a,s.dx*travel/steps,s.dy*travel/steps,false);for(const e of targets(g,a,owner)){if(!s.hits.includes(e.id)&&Math.hypot(e.x-a.x,e.y-a.y)<chargeContactRadius(a,e,(bouncer?bouncerContactRadius(a,e,cfg.width):scoutRushContactRadius(a,e,cfg.width)))&&Math.abs((a.jumpHeight||0)-(e.jumpHeight||0))<30&&clearShot(g,a,e)){s.hits.push(e.id);hit(g,a,owner,e);s.contact=true;}}if(moved<travel/steps*.3){s.timer=0;break;}}a.moving=true;a.attack=s.timer;if(s.timer<=0){s.phase='recover';s.timer=cfg.recover;speciesPhase(a,'recover',cfg.recover);a.attack=0;}return true;}
  if(s.phase==='recover'&&s.timer<=0){a.cooldown=.1;clear();}return true;
 }
 if(s.nativeUnit==='queen'){
  const cfg=SPECIES_ATTACKS.olthoi_classic_queen;
  if(a.speciesCombat){a.speciesCombat.remaining=s.timer;a.timer=s.timer;}
  if(s.phase==='windup'&&s.timer<=0){s.phase='active';s.timer=cfg.active;speciesPhase(a,'active',cfg.active);a.attack=cfg.active;return true;}
  if(s.phase==='active'){
   if(!s.hit&&1-s.timer/cfg.active>=.3){s.hit=true;for(const e of targets(g,a,owner)){const x=e.x-a.x,y=e.y-a.y,r=Math.hypot(x,y);if(r<=cfg.range&&(x*s.dx+y*s.dy)/Math.max(1,r)>=cfg.arc&&clearShot(g,a,e))hit(g,a,owner,e);}}
   a.attack=s.timer;if(s.timer<=0){s.phase='recover';s.timer=cfg.recover;speciesPhase(a,'recover',cfg.recover);a.attack=0;}
   return true;
  }
  if(s.phase==='recover'&&s.timer<=0){a.cooldown=.1;clear();}return true;
 }
 if(s.phase==='windup'){
  a.windup=s.timer;
  if(s.timer<=0){a.rainwrightRelease=.4;s.phase='recover';s.timer=.4;for(const e of targets(g,a,owner))if(Math.hypot(e.x-a.markX,e.y-a.markY)<a.radius&&clearShot(g,a,e))hit(g,a,owner,e);}
  return true;
 }
 a.rainwrightRelease=s.timer;
 if(s.timer<=0){a.cooldown=1.45;clear();}return true;
}
