import {ITEMS,itemKind,stat} from './items.mjs';
import {mitigatedHit} from './combat-fairness.mjs';
import {clearShot} from './navigation.mjs';
import {clearSwordPolish} from './sword-charge-state.mjs';
import {ARENA_BAR_SERVICE,ARENA_RING,ARENA_DECK_HEIGHT,arenaFloorHeight,onArenaRing,inDiagonArena,diagonArenaBlocked} from './diagon-arena-layout.mjs';
import {arenaPracticePose} from './diagon-arena-practice.mjs';
import {ARENA_DRINK_ITEMS,CHAMPION_DRINK,CHAMPION_DRINK_SECONDS} from './arena-drink-state.mjs';
import {LEAGUE_FIGHTERS,LEAGUE_RULES,LEAGUE_ROSTER_IDS,LEAGUE_ADAPT_MIN,LEAGUE_ADAPT_MAX,leagueTuning} from './diagon-arena-league-data.mjs';
import {arenaLeagueNearestClear,leagueWalk} from './diagon-arena-league-nav.mjs';
const runtime=new WeakMap(),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),clock=g=>g.trainTest?.time??g.time;
const playerKey=p=>String(p.profileId??p.characterId??'local:'+p.id);
const nowMatch=g=>runtime.get(g.trainTest?.arena)?.match??null;
export const arenaLeagueMatch=nowMatch;
export function leagueLedger(p){
 const owner=playerKey(p),field=p.field??={};let ledger=field.arenaLeague;
 if(!ledger||ledger.owner!==owner||typeof ledger.fighters!=='object'||!ledger.fighters){ledger={version:1,owner,fighters:{},wins:0,sequence:0,respect:false,pending:null};field.arenaLeague=ledger;}
 ledger.wins=clamp(Math.floor(Number(ledger.wins)||0),0,Number.MAX_SAFE_INTEGER-2);
 ledger.sequence=clamp(Math.floor(Number(ledger.sequence)||0),0,Number.MAX_SAFE_INTEGER-2);
 return ledger;
}
export function leagueFighterRecord(p,id){
 const d=leagueLedger(p),v=d.fighters[id]??={rating:0,defeated:false,blocked:false};
 v.rating=clamp(Math.round(Number(v.rating)||0),LEAGUE_ADAPT_MIN,LEAGUE_ADAPT_MAX);
 v.defeated=v.defeated===true;v.blocked=v.blocked===true;return v;
}
const getRecord=(p,id)=>leagueLedger(p).fighters[id]||{rating:0,defeated:false,blocked:false};
export const leagueProgress=p=>{const d=leagueLedger(p),count=LEAGUE_ROSTER_IDS.filter(id=>d.fighters[id]?.defeated===true).length;return {count,total:LEAGUE_ROSTER_IDS.length,respect:count===LEAGUE_ROSTER_IDS.length};};
const cleanCombat=p=>{clearSwordPolish(p);p.attack=0;p.charge=0;p.bowAiming=false;p.swordChargeAim=false;p.blocking=false;p.holdingPosition=false;for(const k of ['queuedAttack','swordStrike','swordFacing','swordDash','attackClip'])delete p[k];};
const shots=['spells','arrows','boomerangs','rifleShots','fireballs','traps','poisonShots','succubusKisses','impBombs','impFireCircles'];
function removeBoutShots(g,match){for(const k of shots)if(Array.isArray(g[k]))g[k]=g[k].filter(s=>s.arenaLeagueBout!==match.token&&s.owner!==match.ownerId&&s.ownerId!==match.ownerId);}
function participant(g,m){return g.players.find(p=>p.id===m.ownerId&&playerKey(p)===m.ownerKey)||null;}
function syncGate(g,m){if(!g.trainTest?.arena)return;if(m)g.trainTest.arena.leagueGate={phase:m.phase,ownerId:m.ownerId,token:m.token};else delete g.trainTest.arena.leagueGate;}
function determineRecovery(g,a){
 const rec=g.trainTest?.arenaLeagueRecoveries?.[a.id];if(!rec)return null;
 const now=clock(g),start=Number.isFinite(rec.start)?rec.start:null;
 if(start!==null&&now>=start+60){a.hp=a.maxHp=LEAGUE_FIGHTERS[a.id].hp;delete g.trainTest.arenaLeagueRecoveries[a.id];a.recovery=null;return null;}
 a.maxHp=Math.max(1,Number(rec.max)||LEAGUE_FIGHTERS[a.id].hp);
 a.hp=clamp(Number(rec.hp)||a.maxHp*.25,1,a.maxHp);
 if(start!==null)a.hp=Math.min(a.maxHp,a.hp+(a.maxHp-a.hp)*clamp((now-start)/60,0,1));
 a.recovery=rec;return rec;
}
export function leagueGuests(g,templates){
 const arena=g.trainTest?.arena;if(!arena)return templates;let s=runtime.get(arena);if(s)return s.guests;
 const guests=templates.map(t=>{
  const f=LEAGUE_FIGHTERS[t.id];if(!f)return {...t};
  const home=arenaLeagueNearestClear(t.x,t.y)||{x:t.x,y:t.y};
  const a={...t,...home,home,homeInteract:t.interactAt?{...t.interactAt}:null,maxHp:f.hp,hp:f.hp,kind:t.kind||'player',
   equipment:{...t.equipment,hand1:null,hand2:null},arenaLeagueNpc:true,practiceTarget:true,faction:'neutral',groundHeight:arenaFloorHeight(home.x,home.y),moving:false,step:0};
  const rec=determineRecovery(g,a);
  if(rec){const at=barRecoveryPoint(a.id);Object.assign(a,at,{groundHeight:arenaFloorHeight(at.x,at.y)});if(rec.start===null)rec.start=clock(g);}
  return a;
 });
 s={guests,match:null,complimentary:new Map()};runtime.set(arena,s);delete arena.leagueGate;return guests;
}
function state(g){return runtime.get(g.trainTest?.arena);}
const actorFor=(g,id)=>state(g)?.guests.find(a=>a.id===id);
export function leagueGuestInteractAt(a){
 if(!a.moving&&!a.recovery&&!a.leagueEngaged&&a.homeInteract)return a.homeInteract;
 return a;
}
function barRecoveryPoint(id){if(id==='arena-bartender')return arenaLeagueNearestClear(ARENA_BAR_SERVICE.x+7,ARENA_BAR_SERVICE.y+12)||ARENA_BAR_SERVICE;const n=Math.max(0,LEAGUE_ROSTER_IDS.indexOf(id)),raw={x:ARENA_BAR_SERVICE.x-70+(n%6)*22,y:ARENA_BAR_SERVICE.y+32+Math.floor(n/6)*24};return arenaLeagueNearestClear(raw.x,raw.y)||{x:ARENA_BAR_SERVICE.x,y:ARENA_BAR_SERVICE.y+12};}
function recoveryStart(g,a,ratio){
 const rec={hp:Math.max(1,Math.min(a.maxHp,a.hp)),max:a.maxHp,start:null};
 (g.trainTest.arenaLeagueRecoveries??={})[a.id]=rec;a.recovery=rec;a.leagueEngaged=false;a.faction='neutral';a.aggro=false;
 a.equipment={...a.equipment,hand1:null,hand2:null};a.route=null;a.attack=0;a.bowAiming=false;a.blocking=false;a.state='idle';delete a.animationAction;
 if(ratio){a.getUpTime=.85;a.leagueGetUp=.85;}
}
function pendingDialogue(p,id,node='offer'){p.ui={shop:'npc-dialogue',arenaBar:true,arenaLeague:true,ownerDevice:p.device,fighterId:id,node,index:0};p.consumeInput=true;p.moving=false;}
export function openLeagueMenu(g,p,a){if(!a||!LEAGUE_FIGHTERS[a.id])return false;
 const pending=leagueLedger(p).pending;if(pending){pendingDialogue(p,pending.fighterId,'feedback');return true;}
 pendingDialogue(p,a.id);return true;
}
export function leagueOffer(g,p,a){
 const f=LEAGUE_FIGHTERS[a?.id];if(!f)return {disabled:true,detail:'This resident does not challenge.'};
 const rec=getRecord(p,a.id);
 if(rec.blocked)return {disabled:true,detail:'You broke our rules. Win against a different fighter fairly before I offer a rematch.'};
 if(a.recovery||a.hp<a.maxHp-.01||a.leagueEngaged)return {disabled:true,detail:'Recovering at the bar. I will duel again only at full health.'};
 if(nowMatch(g))return {disabled:true,detail:'The ring is already reserved for an agreed duel.'};
 return {disabled:false,detail:LEAGUE_RULES[f.rule].label};
}
const defeatedGreetings=[
 n=>n+', you earned that victory. Shall we test our footing again?',
 n=>'Good to see you, '+n+'. I remember how you handled our last match.',
 n=>n+', I owe you a cleaner rematch. You have my respect.',
 n=>'Another bout, '+n+'? I have been working on what you taught me.'
];
function greeting(g,p,a){
 const rec=getRecord(p,a.id),ledger=leagueLedger(p),progress=leagueProgress(p),name=p.name||'Explorer';
 if(rec.blocked)return 'You broke the rules last time, '+name+'. Prove yourself in a fair win against someone else.';
 if(a.recovery||a.hp<a.maxHp-.01)return 'Give me a moment to recover. I won’t challenge anyone until I am back at full health.';
 if(progress.respect)return 'The entire Lamplit Vault recognizes you, '+name+'. You have fairly defeated every fighter. You have our highest guild respect.';
 if(rec.defeated)return defeatedGreetings[(ledger.wins+LEAGUE_ROSTER_IDS.indexOf(a.id))%defeatedGreetings.length](name);
 const lines=a.dialogue||[];return lines.length?lines[(ledger.wins+LEAGUE_ROSTER_IDS.indexOf(a.id))%lines.length]:'The ring is open to respectful challengers.';
}
function prohibited(id){return !!id&&(/necromancer|ritual_dagger|friendship|patronus|summon|dark_lord_wand/.test(id)||ITEMS[id]?.friendship||ITEMS[id]?.summon||ITEMS[id]?.telequaryBatWand);}
export function leagueGearAllowed(p,rule){
 const actual=arenaPracticePose(p),gear=actual.equipment||{},items=[gear.hand1,gear.hand2].filter(id=>id&&id!=='occupied');
 if(items.some(prohibited)||p.controlledFollowerId||p.heldChickenId||p.charmedBy)return false;
 const r=LEAGUE_RULES[rule];if(!r)return false;
 const kinds=items.map(itemKind);
 return !r.allowed||kinds.every(k=>r.allowed.includes(k))&&(!r.required||kinds.includes(r.required));
}
export function arenaLeagueView(g,p){
 const u=p.ui,d=leagueLedger(p),a=actorFor(g,u?.fighterId),f=LEAGUE_FIGHTERS[u?.fighterId],leave={label:'Close',action:'close'};
 if(u?.ownerDevice!==p.device||!inDiagonArena(g)||!f)return {title:'Duelling League',text:'Return to the Lamplit Vault.',choices:[leave]};
 if(u.node==='feedback'){
  const q=d.pending;if(!q||q.fighterId!==a?.id)return {title:'Duel feedback',text:'That feedback was already recorded.',choices:[leave]};
  return {npc:a,title:'How was the duel?',text:(q.outcome==='win'?'You won fairly against ':'You fought fairly against ')+a.name+'. How did the challenge feel?',choices:[{label:'Easy',action:'feedback:easy'},{label:'Good challenge',action:'feedback:good'},{label:'Too hard',action:'feedback:hard'},{label:'Later',action:'close'}]};
 }
 const offer=leagueOffer(g,p,a),progress=leagueProgress(p),rule=LEAGUE_RULES[f.rule],status='Fair victories '+progress.count+'/'+progress.total+(progress.respect?' · Full guild respect':'');
 if(u.node==='contract')return {npc:a,title:a.name+' · '+rule.label,text:rule.detail+' Both enter the ring. Five-second countdown. No potions, summons, outside help or leaving after the bell. A knockout ends the match safely. '+(u.notice||status),choices:[{label:'Agree to these rules',action:'agree',disabled:offer.disabled},{label:'Back',action:'back'},leave]};
 return {npc:a,title:a.name+' · Duelling League',text:greeting(g,p,a)+' '+status,choices:[{label:'Challenge to a duel',action:'contract',...offer},leave]};
}
function accept(g,p,a){
 const s=state(g),f=LEAGUE_FIGHTERS[a.id],offer=leagueOffer(g,p,a);
 if(offer.disabled){p.ui.notice=offer.detail;return false;}
 if(distance(p,leagueGuestInteractAt(a))>43){p.ui.notice='Step closer to agree on the bout.';return false;}
 if(!leagueGearAllowed(p,f.rule)){p.ui.notice='Equip the agreed weapon type first, or borrow one from the practice chest. '+LEAGUE_RULES[f.rule].detail;return false;}
 const d=leagueLedger(p),tuning=leagueTuning(a.id,getRecord(p,a.id).rating),token=String(g.trainTest.arena.visit)+':'+playerKey(p)+':'+(++d.sequence)+':'+a.id;
 const m={token,ownerId:p.id,ownerKey:playerKey(p),npcId:a.id,actor:a,tuning,phase:'approach',agreedAt:clock(g),countdown:5,action:'idle',timer:0,turn:0,bolts:[]};
 s.match=m;syncGate(g,m);p.arenaLeagueBout=token;cleanCombat(p);removeBoutShots(g,m);
 a.maxHp=a.hp=tuning.hp;a.leagueEngaged=true;a.recovery=null;a.faction='neutral';a.route=null;a.equipment={...a.equipment,hand1:tuning.weapon,hand2:tuning.weapon==='starter_bow'?'occupied':tuning.rule==='shield'?'starter_shield':null};a.state='idle';a.attack=0;
 p.ui=null;p.consumeInput=true;g.message?.(a.name+' accepted. Meet in the ring for the five-second countdown.');return true;
}
export function arenaLeagueAction(g,p,action){
 const u=p.ui,{choices}=arenaLeagueView(g,p);
 if(['next','prev','up','down'].includes(action)){u.index=(u.index+choices.length+(['next','down'].includes(action)?1:-1))%choices.length;return true;}
 if(action==='use')action=choices[u.index]?.action;if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
 if(action==='close'){p.ui=null;p.consumeInput=true;return true;}
 if(!choices.some(c=>c.action===action&&!c.disabled))return true;
 const a=actorFor(g,u.fighterId);
 if(action==='contract'){u.node='contract';u.index=0;return true;}
 if(action==='back'){u.node='offer';u.index=0;return true;}
 if(action==='agree'){accept(g,p,a);return true;}
 if(action?.startsWith('feedback:')){
  const d=leagueLedger(p),pending=d.pending;if(!pending||pending.fighterId!==u.fighterId||pending.id==null)return true;
  const record=leagueFighterRecord(p,pending.fighterId),feedback=action.split(':')[1];
  record.rating=clamp(record.rating+(feedback==='easy'?1:feedback==='hard'?-1:0),LEAGUE_ADAPT_MIN,LEAGUE_ADAPT_MAX);
  record.lastFeedback=feedback;d.pending=null;p.ui=null;p.consumeInput=true;g.persist?.();g.message?.(feedback==='easy'?'The next rematch will be a little tougher.':feedback==='hard'?'The next rematch will be a little gentler.':'Challenge noted. The next rematch keeps this level.');return true;
 }
 return true;
}
const drinkLines=[
 n=>'Great fight against '+n+'. This one’s on me.',
 n=>'You handled '+n+' well. Pick a drink, on the house.',
 n=>'That bout with '+n+' was worth watching. Your next drink is my treat.',
 n=>'Cheers to a fair win over '+n+'. Your next glass is complimentary.'
];
export function leagueComplimentary(g,p){return state(g)?.complimentary.get(playerKey(p))||null;}
export function serveLeagueComplimentary(g,p,type){
 const s=state(g),reward=s?.complimentary.get(playerKey(p)),item=ARENA_DRINK_ITEMS[type];if(!reward||!item||p.hp<=0)return false;
 s.complimentary.delete(playerKey(p));if(type===CHAMPION_DRINK)(p.field??={}).championDrinkRemaining=CHAMPION_DRINK_SECONDS;
 else p.hp=Math.min(p.maxHp||100,p.hp+(item.heal||0));
 g.effects?.push({x:p.x,y:p.y-28,text:'ON THE HOUSE',color:'#e9c783',life:1});g.onSound?.('heal',p);g.persist?.();return true;
}
function result(g,m,outcome,reason){
 const s=state(g);if(!s||s.match!==m)return false;const p=participant(g,m),a=m.actor;
 s.match=null;syncGate(g,null);m.bolts=[];g.enemies=g.enemies.filter(e=>e!==a);removeBoutShots(g,m);
 if(p){delete p.arenaLeagueBout;p.arenaLeagueSafeUntil=clock(g)+.75;cleanCombat(p);}
 a.leagueEngaged=false;a.moving=false;
 if(outcome==='win'){a.hp=Math.max(1,a.maxHp*.25);a.getUpTime=.85;}
 if(outcome==='loss'&&p){p.hp=Math.max(1,(p.maxHp||100)*.25);p.invuln=1;p.getUpTime=.85;delete p.deathFall;p.frozen=0;p.stun=0;}
 recoveryStart(g,a,outcome==='win');
 if(p){
  const d=leagueLedger(p),record=leagueFighterRecord(p,a.id);
  if(outcome==='broken'){record.blocked=true;g.message?.(a.name+': You broke the rules. '+reason+' Win against a different fighter fairly before asking me again.');}
  else if(outcome==='win'||outcome==='loss'){
   if(outcome==='win'){
    record.defeated=true;d.wins++;
    for(const [id,v]of Object.entries(d.fighters))if(id!==a.id&&v?.blocked)v.blocked=false;
    const status=leagueProgress(p),roster=LEAGUE_ROSTER_IDS.join('|'),newRespect=status.respect&&d.respectRoster!==roster;d.respect=status.respect;if(status.respect)d.respectRoster=roster;
    const variant=(d.wins-1)%drinkLines.length;
    s.complimentary.set(playerKey(p),{name:a.name,variant,line:drinkLines[variant](a.name)});
    g.message?.(newRespect?'Lamplit Vault · Full guild respect earned! You have defeated every fighter fairly.':a.name+' concedes. Brindle offers one complimentary drink.');
   }else g.message?.(a.name+' wins fairly. You are back at quarter health.');
   d.pending={id:m.token,fighterId:a.id,outcome};pendingDialogue(p,a.id,'feedback');
  }else g.message?.('Duel cancelled. No win, loss or penalty recorded.');
  g.persist?.();
 }
 return true;
}
export function arenaLeagueViolation(g,p,reason='Only the agreed weapons may be used.'){const m=nowMatch(g);if(!m||participant(g,m)!==p)return false;return result(g,m,'broken',reason);}
export function arenaLeagueBeforeTravel(g){
 const m=nowMatch(g);if(m){if(m.phase==='active')result(g,m,'broken','You left the ring after the bell.');else result(g,m,'cancel');}
 for(const r of Object.values(g.trainTest?.arenaLeagueRecoveries||{}))if(r.start===null)r.start=clock(g);
}
export function arenaLeagueCheck(g,p){
 const m=nowMatch(g);if(!m||participant(g,m)!==p)return true;
 if(!leagueGearAllowed(p,m.tuning.rule)){arenaLeagueViolation(g,p,'The equipped loadout does not match our agreement.');return false;}
 if(m.phase==='active'&&!onArenaRing(p)){arenaLeagueViolation(g,p,'You stepped outside the ring.');return false;}
 return true;
}
export function arenaLeagueAttackAllowed(g,p){
 const m=nowMatch(g);if(!m)return true;
 if(participant(g,m)!==p||m.phase!=='active')return false;
 return arenaLeagueCheck(g,p);
}
function directedSource(g,m,source){const p=participant(g,m);return !!p&&(source===p||source?.owner===p.id&&source.arenaLeagueBout===m.token&&!source.hostile&&!source.charmShot);}
export function arenaLeagueTargets(g,source){
 const m=nowMatch(g);if(!m)return null;
 return m.phase==='active'&&directedSource(g,m,source)&&onArenaRing(source)&&onArenaRing(m.actor)?[m.actor]:[];
}
function effect(g,a,text,color){g.effects?.push({x:a.x,y:a.y-35,text,color,life:.65});}
export function damageLeagueNpc(target,amount,type,context){
 const g=context?.g,m=g&&nowMatch(g);if(!m||m.phase!=='active'||m.actor!==target||!Number.isFinite(amount)||amount<=0)return 0;
 const p=participant(g,m);if(!p||context?.p!==p&&context?.shot?.owner!==p.id)return 0;
 if(!onArenaRing(p)||!onArenaRing(target)||!arenaLeagueCheck(g,p))return 0;
 if(context?.shot&&!context.melee&&!directedSource(g,m,context.shot))return 0;
 if(context?.secondary||context?.source&&context.source!==p){arenaLeagueViolation(g,p,'Only your direct agreed attacks count. No outside help.');return 0;}
 // A projectile is authorized at launch and cannot be made legitimate by
 // switching equipment after the fact.
 const weapon=context?.shot?.weapon||(context?.shot?.ammoType?'starter_bow':null),rule=LEAGUE_RULES[m.tuning.rule];
 if(weapon&&(prohibited(weapon)||rule.allowed&&!rule.allowed.includes(itemKind(weapon)))){arenaLeagueViolation(g,p,'That attack used a weapon outside our agreement.');return 0;}
 if(target.invuln>0)return 0;
 const d=distance(target,p)||1,front=((p.x-target.x)*target.faceX+(p.y-target.y)*target.faceY)/d>.35;
 const guarded=target.blocking&&front;
 const damage=Math.max(1,amount*(guarded?.38:1));const dealt=Math.min(target.hp,damage);
 target.hp=Math.max(0,target.hp-damage);target.invuln=.16;target.hit=.17;target.flash=.13;target.combatText=[{amount:dealt,type,life:.5,age:0,offset:0}];
 effect(g,target,guarded?'BLOCK':'−'+Math.round(dealt),guarded?'#b4c9d3':'#f3cf9b');g.onSound?.(guarded?'shield':'hurt',target);
 if(target.hp<=0)result(g,m,'win');
 return dealt;
}
// Covers every ordinary player hurt entry while a league contract is live.
export function arenaLeagueHurtPlayer(g,p,amount,source){
 const m=nowMatch(g);if(!m)return null;
 if(m.phase!=='active'||participant(g,m)!==p||source!==m.actor||!onArenaRing(p)||!onArenaRing(m.actor)||p.hp<=0||p.invuln>0||!Number.isFinite(amount)||amount<=0)return true;
 if(g.shieldBlocks?.(p,source,false))return true;
 const dealt=Math.max(1,mitigatedHit(amount,stat(p,'armor'),g.difficulty));
 p.hp=Math.max(0,p.hp-dealt);p.invuln=.48;p.hit=.2;effect(g,p,'−'+Math.round(dealt),'#efaa9b');g.onSound?.('hurt',p);
 if(p.hp<=0)result(g,m,'loss');return true;
}
function face(a,p){const d=distance(a,p)||1;a.faceX=(p.x-a.x)/d;a.faceY=(p.y-a.y)/d;}
function walkInRing(g,a,x,y,dt,speed){
 const dx=x-a.x,dy=y-a.y,d=Math.hypot(dx,dy)||1,n=Math.min(d,speed*dt),X=a.x+dx/d*n,Y=a.y+dy/d*n;
 if(!onArenaRing({x:X,y:Y})||diagonArenaBlocked(X,Y,8)){a.moving=false;return false;}
 const moved=g.moveActor(a,dx/d*n,dy/d*n);a.moving=moved>.02;a.walking=false;a.step=(a.step||0)+moved*.13;a.moveSpeed=moved/Math.max(.001,dt);a.movementGait=a.moving?'run':'idle';a.groundHeight=ARENA_DECK_HEIGHT;return a.moving;
}
function strike(g,m,p){
 const a=m.actor,c=m.tuning;a.attack=a.attackDuration=.30;a.attackClip=c.style==='ranged'?(c.weapon==='starter_bow'?'ranged':'cast'):c.weapon==='starter_dagger'?'swipe_one':c.weapon?'swipe_big':'punch';a.bowAiming=false;a.blocking=false;a.state='recover';
 if(c.style==='ranged'){
  m.bolts=[{x:a.x+m.aimX*19,y:a.y+m.aimY*19,dx:m.aimX,dy:m.aimY,left:Math.min(240,c.range+100),style:c.weapon==='starter_bow'?'arrow':'magic'}];
 }else{
  const d=distance(a,p)||1,aim=((p.x-a.x)*m.aimX+(p.y-a.y)*m.aimY)/d;
  if(d<=c.range+9&&aim>-.02&&!(p.jumpHeight>ARENA_DECK_HEIGHT+22)&&clearShot(g,a,p))g.hurt(p,c.damage,a);
 }
 m.action='recover';m.timer=c.recover;m.telegraph=null;
}
function tickBolts(g,m,p,dt){
 for(const b of m.bolts){const step=Math.min(b.left,220*dt),x=b.x+b.dx*step,y=b.y+b.dy*step;b.left-=step;
  if(!onArenaRing({x,y})||g.projectileBlocked(x,y,2,true,m.actor)){b.left=0;continue;}
  const dx=x-b.x,dy=y-b.y,len=dx*dx+dy*dy||1,t=clamp(((p.x-b.x)*dx+(p.y-b.y)*dy)/len,0,1);
  if(Math.hypot(p.x-b.x-dx*t,p.y-b.y-dy*t)<14&&!(p.jumpHeight>ARENA_DECK_HEIGHT+25)){b.left=0;g.hurt(p,m.tuning.damage,m.actor);}
  b.x=x;b.y=y;
 }m.bolts=m.bolts.filter(b=>b.left>0);
}
function tickActive(g,m,p,dt){
 const a=m.actor,c=m.tuning;a.invuln=Math.max(0,(a.invuln||0)-dt);a.hit=Math.max(0,(a.hit||0)-dt);a.flash=Math.max(0,(a.flash||0)-dt);a.attack=Math.max(0,(a.attack||0)-dt);tickBolts(g,m,p,dt);if(nowMatch(g)!==m)return;
 face(a,p);const d=distance(a,p);
 if(m.action==='windup'){
  a.faceX=m.aimX;a.faceY=m.aimY;a.moving=false;a.blocking=false;m.timer-=dt;
  if(m.timer<=0)strike(g,m,p);return;
 }
 if(m.action==='recover'){
  m.timer-=dt;a.moving=false;a.blocking=false;if(m.timer<=0){m.action='idle';a.state='idle';}return;
 }
 const ranged=c.style==='ranged',desired=ranged?105:Math.max(18,c.range-12);
 // Guard and feint briefly for defensive or skilled personalities.
 if(c.guard>0&&p.charge>.14&&d<95&&((m.turn+Math.floor(clock(g)*2))%7)/7<c.guard){
  a.blocking=true;a.moving=false;a.state='guard';return;
 }
 a.blocking=false;
 if(d>c.range-4||ranged&&d<65){
  const away=ranged&&d<65?-1:1,scale=away<0?80:Math.max(8,d-desired);
  if(!walkInRing(g,a,a.x+a.faceX*scale*away,a.y+a.faceY*scale*away,dt,c.speed)){
   walkInRing(g,a,a.x-a.faceY*25,a.y+a.faceX*25,dt,c.speed);
  }return;
 }
 if((c.style==='skirmish'||c.style==='counter')&&m.turn%3===1&&d<62){m.turn++;walkInRing(g,a,a.x-a.faceY*27,a.y+a.faceX*27,dt,c.speed);return;}
 m.turn++;m.action='windup';m.timer=c.windup;m.aimX=a.faceX;m.aimY=a.faceY;m.telegraph={x:a.x,y:a.y,dx:m.aimX,dy:m.aimY,range:c.range,ranged};a.state='windup';a.moving=false;a.bowAiming=ranged;
}
export function tickArenaLeague(g,templates,dt){
 const guests=leagueGuests(g,templates),s=state(g);if(!s)return;
 for(const a of guests){
  if(a.leagueEngaged)continue;
  if(a.recovery){
   if(a.leagueGetUp>0){a.leagueGetUp=Math.max(0,a.leagueGetUp-dt);a.getUpTime=a.leagueGetUp;continue;}
   const r=a.recovery;if(r.start===null){if(leagueWalk(g,a,barRecoveryPoint(a.id),dt,64))r.start=clock(g);}
   else{const now=clock(g);a.hp=Math.min(r.max,r.hp+(r.max-r.hp)*clamp((now-r.start)/60,0,1));a.moving=false;a.leagueDrinking=now-r.start<2;
    if(now>=r.start+60){a.hp=a.maxHp=r.max;delete g.trainTest.arenaLeagueRecoveries[a.id];a.recovery=null;a.route=null;delete a.animationAction;delete a.leagueDrinking;}
   }
  }else if(distance(a,a.home)>5){leagueWalk(g,a,a.home,dt,60);}else{a.moving=false;a.groundHeight=arenaFloorHeight(a.x,a.y);}
 }
 const m=s.match;if(!m)return;const p=participant(g,m),a=m.actor;
 if(!p){result(g,m,'cancel');return;}
 if(!arenaLeagueCheck(g,p))return;
 if(p.hp<=0&&m.phase==='active'){result(g,m,'loss');return;}
 if(m.phase==='approach'){
  leagueWalk(g,a,{x:ARENA_RING.x+ARENA_RING.w*.73,y:ARENA_RING.y+ARENA_RING.h*.5},dt,m.tuning.speed);
  if(onArenaRing(a)&&onArenaRing(p)){m.phase='countdown';m.countdown=5;syncGate(g,m);cleanCombat(p);g.message?.('Ready? Five seconds until the bell.');}
  else if(clock(g)-m.agreedAt>90)result(g,m,'cancel');
  return;
 }
 if(m.phase==='countdown'){
  if(!onArenaRing(a)||!onArenaRing(p)){m.phase='approach';m.countdown=5;syncGate(g,m);return;}
  if(distance(a,{x:ARENA_RING.x+ARENA_RING.w*.73,y:ARENA_RING.y+ARENA_RING.h*.5})>14)leagueWalk(g,a,{x:ARENA_RING.x+ARENA_RING.w*.73,y:ARENA_RING.y+ARENA_RING.h*.5},dt,m.tuning.speed);else a.moving=false;face(a,p);a.groundHeight=ARENA_DECK_HEIGHT;m.countdown=Math.max(0,m.countdown-dt);
  if(m.countdown<=0){m.phase='active';syncGate(g,m);cleanCombat(p);removeBoutShots(g,m);a.faction='enemy';a.aggro=true;a.state='idle';a.invuln=0;if(!g.enemies.includes(a))g.enemies.push(a);g.onSound?.('bell');g.message?.('Fight! '+a.name);}
  return;
 }
 if(m.phase==='active')tickActive(g,m,p,dt);
}
export function snapshotLeaguePlayer(p){
 if(!p.arenaLeagueBout&&!p.arenaLeagueSafeUntil)return p;
 const q=p.arenaLeagueBout?{...p,attack:0,charge:0,bowAiming:false,blocking:false,ui:null}:{...p};delete q.arenaLeagueBout;delete q.arenaLeagueSafeUntil;return q;
}
export function snapshotLeagueActors(actors){
 const out={};if(actors?.enemies?.some(e=>e.arenaLeagueNpc))out.enemies=actors.enemies.filter(e=>!e.arenaLeagueNpc);
 for(const k of shots)if(Array.isArray(actors?.[k])&&actors[k].some(s=>s.arenaLeagueBout))out[k]=actors[k].filter(s=>!s.arenaLeagueBout);
 return out;
}
export function snapshotLeagueRecovery(train){
 const saved=structuredClone(train.arenaLeagueRecoveries||{}),m=runtime.get(train.arena)?.match;
 for(const r of Object.values(saved))if(r.start===null)r.start=train.time;
 if(m)saved[m.npcId]={hp:Math.max(1,m.actor.hp),max:m.actor.maxHp,start:train.time};
 return saved;
}
