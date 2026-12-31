import {expeditionRoom,expeditionPlayers} from './expedition-player-layers.mjs';
import {hearthBlocks} from './floo-footprint.mjs';

export const ASHEN_ROOM='ashen-duel-sanctum';
export const ASHEN_NAME='Ashen Sanctum';
export const ASHEN_BOUNDS=Object.freeze({x:0,y:0,w:540,h:420,left:0,top:0,right:540,bottom:420});
export const ASHEN_HEARTH=Object.freeze({id:ASHEN_ROOM,room:ASHEN_ROOM,name:ASHEN_NAME,x:65,y:62,lit:true,footprint:Object.freeze({halfWidth:24,back:32,front:5}),approach:Object.freeze({x:65,y:76}),landing:Object.freeze({x:65,y:98})});
const HOME=Object.freeze({x:270,y:134}), CENTER=Object.freeze({x:270,y:225}), TAU=Math.PI*2;
export const ASHEN_DUEL_CONFIG=Object.freeze({
 name:'The Ashen Warden',phaseHp:[280,360],partyHpScale:.35,size:105,walkSpeed:93,lungeSpeed:240,
 windup:{lunge:.75,combo:.55,slam:1.02,smoke:.8,rain:1.15,retreat:.28},
 recovery:{lunge:.8,combo:.72,slam:1.1,smoke:.72,rain:1.05,retreat:.22},
 damage:{lunge:24,combo:18,slam:28,smoke:10,rain:20,retreat:0},transition:1.35,
 patterns:[['lunge','combo','slam','smoke'],['rain','lunge','combo','slam','smoke','retreat','lunge']]
});
const states=new WeakMap(),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const unit=(a,b)=>{const d=dist(a,b)||1;return {x:(b.x-a.x)/d,y:(b.y-a.y)/d};};
const point=(x,y)=>({x:clamp(x,35,505),y:clamp(y,85,385)});
const inArena=p=>p&&p.x>=32&&p.x<=508&&p.y>=85&&p.y<=385;
export const inAshenRoom=(g,p)=>!p?.room&&expeditionRoom(g,p)===ASHEN_ROOM;
const roomActive=g=>g.trainTest?.design?.activeRoom===ASHEN_ROOM;
export function ashenBlocked(x,y,r=7,from){
 return x<20+r||x>520-r||y<36+r||y>404-r||hearthBlocks(ASHEN_HEARTH,x,y,r,from);
}
function actor(config){return {...HOME,id:'ashen-warden-idle',name:config.name,kind:'golem',boss:true,ashenDuelBoss:true,hp:1,maxHp:1,unattackable:true,faceX:0,faceY:1,step:0,attack:0,flash:0,jumpHeight:0,state:'idle'};}
function state(g){
 const t=g.trainTest;if(!t)return null;
 if(!states.has(t))states.set(t,{mode:'idle',phase:1,config:ASHEN_DUEL_CONFIG,boss:actor(ASHEN_DUEL_CONFIG),participants:new Map(),hazards:[],timer:0,pattern:0,turn:0});
 return states.get(t);
}
export function ashenDuelState(g){
 if(!roomActive(g))return null;
 const mirror=g.trainTest?.networkMirror&&g.ashenDuelPresentation;
 return mirror?{...mirror,participants:new Map(mirror.participants.map(id=>[id,null]))}:state(g);
}
export function ashenPresentation(g){
 const s=states.get(g.trainTest);if(!s)return null;
 return {mode:s.mode,phase:s.phase,timer:s.timer,config:{name:s.config.name,size:s.config.size,lungeSpeed:s.config.lungeSpeed,windup:s.config.windup,recovery:s.config.recovery,transition:s.config.transition},lastMove:s.lastMove,phaseDuration:s.phaseDuration,impact:s.impact,boss:{...s.boss},participants:[...s.participants.keys()],move:s.move?{name:s.move.name,dir:s.move.dir,goal:s.move.goal,elapsed:s.move.elapsed,swing:s.move.swing,start:s.move.start}:null,hazards:s.hazards.map(({kind,x,y,r,age,delay,life,impacted})=>({kind,x,y,r,age,delay,life,impacted}))};
}
export function configureAshenDuel(g,overrides={}){
 const s=state(g);if(!s||s.mode!=='idle')return false;
 const config={...ASHEN_DUEL_CONFIG,...overrides,windup:{...ASHEN_DUEL_CONFIG.windup,...overrides.windup},recovery:{...ASHEN_DUEL_CONFIG.recovery,...overrides.recovery},damage:{...ASHEN_DUEL_CONFIG.damage,...overrides.damage}};
 if(!Array.isArray(config.phaseHp)||config.phaseHp.length!==2||config.phaseHp.some(v=>!Number.isFinite(v)||v<1)||!['size','walkSpeed','lungeSpeed','transition','partyHpScale'].every(k=>Number.isFinite(config[k])&&config[k]>=0)||(!Array.isArray(config.patterns)||config.patterns.length!==2||!config.patterns.every(p=>Array.isArray(p)&&p.length&&p.every(k=>Object.hasOwn(config.windup,k)))))return false;
 if(['windup','recovery','damage'].some(k=>Object.values(config[k]).some(v=>!Number.isFinite(v)||v<0)))return false;
 s.config=config;s.boss=actor(config);return true;
}
const liveModes=new Set(['ready','windup','strike','recovery','approach','transition']);
const eligible=(g,p)=>inAshenRoom(g,p)&&p.hp>0&&!p.spectator&&!p.lobbyDisconnected&&!p.broomMount&&!p.wingHover&&!p.controlledFollowerId&&inArena(p);
const activePlayers=(g,s)=>expeditionPlayers(g).filter(p=>s.participants.has(p.id)&&eligible(g,p));
const hpFor=s=>Math.round(s.config.phaseHp[s.phase-1]*(1+s.config.partyHpScale*Math.max(0,s.participants.size-1)));
export function ashenDuelParticipant(g,p){return !!g.trainTest&&states.get(g.trainTest)?.participants.has(p.id);}
export function ashenDuelDown(g,p){return states.get(g.trainTest)?.down===p.id&&states.get(g.trainTest)?.mode==='salute';}
export function ashenPlayerDamageAllowed(g,p,source){
 if(expeditionRoom(g,p)!==ASHEN_ROOM)return true;
 const s=states.get(g.trainTest);
 return !!s&&liveModes.has(s.mode)&&s.mode!=='transition'&&s.participants.has(p.id)&&source===s.boss&&s.down!==p.id;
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
 if(s.mode==='idle')return 'TALK TO THE ASHEN WARDEN';
 if(liveModes.has(s.mode)&&!s.participants.has(p.id))return 'ASK TO JOIN THE DUEL';
 return '';
}
export function interactAshenDuel(g,p){
 if(!ashenPrompt(g,p))return false;
 p.ui={shop:'npc-dialogue',ashenDuelMenu:true,index:0,ownerDevice:p.device};p.consumeInput=true;p.interactUsed=true;p.charge=0;return true;
}
export function ashenMenuView(g,p){
 const s=ashenDuelState(g),idle=s?.mode==='idle',join=s&&liveModes.has(s.mode)&&!s.participants.has(p.id);
 return {npc:{name:s?.config.name||ASHEN_DUEL_CONFIG.name,title:ASHEN_NAME},text:idle?'I guard this ring, not your journey. Ask for a duel if you wish. If any challenger falls, I will end the match and heal your party.':join?'This match is agreed. You may join only by your own choice. Spectators cannot be harmed.':'The ring is resting. Return when I stand at my post.',choices:[...(idle||join?[{label:idle?'Ask to duel':'Join the duel',action:'ashen-challenge'}]:[]),{label:'Leave peacefully',action:'close'}]};
}
export function ashenMenuAction(g,p,action){
 const ui=p.ui;if(!ui?.ashenDuelMenu||ui.ownerDevice!==p.device)return false;
 const view=ashenMenuView(g,p),choices=view.choices;
 if(['next','down','prev','up'].includes(action)){ui.index=(ui.index+choices.length+(['next','down'].includes(action)?1:-1))%choices.length;return true;}
 if(action==='use')action=choices[ui.index]?.action;
 if(action?.startsWith('choice:'))action=choices[Number(action.slice(7))]?.action;
 if(action==='close'){p.ui=null;p.consumeInput=true;return true;}
 if(action==='ashen-challenge'&&choices.some(c=>c.action===action)&&dist(p,state(g).boss)<=70&&startAshenDuel(g,p)){p.ui=null;p.consumeInput=true;}return true;
}
export function startAshenDuel(g,p){
 const s=state(g);if(!roomActive(g)||!s||!eligible(g,p)||s.participants.has(p.id)||dist(p,s.boss)>70)return false;
 const first=s.mode==='idle';
 if(!first&&!liveModes.has(s.mode))return false;
 if(first){Object.assign(s,{mode:'ready',phase:1,timer:1.25,pattern:0,turn:0,down:null,hazards:[],move:null});s.boss={...actor(s.config),id:g.nextId++,state:'hunt',faction:'enemy',unattackable:true};g.enemies.push(s.boss);}
 const oldMax=s.boss.maxHp,oldHp=s.boss.hp;
 s.participants.set(p.id,{x:p.x,y:p.y,hp:p.hp,mana:p.mana});
 s.boss.maxHp=hpFor(s);s.boss.hp=first?s.boss.maxHp:Math.max(1,Math.round(oldHp/oldMax*s.boss.maxHp));
 p.ui=null;p.consumeInput=true;
 g.message?.(first?'The Ashen Warden accepts. Prepare to duel.':'Another challenger has joined by choice.');
 return true;
}
function clearShots(g,s){
 const ids=new Set([...s.participants.keys(),s.boss.id]);
 for(const k of ['spells','arrows','boomerangs','rifleShots','traps','fireballs'])if(Array.isArray(g[k]))g[k]=g[k].filter(a=>!ids.has(a.owner??a.ownerId));
}
function endDuel(g,s,won,fallen=null){
 s.mode='salute';s.down=fallen?.id??null;s.salute=fallen?.id??activePlayers(g,s)[0]?.id??null;s.won=won;s.hazards=[];s.move=null;s.impact=null;s.boss.unattackable=true;s.boss.state='idle';s.timer=0;clearShots(g,s);
}
export function ashenKnockout(g,p){
 const s=states.get(g.trainTest);if(!s||!roomActive(g)||!liveModes.has(s.mode)||!s.participants.has(p.id))return false;
 p.hp=1;p.invuln=Math.max(p.invuln||0,2);p.attack=0;p.charge=0;delete p.deathFall;
 endDuel(g,s,false,p);return true;
}
function heal(g,s){
 for(const p of expeditionPlayers(g))if(s.participants.has(p.id)){p.hp=p.maxHp||100;p.mana=p.maxMana??p.mana;p.invuln=Math.max(p.invuln||0,1);p.stun=0;p.frozen=0;p.ui=null;p.attack=0;p.charge=0;delete p.deathFall;}
}
function reset(g,s){g.enemies=(g.enemies||[]).filter(e=>e!==s.boss&&!e.ashenDuelBoss);s.mode='idle';s.participants.clear();s.hazards=[];s.move=null;s.impact=null;s.lastMove=null;s.down=null;s.boss=actor(s.config);}
export function ashenBeforeTravel(g,travellers,to){
 const s=states.get(g.trainTest);if(!s||to?.room===ASHEN_ROOM||!travellers.some(p=>s.participants.has(p.id)))return;
 heal(g,s);clearShots(g,s);reset(g,s);
}
export function ashenSnapshotPlayer(p,train){
 const previous=states.get(train)?.participants.get(p.id);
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
 const previousHp=target.hp,hit=Math.min(previousHp,amount*(s.mode==='recovery'?1.25:1));target.hp=Math.max(1,previousHp-hit);target.flash=.2;
 g.effects?.push({x:target.x,y:target.y-55,text:String(Math.round(hit)),color:'#fff0cb',life:.65});
 if(hit>=previousHp){
  if(s.phase===1){s.phase=2;s.mode='transition';s.timer=s.config.transition;s.move=null;s.hazards=[];target.unattackable=true;target.maxHp=hpFor(s);target.hp=target.maxHp;g.message?.('Second stance: the Warden summons a field of spectral blades.');}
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
function hit(g,s,p,amount){
 if(!p||!liveModes.has(s.mode)||!s.participants.has(p.id)||p.jumpHeight>12||p.invuln>0||p.dashTime>0)return;
 g.hurt(p,amount,s.boss);
}
function around(g,s,x,y,r,damage,seen){
 for(const p of activePlayers(g,s)){if(!liveModes.has(s.mode))break;if(!seen.has(p.id)&&Math.hypot(p.x-x,p.y-y)<=r){seen.add(p.id);hit(g,s,p,damage);}}
}
function sector(g,s,move,range,damage){
 const b=s.boss;
 for(const p of activePlayers(g,s)){if(!liveModes.has(s.mode))break;const dx=p.x-b.x,dy=p.y-b.y,d=Math.hypot(dx,dy);if(d<=range&&(dx*move.dir.x+dy*move.dir.y)/Math.max(1,d)>.28)hit(g,s,p,damage);}
}
function beginMove(g,s,name,t){
 const b=s.boss,d=unit(b,t),goal=name==='retreat'?point(b.x-d.x*120,b.y-d.y*120):point(t.x,t.y);
 s.move={name,dir:d,goal,start:{x:b.x,y:b.y},swing:0,seen:new Set(),elapsed:0};
 Object.assign(b,{faceX:d.x,faceY:d.y,state:'windup',moving:false});s.mode='windup';s.timer=s.config.windup[name];s.phaseDuration=s.timer;s.lastMove=name;delete s.approachTarget;
 if(name==='rain'){
  const offset=s.turn%3;s.hazards=[];
  for(let y=125;y<=355;y+=55)for(let x=105;x<=435;x+=55){if((Math.round(x/55)+Math.round(y/55)+offset)%3===0)continue;
   s.hazards.push({kind:'blade',x,y,r:21,age:0,delay:s.config.windup.rain+((Math.round(x/55)+Math.round(y/55))%4)*.16,life:2.4,impacted:false,seen:new Set()});}
 }
}
function recovery(s,name){s.mode='recovery';s.timer=s.config.recovery[name];s.phaseDuration=s.timer;s.lastMove=name;s.boss.state='recover';s.boss.moving=false;s.boss.jumpHeight=0;s.move=null;}
function tickHazards(g,s,dt){
 for(const h of s.hazards){h.age+=dt;if(h.age<h.delay)continue;
  if(h.kind==='blade'&&!h.impacted){h.impacted=true;around(g,s,h.x,h.y,h.r,s.config.damage.rain,h.seen);}
  if(h.kind==='smoke'&&h.age<h.delay+h.life){
   for(const p of activePlayers(g,s)){if(!liveModes.has(s.mode))break;if(dist(h,p)<=h.r&&h.age>=(h.cooldowns.get(p.id)||0)){h.cooldowns.set(p.id,h.age+1);hit(g,s,p,s.config.damage.smoke);}}
  }
 }
 s.hazards=s.hazards.filter(h=>h.age<h.delay+h.life);
}
export function tickAshenDuel(g,dt){
 const s=state(g);if(!roomActive(g)||!s)return;
 dt=clamp(dt,0,.05);if(s.impact){s.impact.age+=dt;if(s.impact.age>=s.impact.life)s.impact=null;}const b=s.boss;b.flash=Math.max(0,(b.flash||0)-dt);
 if(s.mode==='idle'){const phase=(g.time||0)%8;b.faceX=phase<4?0:.35;b.faceY=1;return;}
 if(s.mode==='salute'){
  const p=expeditionPlayers(g).find(p=>p.id===s.salute&&inAshenRoom(g,p));
  if(!p||walk(b,p,dt,s.config.walkSpeed,34)){s.timer+=dt;if(s.timer>=.5){g.message?.(s.won?'You have bested my two stances. Thank you for the challenge.':'Thank you for the challenge, traveler. Rise restored.');heal(g,s);s.mode='return';s.timer=0;}}
  return;
 }
 if(s.mode==='return'){if(walk(b,HOME,dt,s.config.walkSpeed,1))reset(g,s);return;}
 if(!activePlayers(g,s).length){endDuel(g,s,false);return;}
 tickHazards(g,s,dt);if(!liveModes.has(s.mode))return;
 s.timer=Math.max(0,s.timer-dt);
 if(s.mode==='transition'||s.mode==='ready'){if(s.timer<=0){s.mode='approach';b.unattackable=false;}return;}
 if(s.mode==='recovery'){if(s.timer<=0)s.mode='approach';return;}
 if(s.mode==='approach'){
  const t=activePlayers(g,s).find(p=>p.id===s.approachTarget)||target(g,s);if(!t)return;s.approachTarget=t.id;
  const sequence=s.config.patterns[s.phase-1],next=sequence[s.pattern%sequence.length];
  if((next==='combo'&&dist(b,t)>77)||(next==='lunge'&&dist(b,t)>180)){walk(b,t,dt,s.config.walkSpeed,70);return;}
  s.pattern++;beginMove(g,s,next,t);return;
 }
 const m=s.move;if(!m){s.mode='approach';return;}
 if(s.mode==='windup'&&s.timer<=0){
  s.mode='strike';m.elapsed=0;b.state='attack';b.attack=.3;
  if(m.name==='lunge'){s.timer=.48;m.seen.clear();}
  else if(m.name==='combo'){sector(g,s,m,90,s.config.damage.combo);if(s.mode!=='strike')return;m.swing++;s.timer=.3;}
  else if(m.name==='slam')s.timer=.55;
  else if(m.name==='smoke'){s.hazards.push({kind:'smoke',...m.goal,r:35,age:0,delay:.75,life:3,cooldowns:new Map()});if(s.hazards.filter(h=>h.kind==='smoke').length>3)s.hazards.splice(s.hazards.findIndex(h=>h.kind==='smoke'),1);recovery(s,m.name);}
  else if(m.name==='rain')s.timer=.64;
  else if(m.name==='retreat')s.timer=.42;
  s.phaseDuration=s.timer;
  return;
 }
 if(s.mode!=='strike')return;
 m.elapsed+=dt;
 if(m.name==='lunge'){
  const next=point(b.x+m.dir.x*s.config.lungeSpeed*dt,b.y+m.dir.y*s.config.lungeSpeed*dt);Object.assign(b,next,{moving:true});
  around(g,s,b.x,b.y,29,s.config.damage.lunge,m.seen);if(s.mode==='strike'&&s.timer<=0)recovery(s,m.name);
 }else if(m.name==='combo'&&s.timer<=0){
  if(m.swing<(s.phase===2?3:2)){s.mode='windup';s.timer=.38;s.phaseDuration=s.timer;b.state='windup';const t=target(g,s);if(t){m.dir=unit(b,t);b.faceX=m.dir.x;b.faceY=m.dir.y;}}
  else recovery(s,m.name);
 }else if(m.name==='slam'){
  const progress=clamp(m.elapsed/.55,0,1);Object.assign(b,point(m.start.x+(m.goal.x-m.start.x)*progress,m.start.y+(m.goal.y-m.start.y)*progress),{jumpHeight:Math.sin(progress*Math.PI)*44});
  if(s.timer<=0){b.jumpHeight=0;s.impact={x:b.x,y:b.y,age:0,life:.42,r:79};around(g,s,b.x,b.y,79,s.config.damage.slam,m.seen);if(s.mode==='strike')recovery(s,m.name);}
 }else if(m.name==='retreat'){
  const progress=clamp(m.elapsed/.42,0,1),ease=1-(1-progress)**2;const next=point(m.start.x+(m.goal.x-m.start.x)*ease,m.start.y+(m.goal.y-m.start.y)*ease);b.step+=dist(b,next)*.13;Object.assign(b,next,{moving:true});if(s.timer<=0)recovery(s,m.name);
 }else if(m.name==='rain'&&s.timer<=0)recovery(s,m.name);
}
