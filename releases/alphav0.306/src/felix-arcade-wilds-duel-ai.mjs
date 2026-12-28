// CPU footsies. Decisions made only on sampled, public combat state, spaced
// by seeded human reaction time; no access to live player controls or new inputs.
import {DUEL_BODIES} from './felix-arcade-wilds-duel-combat.mjs';
export const DUEL_AI_LEVELS=Object.freeze({
 easy:Object.freeze({delay:.32,jitter:.22,guard:.14,punish:.34,attack:.49,retreat:.35,special:.24}),
 normal:Object.freeze({delay:.23,jitter:.15,guard:.53,punish:.53,attack:.59,retreat:.62,special:.34}),
 hard:Object.freeze({delay:.16,jitter:.11,guard:.71,punish:.76,attack:.73,retreat:.73,special:.45}),
});
export const duelAILevel=v=>DUEL_AI_LEVELS[v]?v:'normal';
export function duelAIInterval(level,random){const p=DUEL_AI_LEVELS[duelAILevel(level)];return p.delay+random()*p.jitter;}
const stance={BALANCED:[40,58],KICKS:[47,65],GRAPPLE:[29,46],RANGED:[87,116],COMBO:[31,48],TANK:[37,55]};
const attackPools={BALANCED:['light','medium','lightKick','mediumKick','heavy'],KICKS:['lightKick','mediumKick','heavyKick','lightKick','mediumKick'],GRAPPLE:['heavy','medium','light','mediumKick'],RANGED:['light','mediumKick','heavy','lightKick'],COMBO:['light','medium','lightKick','medium'],TANK:['medium','heavy','mediumKick','heavyKick']};
const projectileFighter=f=>!['werewolf','skeleton'].includes(f.cfg.id);
const intent=(plan,x=0,y=0,attack=null,extra={})=>({x,y,a:false,b:false,attack,plan,...extra});
const fresh=(f,k)=>f.lastAttack===k?null:k;
const choose=(f,random,dist)=>{
 const pool=dist>49?['mediumKick','heavyKick']:attackPools[f.cfg.tag]||attackPools.BALANCED;
 return fresh(f,pool[Math.floor(random()*pool.length)]);
};
export function decideDuelCPU(f,other,shots,random,level='normal',previous={}){
 level=duelAILevel(level);
 const p=DUEL_AI_LEVELS[level],dist=Math.abs(other.x-f.x),toward=Math.sign(other.x-f.x)||f.face,
  [near,far]=stance[f.cfg.tag]||stance.BALANCED,away=-toward,
  room=away<0?f.x-18:366-f.x,edge=room<22,range=(DUEL_BODIES[other.cfg.id]||DUEL_BODIES.hero)[0],
  r=random(),roll=random(),enemyAttack=other.attack,
  // Only already-committed attack animation is observable. Once actives end,
  // a miss leaves a real recovery window rather than an instant counter.
  isRecovering=enemyAttack&&enemyAttack.t>=enemyAttack.def.start+enemyAttack.def.active+.025&&!enemyAttack.hitResult,
  activeThreat=enemyAttack&&enemyAttack.t>=.055&&enemyAttack.t<enemyAttack.def.start+enemyAttack.def.active+.045&&dist<Math.max(other.cfg.reach+20,(enemyAttack.def.box?.[1]||35)+14),
  incoming=shots.some(s=>s.owner!==f.id&&Math.sign(f.x-s.x)===Math.sign(s.vx)&&Math.abs(s.x-f.x)<72&&Math.abs(s.y-f.y+28)<48),
  canSpecial=f.energy>=30&&f.lastAttack!=='special';
 // A sampled step has a finite distance and speed budget. It stops at
 // the old destination rather than chasing the rival's new coordinates
 // for the whole reaction period. Guards remain a separate committed plan.
 const advance=(plan='approach',gap=near+5)=>{
  const distance=Math.min(level==='easy'?17+roll*7:level==='hard'?25+roll*7:20+roll*7,Math.max(0,dist-gap));
  if(distance<3)return intent('measure');
  return intent(plan,toward*.78,0,null,{targetX:f.x+toward*distance});
 };
 const backstep=(plan,y=0)=>{
  const distance=Math.min(room-3,14+roll*10);
  if(distance<3)return intent('measure');
  return intent(plan,away*.78,y,null,{targetX:f.x+away*distance,walkBack:true});
 };
 if(f.knockdown||f.stun>0||f.landRecovery>0)return intent('recover');
 if(f.attack){
  if(f.attack.hitResult==='hit'&&f.attack.def.cancel?.length&&r<p.punish*.30&&dist<65){
   const cancel=f.attack.def.cancel.find(k=>['medium','heavy','special','mediumKick'].includes(k)&&(k!=='special'||f.energy>=30));
   if(cancel)return intent('confirm',toward,0,fresh(f,cancel));
  }return intent('committed');
 }
 if((incoming||activeThreat)&&r<p.guard){
  const low=incoming?shots.some(s=>s.owner!==f.id&&s.level==='low'&&Math.abs(s.x-f.x)<72):enemyAttack?.def.level==='low';
  return intent('guard',away,low?1:0);
 }
 if(!other.grounded&&dist<48&&r<p.punish*.65)return intent('anti-air',0,1,fresh(f,'heavy'));
 if(isRecovering&&dist<56+range&&r<p.punish){
  if(dist>53)return advance('whiff-approach',39);
  return intent('whiff-punish',0,0,fresh(f,dist>38?'mediumKick':'medium'));
 }
 // If the rival crowds the CPU, deliberately take back space rather than
 // always swinging. Backsteps are evasive movement, not perfect guard.
 if(f.cfg.tag==='RANGED'&&dist<near-5&&!edge&&r<p.retreat)return backstep('kite');
 if(f.cfg.tag!=='RANGED'&&dist<near-5&&!edge&&r<p.retreat)return backstep('retreat',roll<.15?1:0);
 if(f.cfg.tag==='RANGED'&&canSpecial&&dist>=62&&dist<210&&r<Math.min(.80,p.special+.26))return intent('special',0,0,'special');
 if(f.cfg.tag==='RANGED'&&dist<far-7&&!edge&&r<p.retreat)return backstep('kite');
 // At mid/long range these fighters have genuine projectile or pounce moves.
 if(dist>near+9&&dist<190&&canSpecial&&r<p.special&&
    (projectileFighter(f)||dist<80))return intent('special',0,0,'special');
 if(dist>far){
  if(['approach','whiff-approach','jump-in','edge-advance'].includes(previous.plan)&&r<.52)return intent('measure',0,roll<.22?1:0);
  if(r<.08&&dist>75&&f.cfg.tag!=='RANGED'&&previous.plan!=='jump-in')return intent('jump-in',toward*.78,-1,null,{targetX:f.x+toward*Math.min(34,dist-near)});
  return advance();
 }
 const close=dist<52+range;
 // Let some attack recovery beats breathe. Even an aggressive opponent
 // watches the spacing before immediately choosing a new normal.
 if((previous.attack||['committed','confirm','poke','low-attack'].includes(previous.plan))&&!isRecovering&&r<(f.cfg.tag==='RANGED'?.83:level==='easy'?.75:.50))return !edge&&roll<p.retreat*.70?backstep('reset-spacing'):intent('measure');
 if(close&&r<p.attack*(f.cfg.tag==='RANGED'?.65:1)){
  if(canSpecial&&roll<p.special*.47)return intent('special',0,0,'special');
  if(f.cfg.tag==='GRAPPLE'&&dist<32&&roll<.25)return intent('throw',toward,0,fresh(f,'heavy'));
  const move=choose(f,random,dist),low=roll<.25&&dist<48;
  return intent(low?'low-attack':'poke',0,low?1:0,move);
 }
 if(!edge&&roll<p.retreat)return backstep('reset-spacing',roll<.10?1:0);
 if(edge&&dist>near&&roll<.55)return advance('edge-advance');
 if(close&&roll<(level==='easy'?.12:.55))return intent('guard',away,roll<.28?1:0);
 return intent('measure',0,roll<.22?1:0);
}
