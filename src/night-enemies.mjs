import {advanceNightStalkerGait} from './night-stalker-gait.mjs';
import {tickScorpionGaitIdle} from './scorpion-ground-gait.mjs';
import {tickScorpionVenom,drawScorpionVenom} from './scorpion-venom-visual.mjs';
import {drawBurrowerDirtTrail} from './burrower-ground-art.mjs';
import {applyPoison,applyTimedStatus} from './timed-status.mjs';
import {trainOutsideCombatBlocked} from './train-combat-shelter.mjs';
import {hostileDamageScene} from './twilight-enemy-damage.mjs';
import {expeditionSceneFor} from './expedition-player-layers.mjs';
import {damageDebug,traceCircle,traceCone} from './damage-range-debug.mjs';
import {enemyPursuitGoal} from './enemy-systems.mjs';
import {requestEnemyGroupTurn} from './enemy-group-combat.mjs';
import {defeatTrialMember} from './expedition-trials.mjs';
import {tickProvokedFauna,drawProvokedFaunaTells} from './provoked-fauna.mjs';
import { clearShot, navigateEnemy } from './navigation.mjs';
import {isCharmed} from './succubus-charm.mjs';
import * as items from './items.mjs';
import { rules, creatures } from './definitions.mjs';
import { lightAt, emitNoise, loudestNoise } from './night-cycle.mjs';
import { creatureCue } from './sound-bank.mjs';
import {FOX_BITE_COOLDOWN,FOX_ATTACKS} from './fox-attack-motion.mjs';
import {normalizeVixenQueenActor} from './forest-fox-habitat.mjs';
import {isHouseTendrilPlant,tickHousePlantTendrils} from './house-plant-tendrils.mjs';
const {stat}=items;

/** Integration: dispatch before generic AI; tick hazards once per simulation frame.
 * Persist e.night and g.nightEnemies (plain JSON, already included by snapshot).
 * Uses night-cycle.mjs directly for light, noise emission and investigation.
 * Render each enemy with nightEnemyOpacity(g,e), then draw effects in world space.
 * Call hitNightEnemyVines for melee/projectile hits on the tether. Flower HP loss
 * also releases its captive automatically. Solo captives escape after 3 seconds.
 * onHunterObjective({enemyId,status,elapsed}) is optional; parent owns rewards.
 * Tick hazards before dead-enemy removal so a killed hunter completes its objective.
 */
