import {expeditionRoom,expeditionPlayers} from './expedition-player-layers.mjs';
import {hearthBlocks} from './floo-footprint.mjs';
import {stat} from './items.mjs';
import {bossChallengeTier,bossChallengeLabel,bossChallengeProfile} from './boss-challenge-calibration.mjs';
import {startAshenPerformance,tickAshenPerformance} from './ashen-warden-performance.mjs';
import {ashenPreferences,ashenRoundConfig,ashenPhaseConfig,ashenTelemetry,ashenObserve,ashenFeedbackView,ashenFeedbackAction} from './ashen-warden-feedback.mjs';

export const ASHEN_ROOM='ashen-duel-sanctum';
export const ASHEN_NAME='Ashen Sanctum';
export const ASHEN_BOUNDS=Object.freeze({x:0,y:0,w:540,h:420,left:0,top:0,right:540,bottom:420});
export const ASHEN_HEARTH=Object.freeze({id:ASHEN_ROOM,room:ASHEN_ROOM,name:ASHEN_NAME,x:65,y:62,lit:true,footprint:Object.freeze({halfWidth:24,back:32,front:5}),approach:Object.freeze({x:65,y:76}),landing:Object.freeze({x:65,y:98})});
const HOME=Object.freeze({x:270,y:134}), CENTER=Object.freeze({x:270,y:225}), TAU=Math.PI*2;
export const ASHEN_DUEL_CONFIG=Object.freeze({
 name:'The Ashen Warden',phaseHp:[480,620,760,920],phaseNames:['Iron Resolve','Spectral Edge','Cinder Tempest','Last Oath'],partyHpScale:.6,size:105,walkSpeed:142,lungeSpeed:300,
 windup:{lunge:.70,combo:.68,slam:.86,smoke:.78,rain:.92,retreat:.24,sweep:.88,ring:.90,cross:1.0},
 recovery:{lunge:.74,combo:.84,slam:1.16,smoke:.62,rain:.86,retreat:.18,sweep:.88,ring:.92,cross:1.05},
 damage:{lunge:39,combo:28,slam:50,smoke:16,rain:34,retreat:0,sweep:43,ring:43,cross:48},transition:1.45,
 patterns:[['lunge','combo','slam','sweep','smoke','lunge'],['rain','lunge','combo','ring','slam','retreat','lunge'],['sweep','ring','combo','rain','lunge','smoke','slam'],['cross','lunge','rain','sweep','ring','combo','slam','lunge']]
});
export const ASHEN_ATTACK_SHAPES=Object.freeze({lungeRadius:34,lungeDuration:.52,comboRange:91,comboAngle:Math.acos(.28),slamRadius:83,slamDuration:.68,smokeRadius:39,sweepRadius:97,ringInner:42,ringOuter:108,crossRange:196,crossHalfWidth:21});
const shape=ASHEN_ATTACK_SHAPES,phaseName=s=>s.config.phaseNames?.[s.phase-1]||('Stance '+s.phase),sound=(g,id,at)=>g.onSound?.(id,at);
export const ASHEN_CHALLENGE_KEY='ashen-warden';
export const ASHEN_DUEL_FORMS=Object.freeze(['original','human','captain']);
export const ASHEN_DUEL_FORM_LABELS=Object.freeze({original:'Original Warden',human:'Human-rig Warden',captain:'Captain-rig Warden'});
const SKILL_UNLOCKS=Object.freeze([
 {min:1,phase:0,add:['sweep']},{min:1,phase:1,add:['ring']},
 {min:2,phase:2,add:['cross']},{min:3,phase:3,add:['cross','lunge']}
]);
const SKILL_REDUCTIONS=Object.freeze([
 {max:-1,phases:[0,1,2],omit:['ring']},{max:-2,phases:null,omit:['cross','ring']}
]);
const skillRules=(moves,i,skill)=>{
 const reduced=moves.filter(move=>!SKILL_REDUCTIONS.some(rule=>skill<=rule.max&&(!rule.phases||rule.phases.includes(i))&&rule.omit.includes(move)));
 const added=SKILL_UNLOCKS.filter(rule=>skill>=rule.min&&rule.phase===i).flatMap(rule=>rule.add);
 return [...(reduced.length?reduced:moves),...added];
};
const configFor=(s,tier,p)=>ashenRoundConfig(s.baseConfig||ASHEN_DUEL_CONFIG,tier,ashenPreferences(p),skillRules);
const performCue=(g,s,beat)=>{if(beat.cue)sound(g,beat.cue,s.boss);if(beat.line)g.message?.(beat.line);};
function startPerformance(g,s,id,duration){startAshenPerformance(s,id,duration,beat=>performCue(g,s,beat));}
function advancePerformance(g,s,dt){return tickAshenPerformance(s,dt,beat=>performCue(g,s,beat));}
const states=new WeakMap(),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const unit=(a,b)=>{const d=dist(a,b);return d>1e-6?{x:(b.x-a.x)/d,y:(b.y-a.y)/d}:{x:0,y:1};};
const point=(x,y)=>({x:clamp(x,35,505),y:clamp(y,85,385)});
const pointFor=(s,x,y)=>{const o=s.controlledOrigin;if(!o)return point(x,y);const q=point(x-o.x,y-o.y);return {x:q.x+o.x,y:q.y+o.y};};
function moveBoss(g,s,b,next){if(s.controlled){g.moveActor(b,next.x-b.x,next.y-b.y);return;}Object.assign(b,next);}
const inArena=p=>p&&p.x>=32&&p.x<=508&&p.y>=85&&p.y<=385;
export const inAshenRoom=(g,p)=>!p?.room&&expeditionRoom(g,p)===ASHEN_ROOM;
const roomActive=g=>g.trainTest?.design?.activeRoom===ASHEN_ROOM;
export function ashenBlocked(x,y,r=7,from){
 return x<20+r||x>520-r||y<36+r||y>404-r||hearthBlocks(ASHEN_HEARTH,x,y,r,from);
}
function actor(config,form='original'){return {...HOME,ashenForm:form,id:'ashen-warden-idle',name:config.name,kind:'golem',boss:true,ashenDuelBoss:true,hp:1,maxHp:1,unattackable:true,faceX:0,faceY:1,step:0,attack:0,flash:0,jumpHeight:0,state:'idle'};}
function state(g){
 const t=g.trainTest;if(!t)return null;
 if(!states.has(t))states.set(t,{mode:'idle',phase:1,tier:0,baseConfig:ASHEN_DUEL_CONFIG,config:ASHEN_DUEL_CONFIG,boss:actor(ASHEN_DUEL_CONFIG),participants:new Map(),feedback:new Map(),hazards:[],timer:0,pattern:0,turn:0});
 return states.get(t);
}
export function ashenDuelState(g){
 if(!roomActive(g))return null;
 const mirror=g.trainTest?.networkMirror&&g.ashenDuelPresentation;
 return mirror?{...mirror,participants:new Map(mirror.participants.map(id=>[id,null]))}:state(g);
}
export function ashenPresentation(g){
 const s=states.get(g.trainTest);if(!s)return null;
 return {mode:s.mode,phase:s.phase,tier:s.tier,timer:s.timer,config:{name:s.config.name,size:s.config.size,lungeSpeed:s.config.lungeSpeed,phaseHp:s.config.phaseHp,phaseNames:s.config.phaseNames,windup:s.config.windup,recovery:s.config.recovery,transition:s.config.transition},performance:s.performance?{...s.performance}:null,lastMove:s.lastMove,lastSwing:s.lastSwing,won:s.won,phaseDuration:s.phaseDuration,guardHit:s.guardHit,impact:s.impact,boss:{...s.boss},participants:[...s.participants.keys()],move:s.move?{name:s.move.name,dir:s.move.dir,goal:s.move.goal,elapsed:s.move.elapsed,swing:s.move.swing,start:s.move.start,committed:s.move.committed,hitAt:s.move.hitAt}:null,hazards:s.hazards.map(({kind,x,y,r,age,delay,life,impacted})=>({kind,x,y,r,age,delay,life,impacted}))};
}
export function configureAshenDuel(g,overrides={}){
 const s=state(g);if(!s||s.mode!=='idle')return false;
 const config={...ASHEN_DUEL_CONFIG,...overrides,windup:{...ASHEN_DUEL_CONFIG.windup,...overrides.windup},recovery:{...ASHEN_DUEL_CONFIG.recovery,...overrides.recovery},damage:{...ASHEN_DUEL_CONFIG.damage,...overrides.damage}};
 if(Array.isArray(overrides.phaseHp)&&!overrides.patterns)config.patterns=config.patterns.slice(0,overrides.phaseHp.length);
 if(!Array.isArray(config.phaseHp)||config.phaseHp.length<2||config.phaseHp.length>8||config.phaseHp.some(v=>!Number.isFinite(v)||v<1)||!['size','walkSpeed','lungeSpeed','transition','partyHpScale'].every(k=>Number.isFinite(config[k])&&config[k]>=0)||(!Array.isArray(config.patterns)||config.patterns.length!==config.phaseHp.length||!config.patterns.every(p=>Array.isArray(p)&&p.length&&p.every(k=>Object.hasOwn(ASHEN_DUEL_CONFIG.windup,k)))))return false;
 if(['windup','recovery','damage'].some(k=>Object.values(config[k]).some(v=>!Number.isFinite(v)||v<0)))return false;
 s.baseConfig=config;s.config=config;s.boss=actor(config);return true;
}
const liveModes=new Set(['ready','windup','strike','recovery','approach','transition']);
const eligible=(g,p)=>inAshenRoom(g,p)&&p.hp>0&&!p.spectator&&!p.lobbyDisconnected&&!p.broomMount&&!p.wingHover&&!p.controlledFollowerId&&inArena(p);
const activePlayers=(g,s)=>s.controlled?s.controlledTargets.filter(p=>p&&p.hp>0&&!p.defeated):expeditionPlayers(g).filter(p=>s.participants.has(p.id)&&eligible(g,p));
const hpFor=s=>Math.round(s.config.phaseHp[s.phase-1]*(1+s.config.partyHpScale*Math.max(0,s.participants.size-1)));
export function ashenDuelParticipant(g,p){return !!g.trainTest&&states.get(g.trainTest)?.participants.has(p.id);}
export function ashenDuelDown(g,p){return states.get(g.trainTest)?.down===p.id&&states.get(g.trainTest)?.mode==='salute';}
export function ashenPlayerDamageAllowed(g,p,source){
 if(expeditionRoom(g,p)!==ASHEN_ROOM)return true;
 const s=states.get(g.trainTest);
 return !!s&&liveModes.has(s.mode)&&s.mode!=='transition'&&s.mode!=='ready'&&s.participants.has(p.id)&&source===s.boss&&s.down!==p.id;
}
export function ashenCombatTargets(g,source,enemies){
 if(!roomActive(g))return null;
 const s=state(g),id=source?.owner??source?.id;
 return s&&liveModes.has(s.mode)&&s.mode!=='ready'&&s.mode!=='transition'&&s.participants.has(id)?(enemies||[]).filter(e=>e===s.boss&&e.hp>0):[];
}
export function ashenPrompt(g,p){
 if(!inAshenRoom(g,p)||p.hp<=0||p.ui)return '';
 const s=ashenDuelState(g);if(!s)return '';
 if(dist(p,s.boss)>66)return '';
 if(s.mode==='idle')return 'TALK TO THE ASHEN WARDEN · CHOOSE FORM';
 if(liveModes.has(s.mode)&&!s.participants.has(p.id))return 'ASK TO JOIN THE DUEL';
 return '';
}
export function interactAshenDuel(g,p){
 if(!ashenPrompt(g,p))return false;
 p.ui={shop:'npc-dialogue',ashenDuelMenu:true,index:0,ownerDevice:p.device};p.consumeInput=true;p.interactUsed=true;p.charge=0;return true;
}
export function ashenMenuView(g,p){
 const s=ashenDuelState(g),idle=s?.mode==='idle',join=s&&liveModes.has(s.mode)&&!s.participants.has(p.id),tier=bossChallengeTier(p,ASHEN_CHALLENGE_KEY),profile=bossChallengeProfile(tier);
 const npc={name:s?.config.name||ASHEN_DUEL_CONFIG.name,title:idle?ASHEN_NAME:(ASHEN_DUEL_FORM_LABELS[s?.boss?.ashenForm]||ASHEN_NAME)};
 if(p.ui?.ashenFeedback)return ashenFeedbackView(p.ui,state(g)?.feedback.get(p.id)||{tier,won:false,phase:1},npc,p,s?.config.phaseNames||ASHEN_DUEL_CONFIG.phaseNames);
 return {npc,text:idle?`I guard this ring, not your journey. Your next duel is ${bossChallengeLabel(tier)} (health ${Math.round(profile.health*100)}%, speed ${Math.round(profile.speed*100)}%, damage ${Math.round(profile.damage*100)}%). Read the gold warning, dodge the committed strike, then counter while my guard is open. My strikes scale with your vitality; armor still softens them. Choose one of my three forms. All share the same test and calibration. If any challenger falls, I will end the match and heal your party.`:join?`This match is ${bossChallengeLabel(s.tier||0)}, chosen by its host. Join only by your own choice. Spectators cannot be harmed.`:'The ring is resting. Return when I stand at my post.',choices:[...(idle?[{label:'Duel Original Warden',action:'ashen-challenge'},{label:'Duel Human-rig Warden',action:'ashen-challenge:human'},{label:'Duel Captain-rig Warden',action:'ashen-challenge:captain'}]:join?[{label:'Join the duel',action:'ashen-challenge'}]:[]),{label:'Leave peacefully',action:'close'}]};
}
export function ashenMenuAction(g,p,action){
 const ui=p.ui;if(!ui?.ashenDuelMenu||ui.ownerDevice!==p.device)return false;
 const view=ashenMenuView(g,p),choices=view.choices;
 if(['next','down','prev','up'].includes(action)){ui.index=(ui.index+choices.length+(['next','down'].includes(action)?1:-1))%choices.length;return true;}
 if(action==='use')action=choices[ui.index]?.action;
 if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
 if(ui.ashenFeedback){
  const s=state(g),pending=s?.feedback.get(p.id),result=pending&&ashenFeedbackAction(ui,pending,p,action,s.config.phaseNames);
  if(!result)return true;
  if(result.changed)g.persist?.();
  if(result.done){s.feedback.delete(p.id);p.ui=null;p.consumeInput=true;sound(g,'ui',p);g.message?.('Next duel: '+bossChallengeLabel(bossChallengeTier(p,ASHEN_CHALLENGE_KEY))+'. Your choices apply on the next challenge.');}
  return true;
 }
 if(action==='close'){p.ui=null;p.consumeInput=true;return true;}
 if(action?.startsWith('ashen-challenge')&&choices.some(c=>c.action===action)&&dist(p,state(g).boss)<=70&&startAshenDuel(g,p,action.split(':')[1]||'original')){p.ui=null;p.consumeInput=true;}return true;
}
export function startAshenDuel(g,p,form='original'){
 if(!ASHEN_DUEL_FORMS.includes(form))return false;
 const s=state(g);if(!roomActive(g)||!s||!eligible(g,p)||s.participants.has(p.id)||dist(p,s.boss)>70)return false;
 const first=s.mode==='idle';
 if(!first&&!liveModes.has(s.mode))return false;
 if(first){const tier=bossChallengeTier(p,ASHEN_CHALLENGE_KEY),round=configFor(s,tier,p);s.feedback.clear();Object.assign(s,{mode:'ready',phase:1,tier,host:p.id,round,config:ashenPhaseConfig(round,1),telemetry:ashenTelemetry(),interludePhase:0,performance:null,timer:1.35,phaseDuration:1.35,pattern:0,turn:0,down:null,won:false,hazards:[],move:null,guardHit:null,impact:null});s.boss={...actor(s.config,form),id:g.nextId++,state:'hunt',faction:'enemy',unattackable:true};g.enemies.push(s.boss);startPerformance(g,s,'entrance',s.timer);}
 const oldMax=s.boss.maxHp,oldHp=s.boss.hp;
 s.participants.set(p.id,{x:p.x,y:p.y,hp:p.hp,mana:p.mana});
 s.boss.maxHp=hpFor(s);s.boss.hp=first?s.boss.maxHp:Math.max(1,Math.round(oldHp/oldMax*s.boss.maxHp));
 p.ui=null;p.consumeInput=true;
 g.message?.(first?(ASHEN_DUEL_FORM_LABELS[s.boss.ashenForm]+' accepts. Prepare to duel.'):'Another challenger has joined by choice.');
 return true;
}
function clearShots(g,s){
 const ids=new Set([...s.participants.keys(),s.boss.id]);
 for(const k of ['spells','arrows','boomerangs','rifleShots','traps','fireballs'])if(Array.isArray(g[k]))g[k]=g[k].filter(a=>!ids.has(a.owner??a.ownerId));
}
function endDuel(g,s,won,fallen=null){
 sound(g,won?'win':'defeat',s.boss);s.mode='salute';s.down=fallen?.id??null;s.salute=fallen?.id??activePlayers(g,s)[0]?.id??null;s.won=won;s.hazards=[];s.move=null;s.impact=null;s.boss.unattackable=true;s.boss.state='idle';s.timer=0;s.performance=null;clearShots(g,s);
}
export function ashenKnockout(g,p){
 const s=states.get(g.trainTest);if(!s||!roomActive(g)||!liveModes.has(s.mode)||!s.participants.has(p.id))return false;
 p.hp=1;p.invuln=Math.max(p.invuln||0,2);p.attack=0;p.charge=0;delete p.deathFall;
 endDuel(g,s,false,p);return true;
}
function heal(g,s){
 for(const p of expeditionPlayers(g))if(s.participants.has(p.id)){p.hp=p.maxHp||100;p.mana=p.maxMana??p.mana;p.invuln=Math.max(p.invuln||0,1);p.stun=0;p.frozen=0;p.ui=null;p.attack=0;p.charge=0;delete p.deathFall;}
}
function reset(g,s){g.enemies=(g.enemies||[]).filter(e=>e!==s.boss&&!e.ashenDuelBoss);s.mode='idle';s.phase=1;s.tier=0;s.config=s.baseConfig||ASHEN_DUEL_CONFIG;s.pattern=0;s.participants.clear();s.hazards=[];s.move=null;s.impact=null;s.guardHit=null;s.lastMove=null;s.down=null;s.approachTarget=null;s.performance=null;s.round=null;s.telemetry=null;s.boss=actor(s.config);}
export function ashenBeforeTravel(g,travellers,to){
 const s=states.get(g.trainTest);if(!s||to?.room===ASHEN_ROOM||!travellers.some(p=>s.participants.has(p.id)))return;
 heal(g,s);clearShots(g,s);reset(g,s);
}
export function ashenSnapshotPlayer(p,train){
 const s=states.get(train),previous=s&&(liveModes.has(s.mode)||s.mode==='salute')?s.participants.get(p.id):null;
 return previous?{...p,...previous,ui:null,attack:0,charge:0,jumpHeight:0,groundHeight:0,moving:false,walking:false}:p;
}
export function ashenSnapshotActors(actors,train){
 const s=states.get(train);if(!actors)return {};
 const ret={};
 if(actors.enemies?.some(e=>e.ashenDuelBoss))ret.enemies=actors.enemies.filter(e=>!e.ashenDuelBoss);
 if(s?.participants.size)for(const k of ['spells','arrows','boomerangs','rifleShots','traps','fireballs'])if(Array.isArray(actors[k]))ret[k]=actors[k].filter(a=>!s.participants.has(a.owner??a.ownerId)&&a.owner!==s.boss.id);
 return ret;
}
export function damageAshenBoss(target,amount,context){
 const g=context?.g,s=g&&states.get(g.trainTest),owner=context?.p?.id??context?.shot?.owner;
 if(!s||target!==s.boss||!s.participants.has(owner)||!liveModes.has(s.mode)||s.mode==='ready'||s.mode==='transition'||target.unattackable||!Number.isFinite(amount)||amount<=0)return 0;
 const previousHp=target.hp,p=expeditionPlayers(g).find(v=>v.id===owner),open=s.mode==='recovery';
 // A guard angle rewards flank attacks even when no counter window is open.
 // Limit single-hit spikes only through an explicit braced guard. Recovery
 // accepts the player's complete build damage plus a visible counter bonus.
 const d=p?unit(target,p):{x:target.faceX,y:target.faceY},rear=d.x*target.faceX+d.y*target.faceY<-.35;
 const factor=open?1.55:rear?.68:.30,guardCap=open?Infinity:target.maxHp*(rear?.13:.075);
 const hit=Math.min(previousHp,amount*factor,guardCap);if(owner===s.host){ashenObserve(s,'damageDealt',hit,s.lastMove);if(open)ashenObserve(s,'counters',1,s.lastMove);}target.hp=Math.max(1,previousHp-hit);target.flash=open?.18:.08;
 s.guardHit={age:0,life:.25,rear,open,x:target.x,y:target.y,dir:d};
 sound(g,open?'energyBladeHit':rear?'bladeContact':'shield',target);
 g.effects?.push({x:target.x,y:target.y-55,text:open?'COUNTER '+Math.round(hit):rear?String(Math.round(hit)):'GUARD '+Math.round(hit),color:open?'#e8ffc2':rear?'#f3d3a7':'#9dafc5',life:.65});
 if(hit>=previousHp){
  if(s.phase<s.config.phaseHp.length){s.phase++;s.config=ashenPhaseConfig(s.round,s.phase);s.mode='transition';s.timer=s.config.transition;s.phaseDuration=s.timer;s.move=null;s.hazards=[];s.impact={kind:'phase',x:target.x,y:target.y,age:0,life:1.2,r:126};s.guardHit=null;s.pattern=0;s.approachTarget=null;target.moving=false;target.jumpHeight=0;target.unattackable=true;target.maxHp=hpFor(s);target.hp=target.maxHp;startPerformance(g,s,'phase'+Math.min(4,s.phase),s.timer);g.message?.('Stance '+s.phase+': '+phaseName(s)+'.');}
  else endDuel(g,s,true);
 }
 return hit;
}
function walk(b,target,dt,speed,stop=0){
 const d=dist(b,target);if(d<=stop+.5){b.moving=false;return true;}
 const dir=unit(b,target),delta=Math.min(d-stop,speed*dt),next=point(b.x+dir.x*delta,b.y+dir.y*delta);
 Object.assign(b,next,{faceX:dir.x,faceY:dir.y,moving:true});b.step+=delta*.13;return d<=stop+delta+.5;
}
function target(g,s){const list=activePlayers(g,s);if(!list.length)return null;return list[s.turn++%list.length];}
const GROUND_ATTACKS=new Set(['slam','ring','smoke']);
function hit(g,s,p,amount,kind='blade'){
 if(!p||!liveModes.has(s.mode)||!s.participants.has(p.id))return;
 if(p.dashTime>0||GROUND_ATTACKS.has(kind)&&(p.jumpHeight||0)>17){if(p.id===s.host)ashenObserve(s,'evaded',1,kind);return;}
 if(p.invuln>0)return;
 const before=p.hp,hpScale=clamp(.35+.65*Math.max(100,p.maxHp||100)/100,1,5),armor=Math.max(0,stat(p,'armor')||0);g.hurt(p,amount*hpScale+armor*.35,s.boss);if(p.hp<before){if(p.id===s.host){ashenObserve(s,'hits',1,kind);ashenObserve(s,'damageTaken',before-p.hp,kind);if(s.telemetry)s.telemetry.lowestHpRatio=Math.min(s.telemetry.lowestHpRatio,p.hp/Math.max(1,p.maxHp));}sound(g,'energyBladeHit',p);}
}
function around(g,s,x,y,r,damage,seen,kind){
 for(const p of activePlayers(g,s)){if(!liveModes.has(s.mode))break;if(!seen.has(p.id)&&Math.hypot(p.x-x,p.y-y)<=r){seen.add(p.id);hit(g,s,p,damage,kind);}}
}
function sector(g,s,move,range,damage){
 const b=s.boss;
 for(const p of activePlayers(g,s)){if(!liveModes.has(s.mode))break;const dx=p.x-b.x,dy=p.y-b.y,d=Math.hypot(dx,dy);if(d<=range&&(d<1||(dx*move.dir.x+dy*move.dir.y)/Math.max(1,d)>.28))hit(g,s,p,damage,'combo');}
}
function impact(g,s,kind,x,y,r,dir=null,life=.46,cue='arenaLandingHeavy'){
 s.impact={kind,x,y,r,dir,age:0,life};sound(g,cue,{x,y});
}
function beginMove(g,s,name,t){
 const b=s.boss,d=unit(b,t),goal=name==='retreat'?pointFor(s,b.x-d.x*120,b.y-d.y*120):name==='lunge'?pointFor(s,b.x+d.x*s.config.lungeSpeed*shape.lungeDuration,b.y+d.y*s.config.lungeSpeed*shape.lungeDuration):['sweep','ring','cross'].includes(name)?{x:b.x,y:b.y}:pointFor(s,t.x,t.y);
 ashenObserve(s,'attempts',1,name);s.move={name,dir:d,goal,start:{x:b.x,y:b.y},swing:0,seen:new Set(),elapsed:0,committed:false,hitAt:0};
 Object.assign(b,{faceX:d.x,faceY:d.y,state:'windup',moving:false});s.mode='windup';s.timer=s.config.windup[name];s.phaseDuration=s.timer;s.lastMove=name;delete s.approachTarget;if(name!=='retreat'){sound(g,'castRise',b);if(['lunge','combo','sweep'].includes(name))sound(g,'energyBladeIgnite',b);}
 if(name==='rain'){
  const offset=s.turn%3;s.hazards=[];
  for(let row=0;row<5;row++)for(let col=0;col<7;col++){
   const x=105+col*55+(s.controlledOrigin?.x||0),y=125+row*51+(s.controlledOrigin?.y||0);
   if((col+row+offset)%3===0)continue;
   s.hazards.push({kind:'blade',x,y,r:23,age:0,delay:s.config.windup.rain+.16+((col+row)%3)*.24,life:1.2,impacted:false,seen:new Set()});}
  // Up to two clearly warned target circles close stationary safe camping;
  // their positions are fixed at tell start, not homing.
  for(const p of activePlayers(g,s).slice(0,2))if(!s.hazards.some(h=>dist(h,p)<28))s.hazards.push({kind:'blade',...pointFor(s,p.x,p.y),r:25,age:0,delay:s.config.windup.rain+.38,life:1.2,impacted:false,seen:new Set()});
 }

}
function recovery(s,name){s.lastSwing=Math.max(0,(s.move?.swing||1)-1);s.mode='recovery';s.timer=s.config.recovery[name];s.phaseDuration=s.timer;s.lastMove=name;s.boss.state='recover';s.boss.moving=false;s.boss.jumpHeight=0;s.move=null;}
function tickHazards(g,s,dt){
 let bladeSound=false;for(const h of s.hazards){if(!liveModes.has(s.mode))break;h.age+=dt;if(h.age<h.delay)continue;
  if(h.kind==='blade'&&!h.impacted){h.impacted=true;if(!bladeSound){sound(g,'bladeContact',h);bladeSound=true;}around(g,s,h.x,h.y,h.r,s.config.damage.rain,h.seen,'rain');}
  if(h.kind==='smoke'&&h.age<h.delay+h.life){
   for(const p of activePlayers(g,s)){if(!liveModes.has(s.mode))break;if(dist(h,p)<=h.r&&h.age>=(h.cooldowns.get(p.id)||0)){h.cooldowns.set(p.id,h.age+.9);hit(g,s,p,s.config.damage.smoke,'smoke');}}
  }
 }
 s.hazards=s.hazards.filter(h=>h.age<h.delay+h.life);
}
export function tickAshenDuel(g,dt){
 const s=state(g);if(!roomActive(g)||!s)return;
 dt=clamp(dt,0,.05);if(s.guardHit){s.guardHit.age+=dt;if(s.guardHit.age>=s.guardHit.life)s.guardHit=null;}if(s.impact){s.impact.age+=dt;if(s.impact.age>=s.impact.life)s.impact=null;}const b=s.boss;b.flash=Math.max(0,(b.flash||0)-dt);
 if(s.mode==='idle'){const phase=(g.time||0)%8;b.faceX=phase<4?0:.35;b.faceY=1;return;}
 if(s.mode==='salute'){
  const p=expeditionPlayers(g).find(p=>p.id===s.salute&&inAshenRoom(g,p));
  if(!p||walk(b,p,dt,s.config.walkSpeed,34)){if(!s.performance)startPerformance(g,s,s.won?'victory':'defeat',.85);s.timer+=dt;if(advancePerformance(g,s,dt)){s.performance=null;g.message?.(s.won?'You have bested all my stances. Thank you for the challenge.':'Thank you for the challenge, traveler. Rise restored.');sound(g,'heal',b);heal(g,s);s.mode='return';s.timer=0;
   const host=expeditionPlayers(g).find(q=>q.id===s.host&&inAshenRoom(g,q)&&q.hp>0&&!q.spectator&&!q.lobbyDisconnected);
   // Only the initiating challenger calibrates their next version. The party
   // may leave or decline; the live encounter never changes under their feet.
   if(host){s.feedback.set(host.id,{tier:s.tier,won:s.won,phase:s.phase,telemetry:structuredClone(s.telemetry||ashenTelemetry())});host.ui={shop:'npc-dialogue',ashenDuelMenu:true,ashenFeedback:true,ashenFeedbackTier:s.tier,index:0,ownerDevice:host.device};host.consumeInput=true;}
   g.persist?.();}}
  return;
 }
 if(s.mode==='return'){if(walk(b,HOME,dt,s.config.walkSpeed,1))reset(g,s);return;}
 if(!activePlayers(g,s).length){endDuel(g,s,false);return;}
 if(s.mode!=='transition'&&s.mode!=='ready')ashenObserve(s,'seconds',dt,s.move?.name||s.lastMove);
 tickHazards(g,s,dt);if(!liveModes.has(s.mode))return;
 s.timer=Math.max(0,s.timer-dt);
 if(s.mode==='transition'||s.mode==='ready'){advancePerformance(g,s,dt);if(s.timer<=0){s.performance=null;s.mode='approach';b.unattackable=false;}return;}
 if(s.mode==='recovery'){if(s.timer<=0){
  // One short authored flourish per stance after an ordinary punish window.
  // Wait for all existing hazards to finish: this cannot hide a pending hit.
  if(s.pattern>=2&&s.interludePhase!==s.phase&&!s.hazards.length){s.interludePhase=s.phase;s.mode='ready';s.timer=.70;s.phaseDuration=.70;b.unattackable=true;b.state='idle';startPerformance(g,s,'mid'+Math.min(4,s.phase),s.timer);}
  else{s.mode='approach';b.state='hunt';}
 }return;}
 if(s.mode==='approach'){
  const t=activePlayers(g,s).find(p=>p.id===s.approachTarget)||target(g,s);if(!t)return;s.approachTarget=t.id;
  const sequence=s.config.patterns[s.phase-1],next=sequence[s.pattern%sequence.length];
  const range=next==='combo'?73:next==='lunge'?170:['sweep','ring'].includes(next)?86:next==='cross'?165:next==='slam'?150:Infinity;
  if(dist(b,t)>range){b.state='hunt';walk(b,t,dt,s.config.walkSpeed,range-8);return;}
  s.pattern++;beginMove(g,s,next,t);return;
 }
 advanceAshenMove(g,s,dt);
}

