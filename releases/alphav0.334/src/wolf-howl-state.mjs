// One cosmetic, committed native howl on the existing pack howl cadence.
// Never interrupts a committed attack, damage, freeze, or a dead actor.
export const WOLF_HOWL_SECONDS=.68;
export function startWolfHowl(a){
 if(a?.kind!=='wolf'||a.hp<=0||a.frozen>0||a.stun>0||a.attack>0||['windup','recover','snared','charge'].includes(a.state)||a.wolfHowlTime>0)return false;
 a.wolfHowlTime=WOLF_HOWL_SECONDS;a.moving=false;return true;
}
export function tickWolfHowl(a,dt){
 if(!(a.wolfHowlTime>0))return false;
 if(a.hp<=0||a.frozen>0||a.stun>0||a.flash>0||a.attack>0||['windup','recover','snared','charge'].includes(a.state)){a.wolfHowlTime=0;return false;}
 a.wolfHowlTime=Math.max(0,a.wolfHowlTime-Math.max(0,dt));a.moving=false;return a.wolfHowlTime>0;
}