const specs = [
  ['night_stalker','Footsteps without a shadow',1,85,80,16],
  ['carrion_pack','The hungry circle',4,48,72,10],
  ['burrower','Something below',2,80,64,18],
  ['mimic_vine','The path uncurls',2,65,0,12],
  ['carnivorous_flower','A hungry bloom',1,115,0,14],
  ['poison_pod','A bristling garden',3,45,0,7],
  ['hunter','The longest two minutes',1,210,68,24],
  ['elephant','Heavy footsteps',1,260,44,24],
  ['zebra','Stripes in motion',3,65,110,9],
  ['pelican','A low sweep',2,55,85,10],
  ['fox','Copper tails in the undergrowth',2,48,92,9],
  ['squashling','The pumpkins have teeth',1,72,48,13],
  ['scorpion_boss','The dune matriarch',5,420,46,24],
  ['werewolf','The pack beneath the moon',3,115,85,17],
  ['forest_fox','Red brushes in the fern',2,58,88,10],
];
const warnings = {
  forest_fox:['Red brushes part the fern and thorn.\nTwo narrow muzzles scent the morn.','Forest foxes brace before a committed bite. Sidestep their locked facing, then strike while they recover.'],
  scorpion_boss:['A crowned tail rises from the sand.\nSmall pincers answer its command.','The matriarch leads four desert scorpions. Leave the marked tail-strike circle, avoid the front pincers and attack during recovery.'],
  werewolf:['Claws wake where the shadows lie.\nThree rough voices split the sky.','Werewolves howl before leaping toward a locked position. Step aside, then strike while they recover.'],
  squashling:['A lantern grins beneath the moon.\nThe tangled roots will follow soon.','Some cemetery pumpkins awaken when gathered. Dodge their warned vine lashes, then strike while they recover.'],
  fox:['Copper tails weave through the fern.\nSmall sharp teeth wait their turn.','Foxes warn before biting, then pause to recover. Wild forest foxes stay peaceful until provoked.'],
  night_stalker: ['The leaves lie still. The footsteps creep.\nSomething hungry will not sleep.', 'Listen for footsteps. Light reveals the stalker and drives it back; dodge its warned pounce.'],
  carrion_pack: ['A wounded trail, a hungry ring.\nStay close to those still breathing.', 'The pack follows wounded explorers. Guard anyone helping a downed friend.'],
  burrower: ['The earth grows restless underfoot.\nA hungry mouth comes through the root.', 'Follow the moving dirt trail. Step clear of the emergence ring, then strike while it is exposed.'],
  mimic_vine: ['A harmless fern beside the way\nHas other plans for you today.', 'The leafy tendril lashes nearby explorers. Cut its tether or strike its root.'],
  carnivorous_flower: ['A golden bloom, a waiting maw.\nThose reaching roots obey no law.', 'Strike the flower or its vines to rescue a friend. Captives can fight back and escape after three seconds.'],
  poison_pod: ['A purple garden starts to sway.\nFive squares is far enough to stay.', 'Watch the swelling pods. Poison barbs travel no farther than five tiles.'],
  hunter: ['A measured step, a rifle gleam.\nTwo minutes end the hunter\'s scheme.', 'Survive 120 seconds or defeat the hunter. Dodge his locked aim line and watch for traps.'],
};
export const NIGHT_EVENTS = specs.map(([kind,name,count,hp,speed,damage]) => ({
  kind,name,type:'enemy',count,hp,speed,damage,weight:['elephant','zebra','pelican','squashling'].includes(kind)?0:kind==='hunter'?1:3,
  ...(kind==='forest_fox'?{audioCue:'Copper tails in the undergrowth'}:{}),
  ...(kind==='hunter'?{}:{environments:kind==='scorpion_boss'?['desert']:kind==='werewolf'?['forest','temple','house','beach','graveyard','swamp','caverns','shadow']:kind==='squashling'?['graveyard']:kind==='burrower'?['forest','temple','desert']:kind==='night_stalker'?['forest','temple','house']:['forest','temple']}),
  times:['night_stalker','carrion_pack','burrower','mimic_vine'].includes(kind)?['night','dusk']:['day','dusk','night','dawn'],
  ...(kind==='scorpion_boss'?{role:'boss',squad:['scorpion_boss','scorpion','scorpion','scorpion','scorpion'],squadStats:{scorpion:{hp:34,speed:38,damage:10}}}:{}),
  ...(kind==='hunter'?{duration:120,objective:'survive-or-kill'}:{}),
  verse:warnings[kind]?.[0] || 'The wild wakes beneath the sky.\nStand aside and let it by.',
  tip:warnings[kind]?.[1] || 'Stand clear of the stampede. Animals retaliate only if provoked.',
}));
const kinds = new Set(specs.map(s=>s[0]));
// Read live editor settings on every tick; absent flags preserve default behavior.
const enabled = (e,key)=>(e.behaviors?.[key]??creatures[e.kind]?.behaviors?.[key])!==false;
const distance = (a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const active = (g,dt)=>Number.isFinite(dt)&&dt>0&&!g.paused&&(g.phase==null||['play','won'].includes(g.phase));
const sameRoom = (a,b)=>(a.room||null)===(b.room||null);
const visible = (g,a,b)=>!!b&&sameRoom(a,b)&&clearShot(g,a,b,3);
const valid = (g,e,p)=>p&&!trainOutsideCombatBlocked(g,e,p)&&p.hp>0&&!p.room&&!isCharmed(p)&&sameRoom(e,p);
const state = g=>g.nightEnemies??={shots:[],traps:[],objectives:[]};
function brain(e) { return e.night??={phase:'idle',timer:0,cooldown:0,trail:[],trailTimer:0,lastHp:e.hp}; }
function face(e,p) { const d=distance(e,p)||1;e.faceX=(p.x-e.x)/d;e.faceY=(p.y-e.y)/d; }
function move(g,e,p,dt,speed=e.speed||60) {
  if(!enabled(e,'hunt'))return;
  const goal=enemyPursuitGoal(g,e,p);face(e,goal);
  if(visible(g,e,goal)) {
    const step=Math.min(distance(e,goal),speed*dt);g.moveActor(e,e.faceX*step,e.faceY*step);
  } else { const old=e.speed;e.speed=speed;navigateEnemy(g,e,p,dt);e.speed=old; }
}
function damage(g,p,source,amount) {
  if(!valid(g,source,p)||p.invuln>0||!visible(g,source,p)||g.shieldBlocks?.(p,source))return false;
  const hp=p.hp;g.hurt(p,amount,source,{shieldChecked:true});return p.hp<hp;
}
function release(e) { const n=brain(e);delete n.captiveId;n.phase='recover';n.timer=1.2;n.cooldown=2; }
function equipHunter(e) {
  e.sprite='safari_hunter';
  if(brain(e).equipped)return;
  e.equipment={...items.SAFARI_HUNTER_SET,...e.equipment,hand1:'rifle',hand2:'occupied'};
  brain(e).equipped=true;
}
function retreat(g,e,p,dt) {
  let best=null,score=Infinity;
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,q={x:e.x+Math.cos(a)*96,y:e.y+Math.sin(a)*96};
    if(g.blocked(q.x,q.y,8)||!visible(g,e,q))continue;
    const value=lightAt(g,q)*300-(p?distance(q,p)*.2:0);
    if(value<score){score=value;best=q;}
  }
  if(best)move(g,e,best,dt,95);
}
function trail(e,dt) {
  const n=brain(e);n.trail=n.trail.filter(t=>(t.life-=dt)>0);n.trailTimer-=dt;
  if(n.trailTimer<=0){n.trail.push({x:e.x,y:e.y,life:1.3});n.trailTimer=.16;}
}
function windup(g,e,p,seconds,phase='windup') {
  if(!requestEnemyGroupTurn(g,e,p,{rush:e.kind==='werewolf',flightSpeed:phase==='aim'?600:phase==='barbs'?180:0}))return;
  const n=brain(e);face(e,p);n.phase=phase;n.timer=seconds;n.duration=seconds;n.aim={x:p.x,y:p.y,room:p.room||null};n.targetId=p.id;
  e.state='windup';e.attack=seconds;
}
// Native boss control entry used by AI and the rehearsal sandbox alike.
export function scorpionBossStart(g,e,p,move='combo'){
 if(e.kind!=='scorpion_boss'||e.hp<=0||!valid(g,e,p))return false;
 const n=brain(e);if(!['idle','recover'].includes(n.phase)||n.phase==='recover'&&n.timer>0)return false;
 const leap=move==='jump',sting=move==='sting';if(!['combo','jump','sting'].includes(move))return false;
 windup(g,e,p,leap?.54:sting?(e.hp<e.maxHp*.5?.85:1.05):.48);if(n.phase!=='windup')return false;
 n.strike=leap?'jump':sting?'sting':'pincer';n.chainStep=leap?0:sting?4:1;if(leap)n.leapCooldown=5;return true;
}
function scorpionRecover(e,duration){const n=brain(e);n.phase='recover';n.timer=n.duration=duration;e.state='recover';e.attack=0;e.moving=false;}
function scorpionContact(g,e,n,damage,valid,visible,enraged){
 const sting=n.strike==='sting',point=n.aim||e;
 for(const q of g.players||[]){if(!valid(g,e,q)||(q.jumpHeight||0)>16||!visible(g,e,q))continue;
  const d=distance(e,q)||1,inside=sting?distance(q,point)<34&&d<150:d<76&&((q.x-e.x)*e.faceX+(q.y-e.y)*e.faceY)/d>.35;
  const amount=sting?(e.damage||24):Math.round((e.damage||24)*.72);
  if(inside&&damage(g,q,e,amount)&&sting){const resist=Math.max(0,1-stat(q,'poisonResist'));applyPoison(q,(enraged?5:4)*resist,2,hostileDamageScene(g,e));}
 }
 g.effects?.push({x:point.x,y:point.y,radius:sting?32:20,color:sting?'#a4bc5c':'#d9b77c',life:.35});
}
// Controlled and AI burrowers share the same authoritative simulation.
// Manual movement remains Game.moveActor's ordinary swept ground collision.
const BURROWER_MOTION=Object.freeze({sink:.44,emerge:.68,biteWindup:.34,bite:.38,contact:.13,recover:.72,reach:53,arc:.18});
function burrowerPhase(e,phase,duration){const n=brain(e);n.phase=phase;n.timer=n.duration=duration;n.struck=false;e.state=phase==='burrow'?'underground':phase==='emerge'||phase==='biteWindup'?'windup':phase==='bite'?'attack':phase==='recover'?'recover':'idle';e.underground=phase==='burrow';e.attack=phase==='bite'?duration:0;return n;}
function burrowerAim(e,target){const n=brain(e);if(target){face(e,target);n.targetId=target.id;n.aim={x:target.x,y:target.y,room:target.room||null};}else{delete n.targetId;n.aim={x:e.x+(e.faceX||0)*BURROWER_MOTION.reach,y:e.y+(e.faceY??1)*BURROWER_MOTION.reach};}n.lockedX=Number.isFinite(e.faceX)?e.faceX:0;n.lockedY=Number.isFinite(e.faceY)?e.faceY:1;const len=Math.hypot(n.lockedX,n.lockedY)||1;n.lockedX/=len;n.lockedY/=len;}
export function toggleBurrower(g,e){
 if(e?.kind!=='burrower'||e.hp<=0||e.frozen>0||e.stun>0||e.rooted>0||e.sleeping>0||e.state==='snared')return false;
 const n=brain(e);if(['burrowing','emerge','biteWindup','bite'].includes(n.phase))return false;
 if(n.phase==='burrow'||e.underground){n.biteAfterEmerge=false;burrowerPhase(e,'emerge',BURROWER_MOTION.emerge);}
 else{n.biteAfterEmerge=false;burrowerPhase(e,'burrowing',BURROWER_MOTION.sink);}
 return true;
}
export function startBurrowerAttack(g,e,target){
 if(e?.kind!=='burrower'||e.hp<=0||e.frozen>0||e.stun>0||e.rooted>0||e.sleeping>0||e.state==='snared')return false;
 const n=brain(e);if(['burrowing','emerge','biteWindup','bite'].includes(n.phase)||n.phase==='recover'&&n.timer>0)return false;
 if(target&&!valid(g,e,target))return false;
 burrowerAim(e,target);
 if(n.phase==='burrow'||e.underground){n.biteAfterEmerge=true;burrowerPhase(e,'emerge',BURROWER_MOTION.emerge);}
 else burrowerPhase(e,'biteWindup',BURROWER_MOTION.biteWindup);
 return true;
}
export function tickControlledBurrower(g,e,target,dt){
 if(e?.kind!=='burrower')return false;
 // The real sandbox possesses the creature via controlledBy. A direct
 // manual tick also works for the isolated character rehearsal fixture.
 const n=brain(e),moving=e.moving;n.manualTick=true;try{const handled=tickNightEnemy(g,e,target,dt);if(moving&&['burrow','exposed','idle'].includes(n.phase)){e.moving=true;if(n.phase!=='burrow')e.state='hunt';}return handled;}finally{delete n.manualTick;}
}
function tickBurrower(g,e,p,dt){
 const n=brain(e),m=BURROWER_MOTION,manual=!!n.manualTick||e.controlledBy!=null;
 if(n.phase==='idle'){if(manual){burrowerPhase(e,'exposed',0);return true;}burrowerPhase(e,'burrow',1.5);}
 if(n.phase==='burrowing'){if(n.timer<=0)burrowerPhase(e,'burrow',manual?0:1.5);return true;}
 if(n.phase==='burrow'){
  if(!manual&&p)move(g,e,p,dt);
  const moved=e.moving||Math.hypot(e.x-(n.lastBurrowX??e.x),e.y-(n.lastBurrowY??e.y))>.05;n.lastBurrowX=e.x;n.lastBurrowY=e.y;
  if(moved)trail(e,dt);else n.trail=(n.trail||[]).filter(t=>(t.life-=dt)>0);
  if(!manual&&enabled(e,'melee')&&n.timer<=0&&p&&distance(e,p)<80&&visible(g,e,p)&&requestEnemyGroupTurn(g,e,p))startBurrowerAttack(g,e,p);
  return true;
 }
 n.trail=(n.trail||[]).filter(t=>(t.life-=dt)>0);
 if(n.phase==='emerge'){
  if(n.timer<=0){if(n.biteAfterEmerge){n.biteAfterEmerge=false;burrowerPhase(e,'biteWindup',m.biteWindup);}else burrowerPhase(e,'exposed',manual?0:1);}
  return true;
 }
 if(n.phase==='biteWindup'){
  e.faceX=n.lockedX;e.faceY=n.lockedY;
  if(n.timer<=0){burrowerPhase(e,'bite',m.bite);g.onSound?.('swing',e);}return true;
 }
 if(n.phase==='bite'){
  e.faceX=n.lockedX;e.faceY=n.lockedY;e.attack=Math.max(0,n.timer);
  if(!n.struck&&n.timer<=m.bite-m.contact){n.struck=true;
   if(damageDebug.enemy)traceCone(g,'enemy',e.x,e.y,m.reach,e.faceX,e.faceY,m.arc,'Burrower bite',e);
   const target=(g.players||[]).find(q=>q.id===n.targetId)||p;
   if(enabled(e,'melee')&&target&&valid(g,e,target)&&visible(g,e,target)&&(target.jumpHeight||0)<16){const dx=target.x-e.x,dy=target.y-e.y,d=Math.hypot(dx,dy)||1;if(d<=m.reach&&(dx*e.faceX+dy*e.faceY)/d>=m.arc)damage(g,target,e,e.damage||18);}
  }
  if(n.timer<=0)burrowerPhase(e,'recover',m.recover);return true;
 }
 if(n.phase==='recover'){if(n.timer<=0)burrowerPhase(e,'exposed',manual?0:.36);return true;}
 if(n.phase==='exposed'&&!manual&&n.timer<=0)burrowerPhase(e,'burrowing',m.sink);
 return true;
}
function melee(g,e,p,dt,{range=42,warning=.6,recovery=1,speed=e.speed||60}={}) {
  const n=brain(e);
  if(!enabled(e,'melee')){n.phase='idle';if(valid(g,e,p)&&distance(e,p)>range)move(g,e,p,dt,speed);return;}
  if(n.phase==='windup') {
    if(n.timer<=0){if(damageDebug.enemy)traceCircle(g,'enemy',e.x,e.y,range,'Night creature melee',e);if(valid(g,e,p)&&p.id===n.targetId&&distance(e,p)<=range&&visible(g,e,p))damage(g,p,e,e.damage||10);n.phase='recover';n.timer=recovery;}
    return;
  }
  if(n.phase==='recover'){if(n.timer<=0)n.phase='idle';return;}
  if(!valid(g,e,p))return;
  if(distance(e,p)<=range&&visible(g,e,p))windup(g,e,p,warning);
  else move(g,e,p,dt,speed);
}
function shoot(g,e,p,kind,speed,range) {
  if(!visible(g,e,p))return;
  const d=distance(e,p)||1;
  state(g).shots.push({kind,x:e.x,y:e.y,vx:(p.x-e.x)/d*speed,vy:(p.y-e.y)/d*speed,
    room:e.room||null,ownerId:e.id,enemyDamageScene:hostileDamageScene(g,e),damage:e.damage||7,remaining:range,life:range/speed});
  emitNoise(g,e,kind,kind==='rifle'?650:120);
  if(kind==='rifle')g.onSound?.('rifle',e);
  brain(e).fire=.2;
}
function completeHunter(g,e,status) {
  const n=brain(e);if(n.objective.status!=='active')return;
  n.objective.status=status;
  const result={enemyId:e.id,status,elapsed:n.objective.elapsed};state(g).objectives.push(result);
  state(g).shots=state(g).shots.filter(s=>s.ownerId!==e.id);
  state(g).traps=state(g).traps.filter(t=>t.ownerId!==e.id);
  if(status==='survived'){
    n.phase='departing';n.fire=0;n.aim=null;n.departureTime=0;
    Object.assign(e,{attack:0,state:'idle',faction:'neutral',aggro:false});
    g.message?.('The Hunter: “Good sport.”');
    defeatTrialMember(g,e);
  }
  g.onHunterObjective?.({...result});
}
function departHunter(g,e,dt){
  const n=e.night;
  n.departureTime=(n.departureTime||0)+dt;
  if(n.departureTime>=4){e.escaped=true;return;}
  if(n.departureTime<.75)return;
  const players=(g.players||[]).filter(p=>p.hp>0&&sameRoom(e,p));
  const target=players.reduce((best,p)=>!best||distance(p,e)<distance(best,e)?p:best,null);
  if(!n.departureDirection){
    const x=e.x-(target?.x??e.x-1),y=e.y-(target?.y??e.y),length=Math.hypot(x,y)||1;
    n.departureDirection={x:x/length||(!y?1:0),y:y/length};
  }
  const {x,y}=n.departureDirection;
  for(const angle of [0,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2]){
    const dx=x*Math.cos(angle)-y*Math.sin(angle),dy=x*Math.sin(angle)+y*Math.cos(angle);
    const beforeX=e.x,beforeY=e.y;
    g.moveActor(e,dx*144*dt,dy*144*dt);
    if(e.x!==beforeX||e.y!==beforeY){
      Object.assign(e,{faceX:dx,faceY:dy,moving:true,state:'flee',movementGait:'run'});
      break;
    }
  }
  if(n.departureTime>=1.75&&players.every(p=>distance(e,p)>520))e.escaped=true;
}
function hunter(g,e,p,dt) {
  equipHunter(e);
  const n=brain(e);n.objective??={elapsed:0,status:'active'};
  if(n.objective.status!=='active')return;
  if(e.hp<=0){completeHunter(g,e,'killed');return;}
  n.retreatCooldown=Math.max(0,(n.retreatCooldown||0)-dt);
  n.trapTimer=(n.trapTimer??4)-dt;
  if(n.trapTimer<=0){
    if(!g.projectileBlocked(e.x,e.y,8))state(g).traps.push({x:e.x,y:e.y,room:e.room||null,ownerId:e.id,enemyDamageScene:hostileDamageScene(g,e),life:18,arm:1,damage:8});
    n.trapTimer=7;
  }
  if(n.phase==='aim'){
    // Same ballistics as the player's rifle; the longer locked aim is the dodge window.
    if(n.timer<=0){if(valid(g,e,p))shoot(g,e,n.aim,'rifle',items.ITEMS.rifle.shot.speed,items.ITEMS.rifle.shot.range);n.phase=n.fire>0?'fire':'recover';n.timer=items.ITEMS.rifle.shot.cooldown;}
    return;
  }
  if(n.phase==='dash'){
    if(n.timer>0&&n.retreat){let remaining=300*Math.min(dt,n.timer);while(remaining>0){const step=Math.min(5,remaining),moved=g.moveActor(e,n.retreat.x*step,n.retreat.y*step);remaining-=step;if(moved<step*.3){n.timer=0;break;}e.moving=true;}e.state='dash';return;}
    if(valid(g,e,p))shoot(g,e,p,'rifle',items.ITEMS.rifle.shot.speed,items.ITEMS.rifle.shot.range);
    n.phase=n.fire>0?'fire':'recover';n.timer=items.ITEMS.rifle.shot.cooldown;e.state='recover';return;
  }
  if(n.phase==='fire'){if(n.fire>0)return;n.phase='recover';}
  if(n.phase==='recover'){if(n.timer<=0)n.phase='idle';}
  if(!valid(g,e,p))return;
  const d=distance(e,p)||1;
  if(n.phase==='idle'&&d<145&&n.retreatCooldown<=0&&enabled(e,'hunt')&&requestEnemyGroupTurn(g,e,p,{flightSpeed:600})){
    face(e,p);n.retreat={x:-e.faceX,y:-e.faceY};n.phase='dash';n.timer=.35;n.retreatCooldown=8;e.state='dash';return;
  }
  if(d<180&&enabled(e,'hunt')){face(e,p);g.moveActor(e,-e.faceX*(e.speed||68)*dt,-e.faceY*(e.speed||68)*dt);}
  else if(d>400||!visible(g,e,p))move(g,e,p,dt);
  if(n.phase==='idle'&&d<=items.ITEMS.rifle.shot.range&&visible(g,e,p))windup(g,e,p,1.15,'aim');
}