function advanceAshenMove(g,s,dt){
 const b=s.boss;
 const m=s.move;if(!m){s.mode='approach';return;}
 if(s.mode==='windup'&&s.timer<=0){
  s.mode='strike';m.elapsed=0;m.committed=false;b.state='attack';b.attack=.3;
  const durations={lunge:shape.lungeDuration,combo:.40,slam:shape.slamDuration,smoke:.38,rain:.90,retreat:.42,sweep:.48,ring:.52,cross:.52};
  const hits={lunge:.06,combo:.18,slam:shape.slamDuration-.035,smoke:.20,rain:0,retreat:0,sweep:.24,ring:.26,cross:.27};
  s.timer=durations[m.name];m.hitAt=hits[m.name];s.phaseDuration=s.timer;m.seen.clear();
  if(m.name==='lunge'||m.name==='retreat')sound(g,'dashWhoosh',b);
  else if(m.name==='slam')sound(g,'jump',b);
  else if(m.name==='combo'||m.name==='sweep')sound(g,'energyBladeSwing',b);
  return;
 }
 if(s.mode!=='strike')return;
 m.elapsed+=dt;
 const progress=clamp(m.elapsed/Math.max(.001,s.phaseDuration),0,1);
 if(m.name==='lunge'){
  const ease=progress<.20?progress*progress*2.5:.1+(progress-.2)*1.125;const next=pointFor(s,m.start.x+(m.goal.x-m.start.x)*clamp(ease,0,1),m.start.y+(m.goal.y-m.start.y)*clamp(ease,0,1));if(!s.controlled)b.step+=dist(b,next)*.13;moveBoss(g,s,b,next);b.moving=true;
  if(m.elapsed>=m.hitAt){if(!m.committed){m.committed=true;impact(g,s,'lunge',b.x,b.y,shape.lungeRadius,m.dir,.30,'energyBladeSwing');}around(g,s,b.x,b.y,shape.lungeRadius,s.config.damage.lunge,m.seen,'lunge');}
 }else if(m.name==='slam'&&!m.committed){
  const arc=1-(1-progress)**2;moveBoss(g,s,b,pointFor(s,m.start.x+(m.goal.x-m.start.x)*arc,m.start.y+(m.goal.y-m.start.y)*arc));b.jumpHeight=Math.sin(progress*Math.PI)*64;
 }else if(m.name==='retreat'){
  const ease=1-(1-progress)**2;const next=pointFor(s,m.start.x+(m.goal.x-m.start.x)*ease,m.start.y+(m.goal.y-m.start.y)*ease);if(!s.controlled)b.step+=dist(b,next)*.13;moveBoss(g,s,b,next);b.moving=true;
 }
 if(s.mode!=='strike')return;
 if(!m.committed&&m.elapsed>=m.hitAt){
  m.committed=true;
  if(m.name==='combo'){impact(g,s,'combo',b.x,b.y,shape.comboRange,m.dir,.34,'bladeOutbound');sector(g,s,m,shape.comboRange,s.config.damage.combo);}
  else if(m.name==='slam'){moveBoss(g,s,b,m.goal);b.jumpHeight=0;impact(g,s,'slam',b.x,b.y,shape.slamRadius,m.dir,.65);around(g,s,b.x,b.y,shape.slamRadius,s.config.damage.slam,m.seen,'slam');}
  else if(m.name==='smoke'){impact(g,s,'smoke',m.goal.x,m.goal.y,shape.smokeRadius,m.dir,.42,'magic');s.hazards.push({kind:'smoke',...m.goal,r:shape.smokeRadius,age:0,delay:.55,life:3.5,cooldowns:new Map()});if(s.hazards.filter(h=>h.kind==='smoke').length>2)s.hazards.splice(s.hazards.findIndex(h=>h.kind==='smoke'),1);}
  else if(m.name==='rain')sound(g,'magic',b);
  else if(m.name==='sweep'){impact(g,s,'sweep',b.x,b.y,shape.sweepRadius,m.dir,.52,'energyBladeSwing');around(g,s,b.x,b.y,shape.sweepRadius,s.config.damage.sweep,m.seen,'sweep');}
  else if(m.name==='ring'||m.name==='cross'){
   impact(g,s,m.name,b.x,b.y,m.name==='ring'?shape.ringOuter:shape.crossRange,m.dir,.60,'arenaLandingHeavy');
   for(const p of activePlayers(g,s)){if(!liveModes.has(s.mode))break;const dx=p.x-b.x,dy=p.y-b.y,d=Math.hypot(dx,dy),along=dx*m.dir.x+dy*m.dir.y,side=-dx*m.dir.y+dy*m.dir.x;
    if(m.name==='ring'?d>=shape.ringInner&&d<=shape.ringOuter:(Math.abs(along)<=shape.crossRange&&Math.abs(side)<=shape.crossHalfWidth)||(Math.abs(side)<=shape.crossRange&&Math.abs(along)<=shape.crossHalfWidth))hit(g,s,p,s.config.damage[m.name],m.name);}
  }
 }
 if(s.mode!=='strike')return;
 if(s.timer<=0){
  if(m.name==='combo'&&++m.swing<Math.max(1,(s.phase>=4?3:s.phase>=2?3:2)+Math.sign(s.config.skillTier||0))){
   s.mode='windup';s.timer=Math.max(.36,.49*bossChallengeProfile(s.tier||0).tell*(s.config.comboTellScale||1));s.phaseDuration=s.timer;b.state='windup';m.committed=false;m.elapsed=0;sound(g,'castRise',b);
   const t=target(g,s);if(t){m.dir=unit(b,t);b.faceX=m.dir.x;b.faceY=m.dir.y;}
  }else recovery(s,m.name);
 }

}

