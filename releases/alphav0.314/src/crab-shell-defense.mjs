import {stopCrabPincer} from './crab-pincer.mjs';

// An optional native pincher form. No alternate creature kind, hit radius,
// loot, or ecology for tiny ambient shore crabs is changed.
export const CRAB_ARMOR_FORMS=Object.freeze(['conch','spiral']);
export const CRAB_SHELL_TIMING=Object.freeze({retreat:.32,tucked:2.12,emerge:.5,exposed:.9,cooldown:5.2});
export const CRAB_SHELL_MAX=CRAB_SHELL_TIMING.retreat+CRAB_SHELL_TIMING.tucked+CRAB_SHELL_TIMING.emerge;
const clamp=n=>Math.max(0,Math.min(1,n));
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;return (h>>>0);}
export function coastalCrabArmor(memberKey,biome){
 if(!['beach','tideglass'].includes(biome)||!memberKey)return null;
 const sample=hash(String(memberKey)+'|hermit-crab-armor')%100;
 return sample<13?'conch':sample<26?'spiral':null;
}
export function armoredCrabForm(a){return a?.kind==='crab'&&!a.rigOverride&&CRAB_ARMOR_FORMS.includes(a.crabArmor)?a.crabArmor:null;}
const enemy=a=>!!armoredCrabForm(a)&&a.hp>0&&!['ally','neutral'].includes(a.faction)&&a.controlledBy==null&&a.allyOwner==null;
export function crabShellPhase(a){
 if(!enemy(a)||!Number.isFinite(a.crabShellElapsed)||a.crabShellElapsed<0||a.crabShellElapsed>=CRAB_SHELL_MAX)return null;
 const t=a.crabShellElapsed,{retreat,tucked,emerge}=CRAB_SHELL_TIMING;
 return t<retreat?{phase:'retreat',tuck:clamp(t/retreat)}:t<retreat+tucked?{phase:'tucked',tuck:1}:{phase:'emerge',tuck:1-clamp((t-retreat-tucked)/emerge)};
}
export const crabShellGuarded=a=>crabShellPhase(a)?.phase==='tucked';
export function crabShellDamage(a,amount,type){
 // Direct physical hits scrape armor; magic/elemental damage still penetrates.
 return crabShellGuarded(a)?amount*(type==='physical'?.22:.65):amount;
}
function clear(a){
 delete a.crabShellElapsed;
 if(a.state==='shell-retreat'||a.state==='shell-hidden'||a.state==='shell-emerge'){a.state='hunt';delete a.animationAction;delete a.poseTime;}
}
export function noteArmoredCrabHit(a,dealt){
 if(!enemy(a)||!Number.isFinite(dealt)||dealt<=0||crabShellPhase(a)||a.crabShellCooldown>0||a.stun>0||a.frozen>0||a.sleeping>0||a.state==='snared')return false;
 // Let the first meaningful wound land; never interrupt a committed strike.
 if(a.hp>(a.maxHp||52)*.82||['windup','attack'].includes(a.wildlifeBehaviorPhase))return false;
 stopCrabPincer(a);a.crabShellElapsed=0;a.crabShellCooldown=CRAB_SHELL_MAX+CRAB_SHELL_TIMING.cooldown;
 a.state='shell-retreat';a.animationAction='idle';a.moving=false;a.attack=0;a.dx=a.dy=0;delete a.poseTime;delete a.groupTurn;
 return true;
}
// Called ahead of leash/attack/flinch handling, so losing the target cannot
// strand a retracted crab; freeze/control/death explicitly cancel the guard.
export function tickArmoredCrabDefense(a,dt){
 if(!armoredCrabForm(a))return false;
 dt=Number.isFinite(dt)?Math.max(0,dt):0;
 a.crabShellCooldown=Math.max(0,(a.crabShellCooldown||0)-dt);
 if(!enemy(a)||a.stun>0||a.frozen>0||a.sleeping>0||a.state==='snared'){
   if(Number.isFinite(a.crabShellElapsed))clear(a);
   return false;
 }
 if(!Number.isFinite(a.crabShellElapsed))return false;
 a.crabShellElapsed+=dt;
 const phase=crabShellPhase(a);
 if(!phase){
  clear(a);a.wildlifeCooldown=Math.max(a.wildlifeCooldown||0,CRAB_SHELL_TIMING.exposed);
  // End frame remains stationary. Next frame may face/approach, but existing
  // pincer windup cannot begin until the punish window expires.
  a.moving=false;return true;
 }
 a.state=phase.phase==='tucked'?'shell-hidden':'shell-'+phase.phase;
 a.animationAction='idle';a.poseTime=0;a.moving=false;a.attack=0;a.dx=a.dy=0;
 a.flash=Math.max(0,(a.flash||0)-dt);a.hit=Math.max(0,(a.hit||0)-dt);
 return true;
}