function stepNightEnemy(g,e,target,dt,werewolfStrike) {
  if(!kinds.has(e.kind))return false;
  if(!active(g,dt))return true;
  if(e.state==='stampede'&&!e.aggro)return true; // Hazard system owns peaceful runners.
  const n=brain(e);e.moving=false;
  if(e.kind==='hunter'&&n.objective?.status==='survived')return true;
  if(e.kind==='squashling'){if(e.pumpkinAwaken>0){e.pumpkinAwaken=Math.max(0,e.pumpkinAwaken-dt);e.animationAction='awaken';e.animationProgress=1-e.pumpkinAwaken/.85;return true;}e.animationAction=null;delete e.animationProgress;}
  if(e.state==='snared') {e.timer-=dt;if(e.timer<=0)e.hp=0;if(e.hp<=0&&e.kind==='hunter'){n.objective??={elapsed:0,status:'active'};completeHunter(g,e,'killed');}return true;}
  const trap=(g.traps||[]).find(t=>t.life>0&&sameRoom(e,t)&&distance(e,t)<30&&visible(g,e,t));
  if(trap&&e.hp>0){
    if(trap.variant==='slow'){applyTimedStatus(e,'rooted',.5);g.moveActor(e,(trap.x-e.x)*dt*.1,(trap.y-e.y)*dt*.1);return true;}
    trap.life=0;
    if(n.captiveId!=null)release(e);
    if(trap.variant==='interrupt'){n.phase='recover';n.timer=1.8;n.cooldown=1.8;n.interrupted=1.8;e.state='recover';}
    else {e.state='snared';e.timer=rules.captureTime*(trap.capture||1);}
    return true;
  }
  n.timer-=dt;n.cooldown=Math.max(0,n.cooldown-dt);
  n.fire=Math.max(0,(n.fire||0)-dt);
    if(e.hp>0&&(e.frozen>0||e.stun>0)){
      if(e.kind==='forest_fox'||e.kind==='fox'){n.phase='recover';n.timer=n.duration=1.05;n.struck=true;}
      if(e.kind==='scorpion_boss')scorpionRecover(e,1.05);
      if(e.kind==='burrower'&&['emerge','biteWindup','bite'].includes(n.phase)){n.biteAfterEmerge=false;burrowerPhase(e,'recover',.8);}
      return true;
    }
  if(n.interrupted>0){n.interrupted=Math.max(0,n.interrupted-dt);if(n.interrupted===0)n.phase='idle';return true;}
  if(e.kind==='hunter') {hunter(g,e,target,dt);return true;}
  if(e.hp<=0){if(n.captiveId!=null)release(e);return true;}
  let p=valid(g,e,target)?target:null;
  if(e.kind==='werewolf'){
    const enraged=e.hp<e.maxHp*.35;
    if(!n.awoke){n.awoke=true;n.phase='howl';n.timer=n.duration=.9;return true;}
    if(n.phase==='howl'){if(n.timer<=0)n.phase='idle';return true;}
    if(n.phase==='windup'){
      if(!p||p.id!==n.targetId){n.phase='recover';n.timer=1;e.jumpHeight=0;return true;}
      if(n.timer<=0){n.phase='pounce';n.timer=n.duration=.42;}return true;
    }
    if(n.phase==='pounce'){
      if(n.aim)move(g,e,n.aim,dt,225);e.jumpHeight=Math.max(0,Math.sin((1-n.timer/.42)*Math.PI)*12);
      if(damageDebug.enemy)traceCircle(g,'enemy',e.x,e.y,38,'Werewolf pounce',e,'sample');
      if(p&&distance(e,p)<38&&(werewolfStrike?visible(g,e,p)&&werewolfStrike(p,e,e.damage||17):damage(g,p,e,e.damage||17))){
        n.phase='recover';n.timer=n.duration=1.2;e.jumpHeight=0;
      }
      else if(n.timer<=0){n.phase='recover';n.timer=n.duration=1.2;e.jumpHeight=0;}return true;
    }
    if(n.phase==='recover'){if(n.timer<=0)n.phase='idle';return true;}
    if(p&&enabled(e,'melee')&&distance(e,p)<150&&visible(g,e,p))windup(g,e,p,enraged?.55:.8);
    else if(p)move(g,e,p,dt,enraged?105:85);return true;
  }
  if(e.kind==='scorpion_boss'){
    e.boss=true;const enraged=e.hp<e.maxHp*.5;
    if(n.phase==='windup'){
      if(!p||p.id!==n.targetId){scorpionRecover(e,1);return true;}
      if(n.timer<=0){
        if(n.strike==='jump'){
          n.phase='jump';n.timer=n.duration=.54;n.travel=Math.min(108,Math.max(0,distance(e,n.aim)-35));e.state='jump';e.attack=0;return true;
        }
        scorpionContact(g,e,n,damage,valid,visible,enraged);
        n.phase='strike_hold';n.timer=n.duration=n.strike==='sting'?.42:.22;e.state='attack';e.attack=n.duration;
      }return true;
    }
    if(n.phase==='strike_hold'){
      if(n.timer>0)return true;
      if(n.strike==='sting'||!p||p.id!==n.targetId){scorpionRecover(e,enraged?.85:1.25);return true;}
      n.chainStep=(n.chainStep||1)+1;n.strike=n.chainStep>=4?'sting':'pincer';face(e,p);n.aim={x:p.x,y:p.y,room:p.room||null};n.phase='windup';n.timer=n.duration=n.strike==='sting'?(enraged?.85:1.05):.43;e.state='windup';e.attack=n.duration;return true;
    }
    if(n.phase==='jump'){
      let remain=Math.min(n.travel||0,200*dt);while(remain>0){const step=Math.min(6,remain),moved=g.moveActor(e,e.faceX*step,e.faceY*step);remain-=step;n.travel-=step;if(moved<step*.55){n.travel=0;break;}}
      if(n.timer<=0){n.phase='land';n.timer=n.duration=.28;e.state='land';for(const q of g.players||[])if(valid(g,e,q)&&visible(g,e,q)&&(q.jumpHeight||0)<16&&distance(e,q)<56)damage(g,q,e,Math.round((e.damage||24)*.85));g.effects?.push({x:e.x,y:e.y,radius:29,color:'#cdb07c',life:.30});}return true;
    }
    if(n.phase==='land'){if(n.timer<=0)scorpionRecover(e,1);return true;}
    if(n.phase==='recover'){if(n.timer<=0){n.phase='idle';e.state='hunt';}else return true;}
    n.leapCooldown=Math.max(0,(n.leapCooldown||0)-dt);
    if(p&&enabled(e,'melee')&&visible(g,e,p)){
      const d=distance(e,p);
      if(d>92&&d<166&&n.leapCooldown<=0){if(scorpionBossStart(g,e,p,'jump'))return true;}
      if(d<74){if(scorpionBossStart(g,e,p,'combo'))return true;}
    }
    if(p){const speed=distance(e,p)>115?(enraged?76:65):(enraged?54:42);e.movementGait=speed>=65?'run':'walk';move(g,e,p,dt,speed);}return true;
  }
  if(e.kind==='carrion_pack') {
    p=(g.players||[]).filter(q=>!q.room&&!trainOutsideCombatBlocked(g,e,q)&&sameRoom(e,q)).sort((a,b)=>
      (a.hp/Math.max(1,a.maxHp||100))-(b.hp/Math.max(1,b.maxHp||100))||distance(e,a)-distance(e,b))[0];
    n.targetId=p?.id;
    if(p?.hp<=0){
      n.preyId=p.id;
      const rescuer=(g.players||[]).filter(q=>valid(g,e,q)&&distance(q,p)<140&&visible(g,e,q)).sort((a,b)=>distance(e,a)-distance(e,b))[0];
      if(rescuer){p=rescuer;n.targetId=p.id;}
      else {if(distance(e,p)>48)move(g,e,p,dt);return true;}
    }
    melee(g,e,p,dt);return true;
  }
  if(e.kind==='carnivorous_flower'||e.kind==='mimic_vine') {
    if(isHouseTendrilPlant(e)){tickHousePlantTendrils(g,e,dt);n.phase=e.houseVines?.some(v=>v.phase==='holding')?'holding':'idle';n.lastHp=e.hp;return true;}
    if(!enabled(e,'melee')){if(n.captiveId!=null||n.phase==='grab')release(e);n.lastHp=e.hp;return true;}
    if(n.phase==='recover'&&n.cooldown<=0)n.phase='idle';
    if(n.captiveId!=null){
      const captive=(g.players||[]).find(q=>q.id===n.captiveId);
      if(e.hp<n.lastHp||!valid(g,e,captive)||!visible(g,e,captive)||captive.invuln>0||n.timer<=0){release(e);}
      else {
        face(e,captive);const pull=Math.min(Math.max(0,distance(e,captive)-24),42*dt);
        g.moveActor(captive,-e.faceX*pull,-e.faceY*pull);
        if(distance(e,captive)<=28&&n.timer<2.2){damage(g,captive,e,e.damage||14);release(e);}
      }
    } else if(n.phase==='grab') {
      if(n.timer<=0){
        if(valid(g,e,p)&&p.id===n.targetId&&distance(e,p)<=115&&visible(g,e,p)&&!(p.invuln>0)&&!g.shieldBlocks?.(p,e)){
          n.captiveId=p.id;n.phase='holding';n.timer=3;
        }else release(e);
      }
    }else if(n.cooldown<=0&&p&&distance(e,p)<=105&&visible(g,e,p))windup(g,e,p,.8,'grab');
    n.lastHp=e.hp;return true;
  }
  if(e.kind==='poison_pod') {
    if(n.phase==='barbs'){
      if(n.timer<=0){if(p&&distance(e,p)<=160)shoot(g,e,n.aim,'barb',180,160);n.phase='idle';n.cooldown=2.4;}
    }else if(p&&n.cooldown<=0&&distance(e,p)<=160&&visible(g,e,p))windup(g,e,p,.75,'barbs');
    return true;
  }
  if(e.kind==='burrower')return tickBurrower(g,e,p,dt);
  if(e.kind==='night_stalker') {
    const gaitX=e.x,gaitY=e.y,previousPhase=n.phase;
    if(!enabled(e,'melee')&&['windup','pounce'].includes(n.phase)){n.phase='recover';n.timer=1.5;}
    trail(e,dt);
    n.soundTimer=(n.soundTimer||0)-dt;
    if(n.soundTimer<=0){
      const cue=n.phase==='windup'?creatureCue('lion','attack'):e.moving?'grass':{...creatureCue('panther','spawn'),gain:.08,maxDuration:.5};
      g.onSound?.(cue,e);n.soundTimer=n.phase==='windup'?1:1.7;
    }
    const noise=loudestNoise(g,e,5);
    if(noise){n.investigate={x:noise.x,y:noise.y,room:noise.room||null};n.memory=3;}
    n.memory=Math.max(0,(n.memory||0)-dt);
    if(n.phase==='pounce'){
      move(g,e,n.aim,dt,260);
      if(damageDebug.enemy)traceCircle(g,'enemy',e.x,e.y,34,'Night pounce',e,'sample');
      if(p&&distance(e,p)<34&&damage(g,p,e,e.damage||16)){n.phase='recover';n.timer=1.5;}
      else if(n.timer<=0){n.phase='recover';n.timer=1.5;}
    }else if(n.phase==='windup'){
      if(n.timer<=0){n.phase='pounce';n.timer=.38;}
    }else if(n.phase==='recover'){retreat(g,e,p,dt);if(n.timer<=0)n.phase='idle';}
    else if(lightAt(g,e)>.4){n.phase='recover';n.timer=.8;retreat(g,e,p,dt);}
    else if(enabled(e,'melee')&&p&&distance(e,p)<100&&visible(g,e,p)){windup(g,e,p,.7);g.onSound?.(creatureCue('lion','attack'),e);}
    else if(n.memory>0&&n.investigate)move(g,e,n.investigate,dt);
    else if(p&&distance(e,p)<220&&visible(g,e,p))move(g,e,p,dt,35);
    const moved=Math.hypot(e.x-gaitX,e.y-gaitY);
    e.moving=moved>.01;e.locomotionSpeed=e.moving?moved/Math.max(.001,dt):0;
    e.walking=e.moving&&e.locomotionSpeed<=65;
    if(e.moving&&previousPhase!=='pounce'&&n.phase!=='pounce')advanceNightStalkerGait(e,moved,e.locomotionSpeed);
    else if(previousPhase==='pounce'||n.phase==='pounce')e.nightStalkerGaitStep=e.step||0;
    e.opacity=nightEnemyOpacity(g,e);return true;
  }
  if(e.kind==='fox'&&e.wildlife&&!e.aggro&&e.hp>=n.lastHp){
    e.homeX??=e.x;e.homeY??=e.y;n.wanderAge=(n.wanderAge||0)-dt;
    if(n.wanderAge<=0){const angle=(g.time||0)*.37+e.id*2.4;n.wander={x:e.homeX+Math.cos(angle)*65,y:e.homeY+Math.sin(angle)*50};n.wanderAge=5;}
    if(n.wanderAge>2&&n.wander)move(g,e,n.wander,dt,26);n.lastHp=e.hp;return true;
  }
  if(e.kind==='fox'||e.kind==='forest_fox'){
    const forest=e.kind==='forest_fox',cfg=creatures[e.kind],range=e.vixenPresto?56:forest&&cfg.edited?cfg.stats.attackRange:forest?35:32;
    if(!forest){e.aggro=true;n.lastHp=e.hp;}
    n.biteCooldown=Math.max(0,(n.biteCooldown||0)-dt);
    if(!enabled(e,'melee')){n.phase='idle';if(p&&distance(e,p)>range)move(g,e,p,dt,e.speed||88);return true;}
    if(n.phase==='windup'){
      if(!p||p.id!==n.targetId){n.phase='recover';n.timer=n.duration=1.05;return true;}
      if(n.timer<=0){n.phase=n.strike==='swipe'?'swipe':'bite';n.timer=n.duration=FOX_ATTACKS[n.phase].duration;n.struck=false;if(n.phase==='bite')n.biteCooldown=FOX_BITE_COOLDOWN;}
      return true;
    }
    if(n.phase==='bite'||n.phase==='swipe'){
      const bite=n.phase==='bite';
      // Vixen Queen commits to the warned facing. Collision still gates the lunge.
      if(e.vixenPresto&&bite&&n.timer>n.duration-.32&&n.aim){const ahead=(n.aim.x-e.x)*e.faceX+(n.aim.y-e.y)*e.faceY;const step=Math.min(190*dt,Math.max(0,ahead-24));g.moveActor(e,e.faceX*step,e.faceY*step);}
      const contact=FOX_ATTACKS[n.phase].contact,cosine=bite?.45:.15;
      if(!n.struck&&n.timer<=n.duration*(1-contact)){n.struck=true;
        if(damageDebug.enemy)traceCone(g,'enemy',e.x,e.y,range,e.faceX,e.faceY,cosine,bite?'Fox bite':'Fox paw swipe',e);
        if(p&&p.id===n.targetId&&distance(e,p)<=range){const dx=p.x-e.x,dy=p.y-e.y,len=Math.hypot(dx,dy)||1;
          if((dx*e.faceX+dy*e.faceY)/len>cosine)damage(g,p,e,bite?(e.damage||10):Math.max(1,Math.round((e.damage||10)*.78)));
        }
      }
      if(n.timer<=0){n.phase='recover';n.timer=n.duration=e.vixenPresto?(e.hp<e.maxHp*.5?.85:1.4):bite?(forest&&cfg.edited?cfg.stats.recovery:1.05):.48;}
      return true;
    }
    if(n.phase==='recover'){if(n.timer<=0)n.phase='idle';return true;}
    if(p){
      const strike=(n.biteCooldown<=0)?'bite':'swipe';
      if(distance(e,p)<=(e.vixenPresto&&strike==='bite'?100:range)&&visible(g,e,p)){
        windup(g,e,p,e.vixenPresto?.85:forest&&cfg.edited?cfg.stats.windup:strike==='bite'?.5:.27);
        if(n.phase==='windup')n.strike=strike;
      }else move(g,e,p,dt,e.speed||88);
    }
    return true;
  }
  if(e.kind==='squashling'){melee(g,e,p,dt,{range:58,warning:.7,recovery:1.1,speed:48});return true;}
  // Wildlife stays passive until provoked; zebra flees and pelican swoops.
  if(!e.aggro&&e.hp>=n.lastHp){n.lastHp=e.hp;return true;}
  e.aggro=true;n.lastHp=e.hp;
  if(e.kind==='zebra'&&p&&enabled(e,'hunt')){face(e,p);g.moveActor(e,-e.faceX*(e.speed||110)*dt,-e.faceY*(e.speed||110)*dt);}
  else melee(g,e,p,dt,{range:e.kind==='elephant'?60:38,warning:e.kind==='elephant'?.9:.6});
  return true;
}