// Controlled presentation uses the very same authoritative windup, hit
// geometry, hazards and recovery. It is deliberately detached from the
// room state, rewards and per-character challenge calibration.
const controlled=new WeakMap();
export const ASHEN_CONTROLLED_MOVES=Object.freeze(Object.keys(ASHEN_DUEL_CONFIG.windup));
export function controlledAshenPresentation(a){return controlled.get(a)||null;}
export function beginControlledAshenAttack(g,a,target,move='combo'){
 if(!a?.ashenForm||!ASHEN_DUEL_FORMS.includes(a.ashenForm)||a.controlledBy==null||a.hp<=0||!target||target.hp<=0||!ASHEN_CONTROLLED_MOVES.includes(move)||controlled.has(a))return false;
 const s={controlled:true,controlledOrigin:{x:a.x-CENTER.x,y:a.y-CENTER.y},controlledTargets:[target],boss:a,config:ASHEN_DUEL_CONFIG,phase:1,tier:0,mode:'approach',timer:0,turn:0,participants:new Map([[target.id,{}]]),hazards:[],pattern:0,guardHit:null,impact:null};
 controlled.set(a,s);beginMove(g,s,move,target);return true;
}
export function tickControlledAshenAttack(g,a,dt,targets=[]){
 const s=controlled.get(a);if(!s)return false;
 dt=clamp(dt,0,.05);s.controlledTargets=targets.filter(p=>p&&p.hp>0);s.participants=new Map(s.controlledTargets.map(p=>[p.id,{}]));
 if(a.hp<=0||a.frozen>0||a.stun>0||a.sleeping>0){controlled.delete(a);a.jumpHeight=0;a.moving=false;a.attack=0;return false;}
 if(s.impact){s.impact.age+=dt;if(s.impact.age>=s.impact.life)s.impact=null;}
 tickHazards(g,s,dt);s.timer=Math.max(0,s.timer-dt);
 if(s.mode==='recovery'){
  if(s.timer>0||s.hazards.length)return true;
  a.jumpHeight=0;a.moving=false;a.attack=0;a.state='idle';controlled.delete(a);return false;
 }
 advanceAshenMove(g,s,dt);return true;
}
