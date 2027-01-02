import {HOGWARTS_DUELLING_CLUB as club} from './hogwarts-duelling-club-layout.mjs';
import {DUELLING_PRACTICE_TIERS,DUELLING_RIVALS,duellingOpponent} from './hogwarts-duelling-opponents.mjs';
import {HOGWARTS_DUELLING_REWARDS,HOGWARTS_DUELLING_EVENTS,dailyHogwartsDuelRival,hogwartsDuelProgress,hogwartsDuelRewardStatus,recordHogwartsDuelResult,claimHogwartsDuelReward} from './hogwarts-duelling-rewards.mjs';
import {hogwartsDuelMatch,hogwartsDuelSnapshotActors,inHogwartsDuelRing,inHogwartsDuellingFloor} from './hogwarts-duelling-rules.mjs';
import {expeditionActorsFor,expeditionPlayers,expeditionRoom} from './expedition-player-layers.mjs';
import {ITEMS} from './items.mjs';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const near=(a,b,radius=43)=>distance(a,b)<=radius;
const scope=g=>g.trainTest.hogwartsDuellingClub??={invites:{},match:null,result:null};
const display=(p,text)=>({label:text,action:p});
const stages=()=>DUELLING_PRACTICE_TIERS;
const roomOf=expeditionRoom;
const returnLeave=display('close','Leave');

function schoolActor(id,name,point,shirt,hair){
 return {id:`duelling-club:${id}`,name,kind:'player',sprite:'player',skin:'player',...point,faceX:0,faceY:1,
  hp:1,maxHp:1,size:45,appearance:{shirt,hair:'waves',hairColor:hair,skin:'#c99870',pants:'#383749',shoes:'#513c36'},
  color:'#dbba87',equipment:{},step:0,animationAction:'idle'};
}

const professor=schoolActor('master','Professor Elara Voss',{x:club.desk.x-15,y:club.desk.y-12},'#424461','#c0a09a');
const keeper=schoolActor('keeper','Nessa Penn',club.keeper,'#667c4a','#946748');
const marshal=schoolActor('marshal','Marshal Marek Flint',{x:club.ring.x+club.ring.w/2,y:club.ring.y-12},'#746042','#514039');
const rivalCast=DUELLING_RIVALS.map((rival,index)=>({...schoolActor(rival.id,rival.name,club.rivals[index]),appearance:rival.appearance,equipment:rival.equipment}));
const participants=[professor,keeper,marshal,...rivalCast];

export const hogwartsDuellingActors=g=>inHogwartsDuellingFloor(g)?participants:[];

function clubAnchor(p){
 return [
  {point:club.deskApproach,kind:'desk',label:'DUELLING CLUB SIGN-UP'},
  {point:club.rewardApproach,kind:'rewards',label:'CLAIM DUELLING PRIZES'},
  {point:club.eventBoardApproach,kind:'events',label:'READ THE CLUB EVENT BOARD'},
  ...rivalCast.map((rival,i)=>({point:rival,kind:`rival:${DUELLING_RIVALS[i].id}`,label:`CHALLENGE ${rival.name.toUpperCase()}`})),
 ].sort((a,b)=>distance(p,a.point)-distance(p,b.point)).find(item=>near(p,item.point));
}

function liveInvite(g,p){
 const invite=g.trainTest.hogwartsDuellingClub?.invites[p.id];
 if(!invite||invite.until<g.time)return null;
 const from=expeditionPlayers(g).find(actor=>actor.id===invite.from);
 return from&&roomOf(g,from)===club.room?{...invite,from}:null;
}

export function hogwartsDuellingPrompt(g,p){
 if(!inHogwartsDuellingFloor(g)||p.hp<=0||p.ui)return '';
 const invitation=liveInvite(g,p);
 if(invitation&&inHogwartsDuelRing(p,125))return `DUEL INVITATION FROM ${invitation.from.name.toUpperCase()}`;
 return clubAnchor(p)?.label??'';
}

function openMenu(p,menu){
 p.ui={shop:'npc-dialogue',hogwartsDuelMenu:menu,ownerDevice:p.device,index:0};
 p.consumeInput=true;
}