// Match night-rigs.mjs's state selector without overriding death/hit clips.
export function tickNightEnemy(g,e,target,dt,werewolfStrike) {
  if(tickProvokedFauna(g,e,target,dt))return true;
  const vixen=e.vixenPresto&&e.kind==='forest_fox'&&active(g,dt);
  const oldX=e.x,oldY=e.y;
  if(vixen){
   normalizeVixenQueenActor(e,{resetMotion:true});
   // The boss AI owns locomotion, not an old idle/editor/roaming override.
   if(!e.controlledBy&&!e.hunterPet){delete e.animationAction;delete e.animationProgress;delete e.poseTime;delete e.playerFrame;}
  }
  const handled=stepNightEnemy(g,e,target,dt,werewolfStrike);
  if(e.kind==='scorpion_boss'&&handled){tickScorpionGaitIdle(g,e,dt);tickScorpionVenom(g,e,dt);}
  if(vixen&&handled){
   const n=e.night,travel=Math.hypot(e.x-oldX,e.y-oldY);
   // Ground collision and hit radius remain unchanged. This is an authored
   // render-only arc synchronized to the existing committed bite lunge.
   if(e.hp>0&&!e.stun&&!e.frozen&&!e.sleeping&&e.state!=='snared'&&n?.phase==='bite'){
    const elapsed=n.duration-n.timer;
    if(Number.isFinite(elapsed)&&elapsed>=0&&elapsed<.4){
     e.vixenLeapProgress=elapsed/.4;e.vixenLeapLift=24*Math.sin(Math.PI*e.vixenLeapProgress);e.vixenLeapAt=g.time;
    }
   }
   if(e.moving&&travel>.01)e.movementGait=travel/dt>=70?'run':'walk';
   else delete e.movementGait;
  }
  if(e.kind==='hunter'&&e.night?.phase==='departing')return handled;
  if(!handled||!active(g,dt)||e.state==='snared'||(e.state==='stampede'&&!e.aggro)||e.hp<=0||!e.night)return handled;
  const n=e.night;
  if(e.kind==='night_stalker'&&e.moving){n.footTimer=(n.footTimer||0)-dt;if(n.footTimer<=0){g.onSound?.(g.house?'wood':'grass',e);n.footTimer=.42;}}
  e.underground=e.kind==='burrower'&&n.phase==='burrow';
  if(e.kind==='burrower'){e.underground=n.phase==='burrow';e.state=n.phase==='burrow'?'underground':n.phase==='emerge'||n.phase==='biteWindup'?'windup':n.phase==='bite'?'attack':n.phase==='recover'?'recover':e.moving?'hunt':'idle';e.timer=n.timer;return handled;}
  e.state=n.fire>0?'fire':({aim:'windup',grab:'windup',barbs:'windup',emerge:'windup',
    holding:'swallow',pounce:'charge',burrow:'underground',exposed:'bite',
      windup:'windup',bite:'attack',swipe:'attack',recover:'recover'})[n.phase]||(e.moving?'hunt':'idle');
  e.motionDuration=n.phase==='aim'?1.15:n.phase==='emerge'?.85:n.phase==='grab'?.8:.7;
  // Core decrements attack/flash/cooldown before dispatch; the AI owns only night timers.
  e.timer=n.timer;
  return handled;
}

