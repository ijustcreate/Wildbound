import {boardDisplacementProtected} from './board-displacement-tutorial.mjs';
import {trainOutsideCombatBlocked} from './train-combat-shelter.mjs';
import {crowdGrid} from './crowd-grid.mjs';
// Awareness is transient, not an actor reference in a saved or streamed world.
// Native target filters and leash remain authoritative; an alert uses the
// same bounded retaliation mechanism as a direct hit.
export const ALERT_DURATION=.5, GROUP_ALERT_RADIUS=260, QUIET=2.5;
const state=new WeakMap(), visualGroups=new WeakMap(), intelligent=new Set(['shore_goblin','bullywug','wolf']);
const valid=e=>e&&e.hp>0&&!['spider_egg','bee_hive','vine','carnivorous_flower'].includes(e.kind)&&!e.practiceTarget&&!e.wildlife&&!e.pet&&!e.hunterPet&&e.ownerKey==null&&e.allyOwner==null&&e.controlledBy==null&&!['ally','neutral'].includes(e.faction)&&!e.unattackable;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const sameLayer=(a,b)=>(a.room??null)===(b.room??null)&&(a.redwoodTier||0)===(b.redwoodTier||0)&&Math.abs((a.groundHeight||a.trainGround||0)-(b.groundHeight||b.trainGround||0))<24;
const alliedKind=(a,b)=>a.kind===b.kind||(['shore_goblin','bullywug'].includes(a.kind)&&['shore_goblin','bullywug'].includes(b.kind));
function sameGroup(a,b){if(!alliedKind(a,b))return false;if(a.merlockCamp||b.merlockCamp)return !!a.merlockCamp&&a.merlockCamp===b.merlockCamp;return a.group!=null&&a.group===b.group;}
function livePlayer(g,p){return p&&!boardDisplacementProtected(p)&&g.players?.includes(p)&&p.hp>0&&!p.room&&!p.disconnected&&!p.lobbyDisconnected&&!p.spectator&&!p.unavailable&&p.fate!=='ghost'&&!p.underBridge&&!p.underWildIce&&!p.quicksandUnder&&!(p.swimming&&p.diveDepth>.12);}
// Simultaneous independent detection by dumb groups need not plaster the
// screen with identical icons. This gate suppresses visuals ONLY; it never
// shares threat, extends a target or wakes a group member.
function groupMark(g,e,now){
 const group=e.merlockCamp??e.group;if(group==null)return now+ALERT_DURATION;
 const key=[e.room??'',e.redwoodTier||0,(['shore_goblin','bullywug'].includes(e.kind)?'shore':e.kind),group].join(':');
 let map=visualGroups.get(g);if(!map){map=new Map();visualGroups.set(g,map);}
 const last=map.get(key);
 if(last&&now<last.until&&distance(e,last)<=GROUP_ALERT_RADIUS)return -1;
 if(map.size>=128)map.delete(map.keys().next().value);
 map.set(key,{x:e.x,y:e.y,until:now+QUIET});return now+ALERT_DURATION;
}
function begin(g,e,target){
 const now=g.time||0,previous=state.get(e);
 if(previous?.world===g&&now<previous.alertedUntil){previous.alertedUntil=now+QUIET;return false;}
 const record={world:g,markedUntil:groupMark(g,e,now),alertedUntil:now+QUIET};state.set(e,record);
 if(!intelligent.has(e.kind)||e.group==null&&!e.merlockCamp)return true;
 // Use the combat pass's existing grid if loaded. A hit outside combat only
 // performs one bounded local selection, not a per-frame all-actor scan.
 let count=0;
 for(const q of crowdGrid(g)?.near(e,GROUP_ALERT_RADIUS,false)||g.enemies||[]){
  if(q===e||!valid(q)||!sameLayer(q,e)||!sameGroup(e,q)||distance(q,e)>GROUP_ALERT_RADIUS||distance(q,target)>390)continue;
  const old=state.get(q);
  state.set(q,{world:g,markedUntil:old?.world===g?old.markedUntil:-1,alertedUntil:now+QUIET});
  // Existing player-side targeting will re-check water, invisibility, safe
  // zones, pursuit distance and current room. No forced movement or extra hit.
  if((q.wildSpawnKey||q.wildMountain)&&(!q.wildRetaliation||q.wildRetaliation.until<=now)){
   q.wildRetaliation={owner:target.id,until:now+6};
   delete q.returningToWildSpawn;
  }
  if(++count>=10)break;
 }
 return true;
}
export function observeEnemyAggro(g,e,targets,detection=190){
 if(!valid(e)||!targets?.length)return false;
 const wild=!!(e.wildSpawnKey||e.wildMountain);
 let near=null,limit=wild?Infinity:Math.min(600,Math.max(1,detection||190));
 for(const p of targets){if(!livePlayer(g,p)||trainOutsideCombatBlocked(g,e,p)||!sameLayer(e,p))continue;const d=distance(e,p);if(d<limit){limit=d;near=p;}}
 return !!near&&begin(g,e,near);
}
export function enemyStruckAlert(g,e,source){return valid(e)&&livePlayer(g,source)&&!trainOutsideCombatBlocked(g,e,source)&&sameLayer(e,source)&&begin(g,e,source);}
export function enemyAlertVisible(g,e){const a=state.get(e);return valid(e)&&a?.world===g&&(g.time||0)<a.markedUntil;}
export function drawEnemyAwareness(c,g,e,size=32){
 if(!enemyAlertVisible(g,e))return false;
 const record=state.get(e),remaining=record.markedUntil-(g.time||0);
 const x=Math.round(e.x),y=Math.round(e.y-size-22-(e.jumpHeight||e.groundHeight||0)-(e.impFlightHeight||e.succubusFlightHeight||0)-Math.max(0,(.5-remaining)*5));
 c.save();c.globalAlpha*=Math.min(1,remaining/.09);
 c.fillStyle='#342422';c.fillRect(x-2,y-1,5,8);c.fillRect(x-2,y+8,5,4);
 c.fillStyle='#ffcf62';c.fillRect(x-1,y,3,5);c.fillRect(x-1,y+8,3,2);
 c.fillStyle='#fff5bc';c.fillRect(x-1,y,1,4);c.restore();return true;
}