export function interactHogwartsDuelling(g,p){
 if(!inHogwartsDuellingFloor(g)||p.hp<=0||p.ui||p.jumpHeight>0)return false;
 if(liveInvite(g,p)&&inHogwartsDuelRing(p,125)){openMenu(p,'invitation');return true;}
 const target=clubAnchor(p);
 if(!target)return false;
 openMenu(p,target.kind);
 return true;
}

const playerList=(g,p)=>expeditionPlayers(g).filter(q=>q!==p&&q.hp>0&&!q.room&&roomOf(g,q)===club.room&&inHogwartsDuelRing(q,125));
const tierById=id=>stages().find(tier=>tier.id===id);
const rivalById=id=>DUELLING_RIVALS.find(rival=>rival.id===id);
const eventById=id=>HOGWARTS_DUELLING_EVENTS.find(event=>event.id===id);

function eligible(g,p){
 return p.hp>0&&!p.room&&!p.broomMount&&!p.controlledFollowerId&&!p.heldChickenId&&roomOf(g,p)===club.room&&inHogwartsDuelRing(p,140);
}

function reposition(p,at,face=1){
 Object.assign(p,at,{faceX:face,faceY:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,trainGround:0,trainVisualLift:0,
  moving:false,walking:false,attack:0,charge:0,dashTime:0,dashRecovery:0,bowAiming:false,holdingPosition:false,
  blocking:false,stun:0,frozen:0,invuln:0,guardWardTime:0});
 for(const key of ['attackClip','swordStrike','swordFacing','swordDash','queuedAttack','trackImpulse','spellAim'])delete p[key];
}

export function startHogwartsDuel(g,player,{mode,definition,partner,event}={}){
 if(!inHogwartsDuellingFloor(g)||!eligible(g,player)||hogwartsDuelMatch(g)||partner&&!eligible(g,partner))return false;
 if(mode==='player'&&!partner||mode!=='player'&&!definition)return false;
 const first=player,second=partner;
 if(mode==='practice'&&definition.tier>hogwartsDuelProgress(player).unlockedTier)return false;
 if(mode==='player'&&partner===player)return false;
 const id=globalThis.crypto.randomUUID(),timeLimit=event?.limitSeconds??(mode==='player'?65:70);
 const match={id,mode,definition,event,players:[first.id,...(second?[second.id]:[])],phase:'ready',startedAt:g.time+2.2,
  endsAt:g.time+2.2+timeLimit,opponentId:null,leaveSince:{},winner:null};
 scope(g).match=match;scope(g).result=null;
 for(const [index,p] of [first,second].filter(Boolean).entries()){
  Object.defineProperty(p,'hogwartsDuelReturn',{value:{x:club.spectator.x-index*18,y:club.spectator.y,hp:p.hp,mana:p.mana},configurable:true});
  reposition(p,index?club.east:club.west,index?-1:1);
  p.hp=p.maxHp??100;p.mana=p.maxMana??100;p.ui=null;p.consumeInput=false;
  delete scope(g).invites[p.id];
 }
 g.message?.('Take your mark. The duel begins in two seconds.');
 return true;
}

