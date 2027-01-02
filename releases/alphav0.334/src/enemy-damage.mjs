import {damageLeagueNpc} from './diagon-arena-league.mjs';
import {damageAshenBoss} from './ashen-duel.mjs';
import {crabShellDamage,crabShellGuarded,noteArmoredCrabHit} from './crab-shell-defense.mjs';
import {trainOutsideCombatBlocked} from './train-combat-shelter.mjs';
import {enemyStruckAlert} from './enemy-awareness.mjs';
import {anacondaContact} from './anaconda-body.mjs';
import {damageDebug,traceContact} from './damage-range-debug.mjs';
import {speciesOpeningDamage,reactSpeciesHit} from './enemy-combat-catalog.mjs';
import {resolvedDamageFeedback} from './combat-feedback.mjs';
import {recordEnemyPressure,enemyOpeningDamage} from './enemy-systems.mjs';
import {tacticalDamage} from './combat-tactics-state.mjs';
import {emitGameplayFx} from './gameplay-fx.mjs';
import {interruptShoreGoblin} from './shore-goblin-state.mjs';
import {interruptReaper} from './reaper-state.mjs';
import {interruptGhost} from './ghost-ai.mjs';
import {consumeLifeSteal} from './dark-essence.mjs';
import {markSkunkAttacked} from './skunk-state.mjs';
import {showCombatImpact} from './combat-impact.mjs';
import {planFrostFinisher,finishCombatFrost} from './frost-shatter.mjs';
import {readCounterOpening,claimCounterOpening} from './counterattack.mjs';
import {recordTeamFinish} from './team-combat.mjs';
import {recordWeaponCombo} from './weapon-combo-discovery.mjs';
import {championPower} from './arena-drink-state.mjs';
import {angerNorthernSquid} from './northern-rail.mjs';
import {spawnParticleEffect} from './particles.mjs';
export const DAMAGE_COLORS={physical:'#fff2cf',magic:'#c6a3ff',fire:'#ff9b57',ice:'#7ee5ff',poison:'#ade96e',spectral:'#7ebaff'};
export function damageEnemy(target,amount,type='physical',context){
  if(target?.arenaLeagueNpc)return damageLeagueNpc(target,amount,type,context);
  const ownerSource=context?.p||context?.g?.players?.find(p=>p.id===context?.shot?.owner);
  // A neutral greenhouse specimen is provoked only by actual player-owned
  // damage, never autonomous ally or environmental pressure.
  const peacefulGreenhouse=target?.hogwartsGreenhousePlant&&!target.hogwartsGreenhouseAngry&&target.faction!=='ally';
  if(peacefulGreenhouse&&!context?.g?.players?.some(p=>p===ownerSource||p.id===ownerSource?.id))return 0;
  if(!context?.shot&&trainOutsideCombatBlocked(context?.g,ownerSource,target))return 0;
  if(target.ashenDuelBoss)return damageAshenBoss(target,amount,context);
  if(target.kind==='hunter'&&target.night?.phase==='departing')return 0;
  if(target.northernSquid&&amount>0)return angerNorthernSquid(context?.g,target,context?.p||context?.g?.players.find(p=>p.id===context?.shot?.owner));
  if(target.holidayReindeer||target.holidayTurkeyResident)return 0;
  if(!Number.isFinite(amount)||amount<=0)return;
  if((target.kind==='moonblossom_stalker'||target.wildSlimeRole||target.smokeMonsterRole||target.kind==='drowned_reef'&&Number.isFinite(target.tikiRiseAge))&&target.unattackable)return 0;
  const raw=tacticalDamage(target,amount,type,context);
  amount=reactSpeciesHit(context?.g,target,Math.max(enemyOpeningDamage(context?.g,target,raw),speciesOpeningDamage(context?.g,target,raw)),type,context);
  const game=context?.g;
  const source=context?.p||game?.players?.find(p=>p.id===context?.shot?.owner);if(source?.happyUntil>(game?.time??Infinity))amount*=1.1;
  amount*=championPower(source);
  const guarded=type==='physical'&&(target.tacticalBlocked||context?.glancing||crabShellGuarded(target));
  const direct=game&&!context.secondary;
  const showHit=()=>{
    if(!direct)return null;
    const impact=showCombatImpact(game,source||context.shot,target,{
      kind:guarded?'shieldBlock':undefined,heavy:!!context.heavy,cut:!!context.cut,
    });
    if(guarded&&impact)game.onSound?.('shield',target);
    if(impact?.kind==='cut')game.onSound?.('bladeContact',target);
    if(context.melee&&['heavy','boss'].includes(impact?.kind))game.onSound?.('hurt',target);
    if(!impact&&type==='physical'&&!guarded)emitGameplayFx(game,'hit',{id:target.id,x:target.x,y:target.y-18},{scale:.65});
    return impact;
  };
  if(!target.practiceTarget){
    const frost=planFrostFinisher(target,amount,type,context);
    const opening=direct&&context.melee&&context.heavy&&type==='physical'&&!guarded
      ?readCounterOpening(game,target,source):null;
    amount+=(frost?.bonus||0)+(opening?Math.min(22,Math.round(raw*(opening.bonusMultiplier-1))):0);
    // Trading into a committed cut is less effective than taking the opening.
    if(type==='physical'&&(target.ventressMove||target.linked&&target.ventressRecovery>0)){
      if(target.reedwatchFighter==='ventress')amount*=target.duelPhase===2 ? .32 : .45;
      else if(target.trialRole==='shadow')amount*=.45;
    }
    // A heavy hit can finish one stance, never skip the next.
    if(target.reedwatchFighter==='ventress'){
      const floor=Math.round(target.maxHp*(2-(target.duelPhase??0))/3);
      amount=Math.min(amount,Math.max(0,target.hp-floor));
    }
    if(target.denQueen)amount=Math.min(amount,Math.max(0,target.hp-target.maxHp*(2-target.wave)/3));
    amount=crabShellDamage(target,amount,type);
    const dealt=Math.min(Math.max(0,target.hp),amount);if(!dealt)return 0;
    if(peacefulGreenhouse){target.hogwartsGreenhouseAngry=true;target.faction='enemy';target.state='hunt';target.aggro=true;}
    if(target.kind==='anaconda'){
      const point=context?.contact||context?.shot||source||target,hit=anacondaContact(target,point,0);
      target.anacondaHitSection=hit?.index??0;
      const dx=(point.x??target.x)-(hit?.x??target.x),dy=(point.y??target.y)-(hit?.y??target.y);
      target.anacondaHitSide=Math.sign(dx*(target.faceY||0)-dy*(target.faceX||1))||1;
    }
    if((target.wildMountain||target.wildSpawnKey||target.returningToWildSpawn||target.wildRetaliation)&&source&&game?.players?.some(p=>p.id===source.id)){
      delete target.returningToWildSpawn;
      target.wildRetaliation={owner:source.id,until:game.time+8};
    }
    if(direct)enemyStruckAlert(game,target,source);
    recordEnemyPressure(game,target,source,amount,{heavy:!!context?.heavy,type});
    const plant=['vine','carnivorous_flower'].includes(target.kind);
    const impact=plant?null:frost?.kind!=='thermal_shock'?showHit():null;
    if(plant&&game)spawnParticleEffect(game,dealt>=target.hp?'vine-sap-death':'vine-sap-hit',target.x,target.y-14,target.id);
    if(target.kind==='slime'&&game){const biome=['forest','desert','ice','temple','beach','graveyard','house'].includes(target.slimeBiome)?target.slimeBiome:'forest';spawnParticleEffect(game,'slime-hit-'+biome,target.x,target.y-(target.wildSlimeRole==='boss'?30:11)-(target.jumpHeight||0),target.id);}
    if(target.kind==='skunk')markSkunkAttacked(context?.g,target,context?.p||context?.shot||null);
    if(target.kind==='chicken'&&!target.carriedBy&&target.hp>amount){
      const source=context?.p||context?.shot;target.state='flee';target.timer=0;target.calmPlacement=false;
      target.fleeTime=Math.max(target.fleeTime||0,3.2);target.fleeFromX=source?.x??target.x-(target.faceX||0)*32;target.fleeFromY=source?.y??target.y-(target.faceY||1)*32;
    }
    interruptShoreGoblin(target);interruptReaper(target);if(target.kind==='ghost'||target.kind==='restless_wraith'){interruptGhost(target);if(target.state==='windup'){target.state='recover';target.timer=.4;target.cooldown=.5;}}target.hp=Math.max(0,target.hp-amount);
    noteArmoredCrabHit(target,dealt);
    if(plant&&!target.hp){delete target.houseVines;delete target.animationAction;delete target.poseTime;target.attack=0;}
    if(game&&(damageDebug.player||damageDebug.enemy)){
      const side=context?.shot?.hostile||source?.faction==='enemy'&&!source?.allyOwner?'enemy':'player';
      if(damageDebug[side])traceContact(game,side,target,context?.secondary?'Secondary damage contact':'Resolved damage contact');
    }
    if(!target.hp&&source){
      const dx=target.x-source.x,dy=target.y-source.y;
      const fx=target.faceX||0,fy=target.faceY??1;
      target.deathSide=Math.sign(dx*fy-dy*fx)||undefined;
      target.deathPush=dx*fx+dy*fy>0?1:-1;
    }
    target.flash=Math.max(target.flash||0,impact?.kind === 'boss' ? 0.24 : 0.18);
    if(context)consumeLifeSteal(context.g,context.p,target,dealt,context.shot);
    resolvedDamageFeedback(context?.g,target,dealt,DAMAGE_COLORS[type],type);
    if(frost)finishCombatFrost(game,source,target,frost,damageEnemy);
    if(opening&&claimCounterOpening(game,target,source,opening)){
      recordWeaponCombo(game,source,'counterattack');
      if(opening.kind==='caught')recordTeamFinish(game,opening.ownerId,source,'team_guard');
    }
    return dealt;
  }
  showHit();
  if(game&&damageDebug.player)traceContact(game,'player',target,'Practice hit contact');
  target.hits++;target.score+=amount;target.flash=Math.max(target.flash||0,.18);target.reportRemaining=63;
  target.combatText.unshift({amount,type,life:.5,age:0,offset:0});
  target.combatText.length=Math.min(8,target.combatText.length);
  target.onPracticeHit?.(amount,source,context?.shot);
}