/** Swept, four-pixel projectile steps check both walls and actors (no tunnelling). */
export function tickNightEnemyHazards(g,dt) {
  if(!active(g,dt))return;
  const s=state(g);
  for(const e of g.enemies||[]) {
    if(e.kind==='scorpion_boss'){tickScorpionGaitIdle(g,e,dt);tickScorpionVenom(g,e,dt);}
    if(e.kind==='hunter'){
      const n=brain(e);n.objective??={elapsed:0,status:'active'};
      if(e.hp<=0)completeHunter(g,e,'killed');
      else if(n.objective.status==='survived')departHunter(g,e,dt);
      else if(n.objective.status==='active'&&(g.players||[]).some(p=>p.hp>0&&!p.room)){
        n.objective.elapsed=Math.min(120,n.objective.elapsed+dt);
        if(n.objective.elapsed>=120)completeHunter(g,e,'survived');
      }
    }
    if(e.night?.captiveId!=null&&e.hp<=0)release(e);
  }
  for(const b of s.shots){
    if(b.enemyDamageScene&&b.enemyDamageScene!==expeditionSceneFor(g))continue;
    const speed=Math.hypot(b.vx,b.vy),travel=Math.min(b.remaining,speed*Math.min(dt,b.life));
    const steps=Math.max(1,Math.ceil(travel/4));
    for(let i=0;i<steps&&b.life>0;i++){
      const x=b.x+b.vx/(speed||1)*travel/steps,y=b.y+b.vy/(speed||1)*travel/steps;
      if(g.projectileBlocked(x,y,3)){b.life=0;break;}
      b.x=x;b.y=y;b.remaining-=travel/steps;
      if(damageDebug.enemy)traceCircle(g,'enemy',b.x,b.y,14,'Night projectile',b,'sample');
      for(const p of g.players||[])if(valid(g,b,p)&&distance(b,p)<14&&visible(g,b,p)){
        if(damage(g,p,b,b.damage)&&b.kind==='barb'){
          const resist=Math.max(0,1-stat(p,'poisonResist'));
          applyPoison(p,4*resist,2,hostileDamageScene(g,b));
        }
        b.life=0;break;
      }
    }
    b.life-=dt;
  }
  s.shots=s.shots.filter(b=>b.life>0&&b.remaining>1e-8);
  for(const t of s.traps){
    if(t.enemyDamageScene&&t.enemyDamageScene!==expeditionSceneFor(g))continue;
    t.life-=dt;t.arm-=dt;if(t.life<=0||t.arm>0)continue;
    if(damageDebug.enemy)traceCircle(g,'enemy',t.x,t.y,20,'Night trap',t,'sample');
    for(const p of g.players||[])if(valid(g,t,p)&&distance(t,p)<20&&visible(g,t,p)){
      if(damage(g,p,t,t.damage)){applyTimedStatus(p,'stun',.8);t.life=0;break;}
    }
  }
  s.traps=s.traps.filter(t=>t.life>0);
}
export const tickHunterProjectilesAndTraps = tickNightEnemyHazards;
export const tickNightEnemies = tickNightEnemyHazards;
export function startNightEvent(g,event,group=[]) {
  if(!kinds.has(event.kind))return false;
  state(g);
  for(const e of group){const n=brain(e);if(e.kind==='hunter'){equipHunter(e);n.objective??={elapsed:0,status:'active'};}}
  return true;
}