export function hogwartsDuelingMenuView(g,p){
 const page=p.ui?.hogwartsDuelMenu,rank=hogwartsDuelProgress(p).unlockedTier;
 if(!inHogwartsDuellingFloor(g)||p.ui?.ownerDevice!==p.device||!eligible(g,p))return {npc:professor,text:'Return to the Duelling Club to sign up.',choices:[returnLeave]};
 let npc=professor,text='The ring is for agreed matches. Pick a practice rank, challenge a rival, or invite another explorer.',choices=[];
 if(page==='invitation'){
  const invite=liveInvite(g,p);
  text=invite?`${invite.from.name} has challenged you. Both explorers return to the gallery after the match.`:'That challenge has expired.';
  if(invite)choices=[display('accept','Accept duel'),display('decline','Decline')];
 }else if(page==='practice'){
  text='Win each practice match to unlock the next opponent. You can repeat any rank you have opened.';
  choices=stages().map(tier=>({label:`${tier.tier} · ${tier.name}`,detail:tier.pattern,action:`practice:${tier.id}`,disabled:tier.tier>rank}));
 }else if(page==='rivals'||page?.startsWith('rival:')){
  const chosen=page==='rivals'?null:rivalById(page.slice(6));
  npc=chosen?rivalCast.find(actor=>actor.id.endsWith(':'+chosen.id)):marshal;
  text=chosen?chosen.pattern:'Each student has a different way to hold the ring. Choose an opponent.';
  choices=(chosen?[chosen]:DUELLING_RIVALS).map(rival=>({label:chosen?`Duel ${rival.name}`:rival.name,detail:rival.pattern,action:`challenge:${rival.id}`}));
 }else if(page==='players'){
  const partners=playerList(g,p);
  text=partners.length?'An invitation leaves your partner free to accept or decline.':'Bring another explorer into the club to invite them.';
  choices=partners.map(q=>display(`invite:${q.id}`,`Invite ${q.name}`));
 }else if(page==='rewards'){
  npc=keeper;text='First victories earn prizes. Any earned item stays at the counter until you have inventory space.';
  choices=HOGWARTS_DUELLING_REWARDS.map(reward=>{
   const status=hogwartsDuelRewardStatus(p,reward.id);
   return {label:reward.label,detail:`${ITEMS[reward.item].name} · ${status}`,action:`claim:${reward.id}`,disabled:status!=='ready'};
  });
 }else if(page==='events'){
  npc=marshal;text='The ring changes its rules for special matches. Read the notice before you step in.';
  choices=HOGWARTS_DUELLING_EVENTS.map(event=>({label:event.label,detail:event.description,action:`event:${event.id}`}));
 }else choices=[display('page:practice','Practice ladder'),display('page:rivals','Challenge a student'),display('page:players','Invite a player'),display('page:events','Club events')];
 if(p.ui.notice)text=p.ui.notice;
 return {npc,text,choices:[...choices,...(['desk','invitation'].includes(page)?[]:[display('page:desk','Back to sign-up')]),returnLeave]};
}

export function hogwartsDuelingMenuAction(g,p,action){
 const ui=p.ui,{choices}=hogwartsDuelingMenuView(g,p);
 if(['next','prev','up','down'].includes(action)){
  ui.index=(ui.index+choices.length+(['next','down'].includes(action)?1:-1))%choices.length;return true;
 }
 if(action==='use')action=choices[ui.index]?.action;
 if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
 if(action==='close'){p.ui=null;p.consumeInput=true;return true;}
 if(!choices.some(c=>c.action===action&&!c.disabled))return true;
 const [key,value]=action.split(':');
 if(key==='page'){openMenu(p,value);return true;}
 if(key==='claim'){
  const result=claimHogwartsDuelReward(g,p,value);
  ui.notice=result.message;
  return true;
 }
 if(key==='invite'){
  const target=playerList(g,p).find(q=>String(q.id)===value);
  if(target){scope(g).invites[target.id]={from:p.id,until:g.time+25};ui.notice=`Challenge sent to ${target.name}.`;}
  return true;
 }
 if(key==='decline'){delete scope(g).invites[p.id];p.ui=null;return true;}
 const invitation=key==='accept'?liveInvite(g,p):null;
 const event=key==='event'?eventById(value):null;
 const mode=invitation?'player':key==='challenge'?'rival':event?'event':'practice';
 const eventTier=Math.max(1,Math.min(stages().length,event?.tier||2));
 const daily=event?.daily&&dailyHogwartsDuelRival(DUELLING_RIVALS.map(rival=>rival.id));
 const definition=key==='practice'?tierById(value):key==='challenge'?rivalById(value):event?(daily?rivalById(daily):stages()[eventTier-1]):null;
 if(!startHogwartsDuel(g,invitation?.from||p,{mode,definition,partner:invitation?p:null,event}))ui.notice='The ring is busy or your partner is out of reach.';
 return true;
}

function complete(g,match,winner,reason=''){
 const roomActive=inHogwartsDuellingFloor(g),state=scope(g);
 const players=expeditionPlayers(g).filter(p=>match.players.includes(p.id));
 state.match=null;
 for(const p of players){
  const previous=p.hogwartsDuelReturn;
  if(previous){
   if(roomOf(g,p)===club.room)reposition(p,previous);
   else Object.assign(p,{hp:previous.hp,mana:previous.mana});
   delete p.hogwartsDuelReturn;
  }
  if(winner!==null)recordHogwartsDuelResult(p,{id:match.id,won:winner===p.id,mode:match.event?.mode??(match.mode==='player'?'pvp':match.mode),
   tier:match.definition?.tier,opponentId:match.definition?.id,eventId:match.event?.id});
 }
 const actors=roomActive?g:expeditionActorsFor(g,club.room);
 if(actors)Object.assign(actors,hogwartsDuelSnapshotActors(actors,match));
 const name=players.find(p=>p.id===winner)?.name;
 const text=name?`${name} wins${reason?' · '+reason:''}`:reason||'Round drawn';
 state.result={text,until:g.time+5};
 g.message?.(text);g.persist?.();
}

