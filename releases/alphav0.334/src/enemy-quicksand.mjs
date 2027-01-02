import {waterAt} from './environment.mjs';
import {actorRadius,collisionOffset,flies} from './navigation.mjs';
import {quicksandPullRate,pullCenter} from './quicksand.mjs';
import {wildQuicksandRadius} from './wild-desert-quicksand.mjs';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const wise=new Set(['skeleton','skeleton_unarmed','skeleton_wizard','archer','hunter','wolf','forest_fox','fox','redwood_bear','bear','werewolf','ranger','panther','monkey','gorilla','gorilla_modern','lion','dreadmane_lion','elephant','zebra','rhino','skunk','squirrel','shore_goblin','bullywug','oathless_captain','necromancer']);
const immune=new Set(['ghost','dementor','banshee_queen','flame_skull','arcane_eye','beholder','lesser_beholder','watcher','enchanted_book','water_elemental','fire_elemental','mud_golem','vine','carnivorous_flower','bee_hive','spider_egg']);
export const smartAboutSand=e=>wise.has(e.kind);
const eligible=e=>e.kind&&e.hp>0&&!flies(e)&&!immune.has(e.kind)&&!e.boss&&!e.cryptBoss&&!e.denSpider&&!e.trialRole&&!e.scoobyCaseBoss&&!e.smokeMonsterRole&&!e.runeboundCat&&!e.lupinWerewolf&&!e.practiceTarget&&!e.holidayReindeer&&!e.holidayTurkeyResident&&!e.northernSquid&&!e.pirateRole&&!e.room&&!e.carriedBy&&!e.allyOwner&&!e.controlledBy&&!e.hunterPet&&e.faction!=='ally'&&!e.trainRide&&!e.trainDeck&&!e.pirateRide&&!e.vehicleId&&!e.spectral&&!e.intangible&&!e.redwoodTier&&!(e.jumpHeight>0)&&!(e.groundHeight>0);
const at=(g,e,x=e.x,y=e.y)=>waterAt(g,x,y+collisionOffset(g,e))==='quicksand';
export function sandStepClear(g,e,x,y){return !smartAboutSand(e)||!eligible(e)||!!e.enemySand||!at(g,e,x,y)||at(g,e);}
export function skirtEnemySand(g,e,dx,dy){
 if(!smartAboutSand(e)||!eligible(e)||e.enemySand||at(g,e)||Math.hypot(dx,dy)<.01)return [dx,dy];
 const n=Math.hypot(dx,dy),ux=dx/n,uy=dy/n,probe=Math.max(n,9);
 if(!at(g,e,e.x+ux*probe,e.y+uy*probe))return [dx,dy];
 const sign=(e.id||0)%2?1:-1;
 for(const turn of [sign,-sign,sign*2,-sign*2]){const a=turn*Math.PI/4,c=Math.cos(a),s=Math.sin(a),x=ux*c-uy*s,y=uy*c+ux*s;if(!at(g,e,e.x+x*probe,e.y+y*probe))return [x*n,y*n];}
 return [0,0];
}
function clearAttack(e){e.state='hunt';e.attack=0;e.timer=0;e.animationAction=null;e.poseTime=null;delete e.speciesCombat;delete e.faunaCombat;delete e.foxWildAttack;if(e.tactics)e.tactics={phase:'approach',remaining:0,duration:0,dx:e.faceX??0,dy:e.faceY??1,hitIds:[]};e.cooldown=Math.max(.35,e.cooldown||0);}
export function tickEnemyQuicksand(g,e,dt){
 if(e.sandLost)return true;
 if(!eligible(e)||!at(g,e)){
  const s=e.enemySand;if(!s)return false;
  e.sink=Math.max(0,(e.sink||0)-60*dt);
  if(!eligible(e)){if(!e.sink)delete e.enemySand;return false;}
  // After reaching safe sand, scramble a few body lengths away before resuming pursuit.
  // Without this breath the same AI instantly steps back into the rim.
  s.escape=(s.escape||0)+dt;e.animationAction='walk';e.moving=true;
  if(s.escape<1.55){g.moveActor(e,s.dx*45*dt,s.dy*45*dt);return true;}
  delete e.enemySand;e.sink=0;e.moving=false;e.animationAction=null;return false;
 }
 const s=e.enemySand??={age:0,dx:0,dy:0};s.age+=dt;s.escape=0;
 const off=collisionOffset(g,e),center=pullCenter(g,e.x,e.y+off);if(!center)return false;
 const dx=center.x-e.x,dy=center.y-(e.y+off),dist=Math.hypot(dx,dy),rad=center.rx&&center.ry?wildQuicksandRadius(center,e.x,e.y+off):dist/(center.radius||64);
 // Initially heedless creatures continue pursuit for a short beat. Smart ones forced in immediately scramble.
 const struggling=smartAboutSand(e)||s.age>.85||rad<.67;
 e.sink=clamp((e.sink||0)+(struggling?7+18*clamp(1-rad,0,1):4)*dt,0,48);
 if(!struggling)return false;
 clearAttack(e);for(const field of ['stun','frozen','rooted','flash'])if(e[field]>0)e[field]=Math.max(0,e[field]-dt);
 if(dist>3){s.dx=-dx/dist;s.dy=-dy/dist;}else if(!s.dx&&!s.dy){s.dx=-(e.faceX||1);s.dy=-(e.faceY||0);}
 const speed=clamp(e.speed||55,35,105),freedom=1-clamp(e.sink/54,0,.9),outward=!(e.stun>0||e.frozen>0||e.rooted>0)?speed*freedom:0;
 e.faceX=s.dx;e.faceY=s.dy;
 if(outward>0)g.moveActor(e,s.dx*outward*dt,s.dy*outward*dt);
 if(at(g,e)&&dist>1){const pull=quicksandPullRate(e.sink,rad,false)*1.24;g.moveActor(e,dx/dist*Math.min(dist,pull*dt),dy/dist*Math.min(dist,pull*dt));}
 e.moving=outward>0;e.step=(e.step||0)+dt*(7+e.sink*.12);e.animationAction='walk';
 if(e.sink>=48&&at(g,e)){e.sandLost=true;e.hp=0;e.moving=false;e.sink=48;delete e.killedBy;delete e.ritualKill;}
 return true;
}
export function rescueSandLoot(g,e,first){
 if(!e.sandLost||!g.loot?.length)return;
 // Preserve normal generated rewards, but place newly dropped items on nearest dry bank if reachable.
 let best=null;for(let r=16;r<=240&&!best;r+=16){for(let i=0;i<16;i++){const a=i*Math.PI/8,x=e.x+Math.cos(a)*r,y=e.y+Math.sin(a)*r;const kind=waterAt(g,x,y);if(['quicksand','water','shallow'].includes(kind)||g.blocked(x,y,6,false,false,false,0))continue;best={x,y};break;}}
 if(best)for(const l of g.loot.slice(first))if(waterAt(g,l.x,l.y)==='quicksand'){l.x=best.x;l.y=best.y;}
}
export function drawEnemySand(c,e,size,time,draw,footOffset=0){
 const ratio=clamp((e.sink||0)/48,0,1),depth=ratio*Math.max(18,size*.72),y=e.y+footOffset;
 if(!e.sandLost&&!ratio){draw(e);return;}
 c.save();c.beginPath();c.rect(e.x-size*2,y-size*3,size*4,size*3+1);c.clip();
 if(!e.sandLost){c.globalAlpha*=1-.45*ratio*ratio;const wobble=Math.sin(time*21+(e.id||0))*Math.min(2,ratio*3);draw({...e,x:e.x+wobble,y:e.y+depth,moving:true,animationAction:'walk'});}c.restore();
 if(e.sandLost&&e.deathTimer>.8)return;
 c.save();c.globalAlpha*=e.sandLost?Math.max(0,1-(e.deathTimer||0)/.8):.7;c.strokeStyle='#84673d';c.lineWidth=1;c.beginPath();c.ellipse(e.x,y,Math.max(5,size*.24)*(1+.08*Math.sin(time*8)),3,0,0,Math.PI*2);c.stroke();c.restore();
}