export function hitNightEnemyVines(g,attacker,damageAmount,reach=60) {
  if(!(damageAmount>0)||attacker.hp<=0||attacker.room||g.paused)return 0;
  let rescued=0;
  for(const e of g.enemies||[]){
    if(e.night?.captiveId==null||!sameRoom(e,attacker))continue;
    const p=(g.players||[]).find(q=>q.id===e.night.captiveId);if(!p)continue;
    const dx=p.x-e.x,dy=p.y-e.y,l=dx*dx+dy*dy;
    const t=l?Math.max(0,Math.min(1,((attacker.x-e.x)*dx+(attacker.y-e.y)*dy)/l)):0;
    const point={x:e.x+dx*t,y:e.y+dy*t,room:e.room};
    if(distance(attacker,point)<=reach&&visible(g,attacker,point)&&visible(g,e,p)) {release(e);rescued++;}
  }
  return rescued;
}
export function nightEnemyOpacity(g,e) {
  if(e.kind==='mimic_vine'&&e.hp>0&&!(e.flash>0)&&!(e.hit>0)&&(!e.night||e.night.phase==='idle'))return .15;
  // Only the native dirt mound is painted below ground; it must remain visible.
  if(e.kind==='burrower')return 1;
  if(e.kind!=='night_stalker')return 1;
  const light=lightAt(g,e);
  return ['windup','pounce','recover'].includes(e.night?.phase)||e.flash>0?1:light<.35?.09:.8;
}
export function drawNightEnemyEffects(ctx,g) {
  drawProvokedFaunaTells(ctx,g);
  ctx.save();
  for(const e of g.enemies||[]){
    if(e.hp<=0||e.room)continue;if(e.kind==='scorpion_boss')drawScorpionVenom(ctx,e);const n=e.night;if(!n)continue;
    if(e.kind==='hunter'&&n.phase==='departing'&&n.departureTime<1.6){
      const text='Good sport.',y=e.y-51;
      ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.lineWidth=3;
      ctx.strokeStyle='#181c19';ctx.strokeText(text,e.x,y);
      ctx.fillStyle='#ffe3a8';ctx.fillText(text,e.x,y);
    }
    // Werewolf windup already uses the authored pounce pose. Its explicit
    // target line and yellow outline are diagnostic opt-in, not normal art.
    const showAttackGuide=e.kind!=='werewolf'||damageDebug.enemy;
    if(showAttackGuide&&n.phase==='windup'&&n.aim&&(e.vixenPresto||['werewolf','scorpion_boss'].includes(e.kind))){
      ctx.strokeStyle=e.kind==='scorpion_boss'&&n.strike==='sting'?'#c2d475':'#e9ad7e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(n.aim.x,n.aim.y);ctx.stroke();
      ctx.beginPath();ctx.arc(n.aim.x,n.aim.y,e.kind==='scorpion_boss'?34:22,0,Math.PI*2);ctx.stroke();
    }
    for(const [i,t] of (n.trail||[]).entries()){if(e.kind==='burrower')drawBurrowerDirtTrail(ctx,t,i);else{ctx.fillStyle=`rgba(195,177,133,${Math.max(0,t.life/2)})`;ctx.fillRect(t.x-2,t.y-2,4,3);}}
    if(e.kind==='burrower'&&(n.phase==='biteWindup'||n.phase==='emerge'&&n.biteAfterEmerge)){
      const angle=Math.atan2(n.lockedY??0,n.lockedX??1),half=Math.acos(BURROWER_MOTION.arc);ctx.strokeStyle='#d4ac63';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.arc(e.x,e.y,BURROWER_MOTION.reach,angle-half,angle+half);ctx.closePath();ctx.stroke();
    }
    if(e.kind!=='burrower'&&showAttackGuide&&['windup','emerge','grab','barbs','aim'].includes(n.phase)){
      ctx.strokeStyle=n.phase==='aim'?'#ff6156':'#efcf78';ctx.lineWidth=2;ctx.beginPath();
      if(n.phase==='aim'&&n.aim){ctx.moveTo(e.x,e.y);ctx.lineTo(n.aim.x,n.aim.y);}
      else ctx.arc(e.x,e.y,n.phase==='emerge'?48:24,0,Math.PI*2);
      ctx.stroke();
    }
    const p=(g.players||[]).find(q=>q.id===n.captiveId);
    if(p&&visible(g,e,p)){ctx.strokeStyle='#91b64a';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(p.x,p.y);ctx.stroke();}
  }
  for(const t of g.nightEnemies?.traps||[]){if(t.room)continue;ctx.strokeStyle=t.arm>0?'#eac87b':'#cf765c';ctx.strokeRect(t.x-9,t.y-9,18,18);}
  for(const b of g.nightEnemies?.shots||[]){if(b.room)continue;ctx.fillStyle=b.kind==='barb'?'#a9e55e':'#ffe6a1';ctx.fillRect(b.x-2,b.y-2,4,4);}
  ctx.restore();
}