export function hogwartsDuelKnockout(g,p){
 const match=hogwartsDuelMatch(g);
 if(!inHogwartsDuellingFloor(g)||match?.phase!=='live'||!match.players.includes(p.id))return false;
 if(match.winner===null)match.winner=match.players.find(id=>id!==p.id)??false;
 p.hp=1;p.invuln=.8;
 return true;
}

export function tickHogwartsDuellingClub(g){
 const match=hogwartsDuelMatch(g);
 if(!match)return;
 const players=expeditionPlayers(g).filter(p=>match.players.includes(p.id)&&roomOf(g,p)===club.room);
 if(players.length!==match.players.length){complete(g,match,match.mode==='player'?(players[0]?.id??null):false,'A contestant left the club');return;}
 if(!inHogwartsDuellingFloor(g))return;
 if(match.phase==='ready'&&g.time<match.startedAt){
  for(const [index,p] of players.entries())if(!near(p,index?club.east:club.west,10))reposition(p,index?club.east:club.west,index?-1:1);
  return;
 }
 if(match.phase==='ready'){
  match.phase='live';
  if(match.definition){
   const foe=duellingOpponent(match.definition,{id:g.nextId++,...club.east});
   if(!foe){complete(g,match,null,'Practice opponent unavailable');return;}
   g.configureCreature?.(foe,false);foe.duellingClubMatch=match.id;foe.faction='enemy';
   match.opponentId=foe.id;match.opponent=foe;g.enemies.push(foe);
  }
  g.message?.('Duel!');
 }
 for(const p of players){
  if(inHogwartsDuelRing(p,9))delete match.leaveSince[p.id];
  else if(g.time-(match.leaveSince[p.id]??=g.time)>.6){complete(g,match,players.find(q=>q!==p)?.id??false,'Ring out');return;}
 }
 if(match.winner!==null){complete(g,match,match.winner,match.winner===false?'Practice defeated you':'Knockout');return;}
 if(match.opponent&&match.opponent.hp<=0){complete(g,match,players[0].id,'Opponent defeated');return;}
 if(match.event?.wardPulseSeconds&&match.opponent){
  const interval=match.event.wardPulseSeconds,elapsed=g.time-match.startedAt;
  if(elapsed>=interval&&elapsed%interval<.9){
   match.opponent.invuln=Math.max(match.opponent.invuln||0,.1);
   match.wardUntil=g.time+.1;
  }
 }
 if(g.time>=match.endsAt){
  const health=players.map(p=>p.hp/Math.max(1,p.maxHp||100));
  const winner=match.mode==='player'&&Math.abs(health[0]-health[1])>.001?players[health[0]>health[1]?0:1].id:match.mode==='player'?null:false;
  complete(g,match,winner,'Time expired');
 }
}

export function drawHogwartsDuellingStatus(c,g){
 if(!inHogwartsDuellingFloor(g))return;
 const state=g.trainTest.hogwartsDuellingClub,match=state?.match;
 const text=match?(match.phase==='ready'?`READY · ${Math.max(1,Math.ceil(match.startedAt-g.time))}`:
  `${match.definition?.name??'PLAYER DUEL'} · ${Math.max(0,Math.ceil(match.endsAt-g.time))}s${match.wardUntil>g.time?' · WARD ACTIVE':''}`):state?.result?.until>g.time?state.result.text:null;
 if(!text)return;
 const x=club.ring.x+club.ring.w/2,y=club.ring.y-22;
 c.save();c.font='700 10px system-ui';c.textAlign='center';c.textBaseline='middle';
 const w=c.measureText(text).width+22;c.fillStyle='#231d1aef';c.fillRect(x-w/2,y-9,w,18);
 c.fillStyle='#8b6647';c.fillRect(x-w/2,y-9,w,1);c.fillRect(x-w/2,y+8,w,1);
 c.fillStyle='#ffe0a2';c.fillText(text,x,y+1);c.restore();
}
