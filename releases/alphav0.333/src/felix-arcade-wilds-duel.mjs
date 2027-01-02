import {drawDuelRosterBackdrop} from './felix-arcade-title-art.mjs';
// Wilds Duel — original Wildbound fighting cabinet. No upstream graphics/audio.
// MIT adaptation of YokosukaJS animata.js (c) 2018 Allen Ussher;
// https://github.com/allenu/YokosukaJS/tree/e5c2af9037d0ad3af88e1807aeb0b340c0809ddb
// Full notice embedded below.
import * as art from './felix-arcade-sprite-art.mjs';
import {DUEL_MOVES,duelMoveFor,duelOverlap,duelRect,duelAttackBox,duelHurtboxes,resolveDuelPush,recordDuelDirection,duelMotion} from './felix-arcade-wilds-duel-combat.mjs';
import {drawWildsDuelFighter} from './felix-arcade-wilds-duel-fighters.mjs';
import {duelFighterProfile} from './felix-arcade-wilds-duel-profiles.mjs';
import {WILDS_DUEL_MODERN,normalizeDuelScheme,modernDuelChain,isModernDuelCommand,modernDuelMove} from './felix-arcade-wilds-duel-controls.mjs';
import {decideDuelCPU,duelAIInterval,duelAILevel} from './felix-arcade-wilds-duel-ai.mjs';
export const WILDS_DUEL_WIDTH=384,WILDS_DUEL_HEIGHT=216;
const W=384,H=216,FLOOR=181,MAX_STEP=1/60,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),round=Math.round;
const rng=seed=>{let n=(Number(seed)||0xa75b92a)>>>0;const roll=()=>{n=(n+0x6d2b79f5)>>>0;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};roll.state=()=>n;roll.restore=v=>{n=v>>>0;};return roll;};
const clone=v=>JSON.parse(JSON.stringify(v));
const finite=(v,lo,hi)=>Number.isFinite(v)&&v>=lo&&v<=hi;
export const WILDS_DUEL_FIGHTERS=Object.freeze([
 {id:'hero',name:'EXPLORER',tag:'BALANCED',speed:120,hp:100,scale:4,color:'#a9ce87',light:8,heavy:16,reach:33,special:'SUNBURST'},
 {id:'skeleton',name:'BONE GUARD',tag:'KICKS',speed:104,hp:100,scale:4,color:'#e8cb9c',light:9,heavy:19,reach:38,special:'BONE CHARM'},
 {id:'werewolf',name:'MOON RAIDER',tag:'GRAPPLE',speed:98,hp:110,scale:4,color:'#d5a47c',light:10,heavy:23,reach:35,special:'MOON POUNCE'},
 {id:'skeleton_wizard',name:'ASH MAGUS',tag:'RANGED',speed:108,hp:92,scale:4,color:'#cbb1e8',light:7,heavy:15,reach:32,special:'ASH ORB'},
 {id:'imp',name:'EMBER IMP',tag:'COMBO',speed:148,hp:92,scale:4,color:'#edab80',light:7,heavy:14,reach:30,special:'EMBER BOLT'},
 {id:'golem',name:'STONE WARDEN',tag:'TANK',speed:82,hp:132,scale:4.5,color:'#a6b6af',light:12,heavy:25,reach:34,special:'FAULT WAVE'},
].map(Object.freeze));
// Adapted NextActorState: transition groups, input match and frame progression.
// The four native sprite clip states are advanced via the upstream data-driven
// state transition pattern, independent of combat frame data.
const ANIM={groups:{moving:['idle','walk','attack','death']},default_state:'idle',states:{
 idle:{frames:[0,1,2,3],next:'idle'},walk:{frames:[0,1,2,3],next:'walk'},attack:{frames:[0,1,2,3],next:'attack'},death:{frames:[0,1,2,3],next:'death'}
},transitions:['idle','walk','attack','death'].map(s=>({from:'moving',input:[s],to:s}))};
function nextActorState(model,actor,inputs){
 const groups=Object.keys(model.groups).filter(g=>model.groups[g].includes(actor.state_name));
 const transition=model.transitions.find(t=>(t.from==='any'||groups.includes(t.from)||t.from===actor.state_name)&&inputs.some(n=>t.input.includes(n))&&!(t.excluding||[]).some(n=>n===actor.state_name||groups.includes(n)));
 const s=transition?.to||actor.state_name,state=model.states[s]||model.states[model.default_state];
 const index=s===actor.state_name?actor.frame_index+1:0;
 return {...actor,state_name:s,frame_index:index>=state.frames.length?0:index};
}
const ARMS=DUEL_MOVES;
export const WILDS_DUEL_ATTACKS=Object.freeze([{id:'light',pad:2,key:'KeyZ',label:'X LP',name:'Light punch'},{id:'medium',pad:3,key:'KeyX',label:'Y MP',name:'Medium punch'},{id:'heavy',pad:5,key:'KeyC',label:'RB HP',name:'Heavy punch'},{id:'lightKick',pad:0,key:'KeyJ',label:'A LK',name:'Light kick'},{id:'mediumKick',pad:6,key:'KeyK',label:'LT MK',name:'Medium kick'},{id:'heavyKick',pad:7,key:'KeyL',label:'RT HK',name:'Heavy kick'},{id:'special',pad:4,key:'KeyV',label:'LB SP',name:'Special move'}].map(Object.freeze));
const LEVELS=['HOLLOW ARCHIVE','IRONWOOD COURTYARD','MOONLIT RUINS'];
const input=v=>({x:clamp(Number(v?.x)||0,-1,1),y:clamp(Number(v?.y)||0,-1,1),a:!!(v?.action||v?.fire),b:!!v?.secondary,attack:WILDS_DUEL_ATTACKS.some(a=>a.id===v?.attack)||isModernDuelCommand(v?.attack)?v.attack:null,attackPulse:!!v?.attackPulse});
function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(round(x),round(y),Math.max(1,round(w)),Math.max(1,round(h)))}
function text(c,s,x,y,size=9,col='#f4dcab',align='left'){
 c.font='bold '+size+'px monospace';c.textAlign=align;c.textBaseline='top';c.fillStyle='#151625';c.fillText(s,round(x)+1,round(y)+1);c.fillStyle=col;c.fillText(s,round(x),round(y));
}
function ellipse(c,x,y,rx,ry,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
function border(c,x,y,w,h,col){rect(c,x,y,w,1,col);rect(c,x,y+h-1,w,1,col);rect(c,x,y,1,h,col);rect(c,x+w-1,y,1,h,col);}
function fallback(c,f,x,y,scale,face,flash){
 const col=flash?'#fff2c8':f.color;
 rect(c,x-5*scale,y-19*scale,10*scale,9*scale,'#25252e');rect(c,x-4*scale,y-18*scale,8*scale,6*scale,col);rect(c,x-4*scale,y-10*scale,8*scale,7*scale,col);
 rect(c,x-5*scale,y-3*scale,4*scale,3*scale,'#25252e');rect(c,x+1*scale,y-3*scale,4*scale,3*scale,'#25252e');rect(c,x+(face>0?2:-3)*scale,y-16*scale,2*scale,2*scale,'#f8ebbc');
}
export function createWildsDuelGame({canvas=null,seed=0x7c5331,highScore=0,onStateChange=null,onHighScore=null,players=1,assets=null,onSound=null,difficulty='normal'}={}){
 let ctx=canvas?.getContext?.('2d')||null;if(canvas){canvas.width=W;canvas.height=H;if(ctx)ctx.imageSmoothingEnabled=false;}
 const initialSeed=Number(seed)||0x7c5331;let aiDifficulty=duelAILevel(difficulty);
 let backgroundCache=null;let disposed=false,atlas=assets?.atlas||assets?.sprites||null,terrain=assets?.terrain||null;
 const pending=[];if(!atlas&&canvas)pending.push(art.loadArcadeSpriteAtlas().then(v=>{if(!disposed)atlas=v}));if(!terrain&&canvas)pending.push(art.loadArcadeTerrainAtlas().then(v=>{if(!disposed)terrain=v}));
 const assetsReady=Promise.allSettled(pending);
 let random=rng(initialSeed),count=players===2?2:1,selected=[0,1],schemes=['modern','modern'],selAxis=[0,0],mode='title',fighters=[],time=0,roundTime=60,round=1,wins=[0,0],score=0,p2Score=0,high=Math.max(0,Math.floor(Number(highScore)||0)),phase='ready',phaseTime=0,attract=0,hitstop=0,shake=0,shots=[],effects=[],winner=null,roundWinner=null,signature='',aiClock=0,aiInput={},arena=0,stageSelection=-1;
 const emitSound=id=>{try{onSound?.(id)}catch{}};
 const kickKind=k=>/kick|sweep|roundhouse|^low$/i.test(k);
 function makeFighter(i){
  const cfg=WILDS_DUEL_FIGHTERS[selected[i]];
  return {id:i,cfg,x:i===0?112:272,y:FLOOR,vx:0,vy:0,face:i===0?1:-1,hp:cfg.hp,maxHp:cfg.hp,stun:0,blockstun:0,knockdown:0,wakeInv:0,landRecovery:0,dirs:[],flash:0,guard:false,crouch:false,attack:null,combo:0,comboTimer:0,hitChain:0,energy:45,anim:{state_name:'idle',frame_index:0},animClock:0,lastA:false,lastB:false,lastUp:false,jumpBuffer:0,lastAttack:null,buffer:null,bufferTime:0,grounded:true,lastDir:0,tapDir:0,tapTimer:0,dash:0,dashCd:0,guardAge:1,parry:0,hitLabel:'',labelTime:0,trail:[],aiStyle:i===0?'human':cfg.tag};
 }
 function getState(){return {title:'WILDS DUEL',mode,resultTitle:mode==='won'?'VICTORY':mode==='lost'?(count===2?'PLAYER TWO VICTORY':'DEFEAT'):undefined,resultAction:['won','lost'].includes(mode)?'FIGHTER SELECT':undefined,players:count,score,playerScores:[score,p2Score],highScore:high,time,round,roundTime:Math.ceil(roundTime),roundPhase:phase,wins:[...wins],winner,roundWinner,arena,arenaName:LEVELS[arena],stageSelection,stageName:stageSelection<0?'RANDOM':LEVELS[stageSelection],selection:[...selected],controlSchemes:[...schemes],fighterNames:selected.map(i=>WILDS_DUEL_FIGHTERS[i].name),hp:fighters[0]?.hp??WILDS_DUEL_FIGHTERS[selected[0]].hp,maxHp:fighters[0]?.maxHp??WILDS_DUEL_FIGHTERS[selected[0]].hp,p2Hp:fighters[1]?.hp??WILDS_DUEL_FIGHTERS[selected[1]].hp,p2MaxHp:fighters[1]?.maxHp??WILDS_DUEL_FIGHTERS[selected[1]].hp,energy:Math.floor(fighters[0]?.energy??45),attackKinds:fighters.map(f=>f.attack?.kind||null),choices:[]};}
 function notify(force=false){if(!onStateChange||disposed)return;let s=getState(),k=JSON.stringify([s.mode,s.players,s.score,s.playerScores,s.highScore,s.round,s.roundTime,s.roundPhase,s.arena,s.stageSelection,s.wins,s.winner,s.selection,s.controlSchemes,s.hp,s.p2Hp,s.energy]);if(force||k!==signature){signature=k;onStateChange(s)}}
 function setupRound(){fighters=[makeFighter(0),makeFighter(1)];roundTime=60;phase='ready';phaseTime=1.18;shots=[];effects=[];hitstop=shake=aiClock=0;aiInput={};roundWinner=null;}
 function setPlayerCount(n){if(disposed||![1,2].includes(n)||mode==='playing'||mode==='paused')return false;count=n;notify(true);return true;}
 function selectFighter(player,index){if(mode!=='title'||disposed||player<0||player>1)return false;selected[player]=((index%WILDS_DUEL_FIGHTERS.length)+WILDS_DUEL_FIGHTERS.length)%WILDS_DUEL_FIGHTERS.length;notify(true);return true;}
 function setControlScheme(side,value){if(mode!=='title'||disposed||![0,1].includes(side))return false;schemes[side]=normalizeDuelScheme(value);notify(true);return true;}
 function cycleStage(){if(mode!=='title')return false;stageSelection=(stageSelection+2)%4-1;notify(true);return true;}
 function selectFighterAt(x,y,player=0){if(mode!=='title'||x<30||x>354||y<47||y>174)return false;const col=clamp(Math.floor((x-30)/108),0,2),row=clamp(Math.floor((y-47)/64),0,1);return selectFighter(player,row*3+col);}
 function start(s=initialSeed){if(disposed)return false;random=rng(s);mode='playing';round=1;wins=[0,0];score=p2Score=time=0;winner=null;arena=stageSelection<0?Math.floor(random()*LEVELS.length):stageSelection;setupRound();notify(true);return true}
 function restart(){return start(initialSeed);}
 function setPaused(v=true){if(disposed)return false;if(v&&mode==='playing'){mode='paused';notify(true);return true}if(!v&&mode==='paused'){mode='playing';fighters.forEach(f=>{f.lastA=f.lastB=f.lastUp=false;f.jumpBuffer=0;f.lastAttack=null;});notify(true);return true}return false}
 function burst(x,y,col,n=14){for(let i=0;i<n&&effects.length<100;i++){const a=random()*Math.PI*2,s=30+random()*90,t=.17+random()*.28;effects.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t,max:t,col});}}
 function finish(w){winner=w;mode=w===0?'won':'lost';emitSound('duel-match-win');if(w===0)score+=1000+Math.round(roundTime*10);else if(count===2)p2Score+=1000+Math.round(roundTime*10);high=Math.max(score,high);onHighScore?.({score,highScore:high,playerScores:[score,p2Score],won:w===0,winner:w,players:count});notify(true);}
 function finishRound(w){if(phase!=='fight'&&phase!=='ko')return;emitSound('duel-round-win');roundWinner=w;if(w!==null)wins[w]++;if(w===0)score+=500;else if(w===1&&count===2)p2Score+=500;phase='result';phaseTime=1.75;shots=[];notify(true);}
 // A knock-out locks the already-decided round but preserves gravity and
 // momentum until both fighters have landed and the defeated body settles.
 function beginKO(w){
  if(phase!=='fight')return;roundWinner=w;phase='ko';phaseTime=.32;shots=[];
  for(const f of fighters){f.attack=null;f.buffer=null;f.bufferTime=0;f.jumpBuffer=0;f.guard=false;f.crouch=false;f.dash=0;f.trail=[];f.hitLabel='';f.labelTime=0;f.koImpact=false;if(f.hp>0&&f.grounded)f.vx=0;}
  notify(true);
 }
 function settleKO(dt){
  let grounded=true;for(const f of fighters){
   const airborne=!f.grounded||f.vy<0||f.y<FLOOR-.01;
   f.flash=Math.max(0,f.flash-dt);f.labelTime=Math.max(0,f.labelTime-dt);
   if(airborne){f.grounded=false;f.vy+=590*dt;f.y+=f.vy*dt;if(f.y>=FLOOR){f.y=FLOOR;f.vy=0;f.grounded=true;}}
   f.x=clamp(f.x+f.vx*dt,18,W-18);f.vx*=Math.pow(f.grounded?.0001:.16,dt);
   if(f.grounded&&f.hp<=0&&!f.koImpact){f.koImpact=true;emitSound('duel-ko-impact');burst(f.x,FLOOR-3,'#d0b59b',12);shake=Math.max(shake,2);}
   if(!f.grounded)grounded=false;
   if(f.hp<=0)f.anim={state_name:'death',frame_index:0};
  }
  if(grounded){phaseTime=Math.max(0,phaseTime-dt);if(phaseTime<=0){for(const f of fighters){f.vx=f.vy=0;f.y=FLOOR;f.grounded=true;}finishRound(roundWinner);}}
 }
 function returnToTitle(){
  if(disposed||!['won','lost'].includes(mode))return false;
  mode='title';fighters=[];shots=[];effects=[];phase='ready';phaseTime=0;winner=roundWinner=null;wins=[0,0];round=1;score=p2Score=time=0;roundTime=60;hitstop=shake=aiClock=0;aiInput={};selAxis=[0,0];notify(true);return true;
 }
 function request(f,kind){
  if(kind==='modernDash'){if(f.hp<=0||f.knockdown>0)return false;if(f.stun>0||f.landRecovery>0||f.attack||!f.grounded){f.buffer=kind;f.bufferTime=.18;return false;}if(f.dashCd>0)return false;const dir=f.lastDir||f.face;f.tapDir=dir;f.dash=.16;f.dashCd=.48;f.vx=dir*f.cfg.speed*duelFighterProfile(f.cfg.id).dash;f.trail.push({x:f.x,y:f.y,life:.18});f.buffer=null;f.bufferTime=0;return true;}
  if(!ARMS[kind]||f.hp<=0||f.knockdown>0)return false;
  if(f.stun>0||f.landRecovery>0){f.buffer=kind;f.bufferTime=.14;return false;}
  if(f.attack){
   const a=f.attack,canCancel=a.hitResult==='hit'&&a.t>=a.def.start&&(a.def.cancel?.includes(kind)||schemes[f.id]==='modern'&&(modernDuelChain(a.kind,kind)||a.kind==='rising'&&!f.grounded&&kind==='air'));
   if(!canCancel){const chainReady=a.def.cancel?.includes(kind)||schemes[f.id]==='modern'&&modernDuelChain(a.kind,kind);if(chainReady&&a.t>=a.def.start-.083||a.t>=a.def.start+a.def.active-.065||a.t>=a.def.total-.15){f.buffer=kind;f.bufferTime=.20;}return false;}
  }
  const cost=kind==='special'?30:kind==='rising'?20:0;
  if(cost&&f.energy<cost){f.hitLabel='NEED METER';f.labelTime=.45;return false;}
  f.energy-=cost;
  const combo=f.comboTimer>0?Math.min(5,f.combo+1):1;
  f.combo=combo;f.comboTimer=.60;f.buffer=null;f.bufferTime=0;f.dash=0;
  f.attack={kind,def:duelMoveFor(f.cfg,kind),t:0,hit:false,hitResult:null,face:f.face,combo};
  f.guard=false;f.crouch=['low','sweep','lowRoundhouse','crouchJab','crouchCross'].includes(kind);return true;
 }
 function chooseAttack(f,other,k,v){
  if(isModernDuelCommand(k))return schemes[f.id]==='modern'?modernDuelMove(f,k,v):null;
  if(k==='special')return k;
  if(k==='heavy'&&f.grounded&&v.y>.45)return 'uppercut';
  const motion=f.grounded?duelMotion(f.dirs,time):null;
  if(motion&&f.energy>=(motion==='rising'?20:30)){f.dirs=[];return motion;}
  const kick=k.endsWith('Kick');
  if(!f.grounded)return k==='heavyKick'?'airHeavyKick':kick?'airKick':k==='heavy'?'airHeavy':'air';
  if(v.y>.45)return {light:'crouchJab',medium:'crouchCross',heavy:'uppercut',lightKick:'low',mediumKick:'sweep',heavyKick:'lowRoundhouse'}[k]||k;
  if(k==='heavy'&&v.x*f.face>.55&&Math.abs(other.x-f.x)<34&&other.grounded&&!other.knockdown)return 'throw';
  return k;
 }
 function deal(attacker,target,kind,combo=1,sourceX=attacker.x,levelOverride=null){
  if(target.hp<=0||target.wakeInv>0||target.knockdown>0&&target.grounded)return;
  const cfg=attacker.cfg,a=attacker.attack,d=duelMoveFor(cfg,kind),level=levelOverride||d.level;
  const front=Math.sign(sourceX-target.x)===target.face;
  const blocked=level!=='throw'&&target.guard&&target.grounded&&front&&(level==='mid'||(level==='high'&&!target.crouch)||(level==='low'&&target.crouch));
  const counter=!blocked&&target.attack&&target.attack.t<target.attack.def.start;
  const perfect=blocked&&target.guardAge<.11;
  const chaining=target.stun>0&&!target.blockstun;
  let damage=Math.round(cfg.light*(d.damage??1)*(1+Math.max(0,cfg.heavy/cfg.light-1.8)*.22));
  if(kind==='special')damage+=2;
  if(cfg.tag==='KICKS'&&(/kick|sweep|roundhouse|low$/i.test(kind)))damage+=2;
  if(cfg.tag==='GRAPPLE'&&kind==='throw')damage+=6;
  if(counter)damage+=2;
  if(chaining)damage=Math.max(2,Math.round(damage*Math.max(.55,1-(attacker.hitChain||0)*.12)));
  if(blocked)damage=perfect?0:kind==='special'?Math.min(Math.max(0,target.hp-1),Math.max(1,Math.floor(damage*.14))):0;
  if(a&&a.kind===kind)a.hitResult=blocked?'block':'hit';
  emitSound(blocked?(perfect?'duel-parry':'duel-block'):kind==='throw'?'duel-throw':kind==='special'||kind==='rising'?'duel-special-hit':kickKind(kind)?(/heavy|roundhouse|sweep/i.test(kind)?'duel-heavy-kick':'duel-kick'):/heavy|uppercut/i.test(kind)?'duel-heavy-punch':'duel-punch');
  if(perfect){target.parry=.30;target.energy=Math.min(100,target.energy+8);target.hitLabel='JUST GUARD';target.labelTime=.72;}
  else{target.hitLabel=blocked?'GUARD':counter?'COUNTER HIT':kind==='throw'?'THROW':kind==='rising'?'RISING STRIKE':kind==='special'?cfg.special:level==='low'?'LOW HIT':kind==='uppercut'?'RISING CUT':level==='high'?'AIR STRIKE':kind==='heavyKick'?'ROUNDHOUSE':kind==='heavy'?'HEAVY HIT':'';target.labelTime=.55;}
  target.hp=Math.max(0,target.hp-damage);target.blockstun=blocked?(perfect?.08:Math.min(.26,d.stun*.55)):0;
  target.stun=blocked?target.blockstun:d.stun+(counter?.07:0);target.flash=blocked?.04:.09;
  target.vx=(Math.sign(target.x-sourceX)||attacker.face)*d.force*(blocked?.38:1);
  if(!blocked){
   target.attack=null;target.buffer=null;target.guard=false;target.dash=0;
   if(d.launch){target.vy=-d.launch;target.grounded=false;}
   if(d.knockdown){const grounded=target.grounded&&target.knockdown<=0;target.knockdown=Math.max(target.knockdown,d.knockdown);target.stun=Math.max(target.stun,d.knockdown);if(grounded&&target.hp>0)emitSound('duel-knockdown');}
   attacker.energy=Math.min(100,attacker.energy+8);target.energy=Math.min(100,target.energy+6);attacker.hitChain=chaining?Math.min(8,attacker.hitChain+1):1;
   if(attacker.id===0)score+=damage*10;else if(count===2)p2Score+=damage*10;
  }else{attacker.hitChain=0;target.energy=Math.min(100,target.energy+3);}
  const strong=/heavy|roundhouse|sweep|special|rising|throw|uppercut/i.test(kind);
  hitstop=Math.max(hitstop,blocked?.033:strong?.067:.033);
  shake=blocked?1:kind==='heavy'||kind==='heavyKick'||kind==='special'||kind==='throw'?4:2;
  const impactX=sourceX===attacker.x?target.x+target.face*3:sourceX,impactY=target.y-(level==='low'?9:level==='high'?49:36);
  burst(impactX,impactY,blocked?'#a4e5f2':'#ffe3a5',blocked?7:strong?18:10);
  // Brief deterministic center spark: hitstop holds the contact pose, not a
  // lingering full-body white flash. Existing particle serialization format.
  if(effects.length<100)effects.push({x:impactX,y:impactY,vx:0,vy:0,t:.11,max:.11,col:blocked?'#baf4ff':'#fff3cc',contact:true,strong});
 }
 function cpu(f,other,dt){
  aiClock-=dt;if(aiClock>0){
   if(Number.isFinite(aiInput.targetX)&&aiInput.x&&Math.sign(aiInput.x)*(aiInput.targetX-f.x)<=2.2){
    aiInput={plan:'measure',x:0,y:0,a:false,b:false,attack:null,settled:true};
   }
   return aiInput;
  }
  aiClock=duelAIInterval(aiDifficulty,random);
  return aiInput=decideDuelCPU(f,other,shots,random,aiDifficulty,aiInput);
 }
 // A tap is captured even during hitstop, a late attack recovery, or the
 // short landing lockout. It is consumed only when actions are legal and
 // the feet are on the floor. Holding UP never auto-hops.
 function sampleJump(f,v,dt=0){
  const held=v.y<-(f.lastUp?.30:.42);
  if(held&&!f.lastUp)f.jumpBuffer=.145;
  else f.jumpBuffer=Math.max(0,(f.jumpBuffer||0)-dt);
  f.lastUp=held;
 }
 function move(f,other,v,dt){
  const profile=duelFighterProfile(f.cfg.id);
  f.flash=Math.max(0,f.flash-dt);f.labelTime=Math.max(0,f.labelTime-dt);f.parry=Math.max(0,f.parry-dt);f.tapTimer=Math.max(0,f.tapTimer-dt);f.dashCd=Math.max(0,f.dashCd-dt);f.dash=Math.max(0,f.dash-dt);
  f.stun=Math.max(0,f.stun-dt);f.blockstun=Math.max(0,f.blockstun-dt);f.landRecovery=Math.max(0,f.landRecovery-dt);f.wakeInv=Math.max(0,f.wakeInv-dt);
  if(f.knockdown>0){f.knockdown=Math.max(0,f.knockdown-dt);if(!f.knockdown){f.wakeInv=.15;f.landRecovery=.11;}}
  f.comboTimer=Math.max(0,f.comboTimer-dt);f.bufferTime=Math.max(0,f.bufferTime-dt);if(!f.comboTimer)f.hitChain=0;
  f.trail=f.trail.filter(t=>(t.life-=dt)>0);
  if(!f.attack&&f.stun<=0)f.face=Math.sign(other.x-f.x)||f.face;
  recordDuelDirection(f.dirs,v,f.face,time);const direction=Math.abs(v.x)>.65?Math.sign(v.x):0;
  if(!v.plan&&direction&&direction!==f.lastDir&&f.grounded&&!f.attack&&!f.stun&&!f.knockdown&&!f.landRecovery){
   if(f.tapTimer>0&&direction===f.tapDir&&f.dashCd<=0){f.dash=.16;f.dashCd=.48;f.tapTimer=0;f.trail.push({x:f.x,y:f.y,life:.18});}
   else{f.tapDir=direction;f.tapTimer=.23;}
  }f.lastDir=direction;
  const ae=v.a&&!f.lastA,be=v.b&&!f.lastB,direct=v.attack&&(v.attackPulse||v.attack!==f.lastAttack)?v.attack:null;
  f.lastA=v.a;f.lastB=v.b;sampleJump(f,v,dt);f.lastAttack=v.attack||null;
  f.grounded=f.y>=FLOOR-.5&&f.vy>=0;
  if(!f.attack)f.crouch=f.grounded&&v.y>.45&&!f.knockdown;
  const wasGuard=f.guard;f.guard=!f.attack&&!v.walkBack&&f.grounded&&v.x*f.face<-.3&&f.dash<=0&&!f.knockdown&&(!f.stun||f.blockstun>0);
  f.guardAge=f.guard?(wasGuard?f.guardAge+dt:0):1;
  const actionable=f.stun<=0&&!f.knockdown&&f.landRecovery<=0;
  if(actionable){
   const launchPursuit=schemes[f.id]==='modern'&&f.attack?.kind==='uppercut'&&f.attack.hitResult==='hit'&&f.attack.t>=f.attack.def.start;
   if(f.jumpBuffer>0&&f.grounded&&(!f.attack||launchPursuit)){if(launchPursuit)f.attack=null;f.jumpBuffer=0;f.vy=-profile.jump;f.grounded=false;f.crouch=false;f.guard=false;f.dash=0;f.vx=v.x*f.cfg.speed*.88;}
   if(direct)request(f,chooseAttack(f,other,direct,v));
   else if(ae)request(f,chooseAttack(f,other,'light',v));
   if(be&&!direct)request(f,!f.grounded?'air':f.crouch?'uppercut':v.x*f.face>.4?'special':'heavy');
   if(f.buffer&&f.bufferTime>0&&(!f.attack||f.attack.hitResult==='hit')){const k=f.buffer;if(k!=='modernDash'||!f.attack&&f.grounded&&f.dashCd<=0)request(f,k);}
   if(!f.attack){
    const desired=v.x*f.cfg.speed*(f.crouch?.18:f.guard?profile.guard:1),rate=f.grounded?(!desired||Math.sign(desired)!==Math.sign(f.vx)?profile.accel*1.9:profile.accel):profile.air;
    f.vx+=(desired-f.vx)*(1-Math.exp(-rate*dt));
    if(f.grounded&&!desired&&Math.abs(f.vx)<3)f.vx=0;
    if(f.dash>0){f.vx=f.tapDir*f.cfg.speed*profile.dash;if(f.trail.length<4&&Math.floor(f.dash*60)%3===0)f.trail.push({x:f.x,y:f.y,life:.15});}
   }else if(f.attack.kind==='special'&&['werewolf','skeleton'].includes(f.cfg.id)&&f.attack.t<.34){f.vx=f.attack.face*(f.cfg.id==='werewolf'?126:75);}
   else if(f.attack.kind==='rising'&&f.attack.t<f.attack.def.start&&f.grounded){f.vy=-165;f.grounded=false;f.vx=f.attack.face*32;}
   else if(f.grounded)f.vx*=Math.exp(-16*dt);
  }else{
   if(!f.knockdown&&(direct||ae||be)){f.buffer=direct?chooseAttack(f,other,direct,v):ae?chooseAttack(f,other,'light',v):!f.grounded?'air':f.crouch?'uppercut':v.x*f.face>.4?'special':'heavy';f.bufferTime=.16;}
   f.vx*=Math.pow(.04,dt);
  }
  const beforeX=f.x;f.x=clamp(f.x+f.vx*dt,18,W-18);
  if(f.grounded&&!f.attack&&!f.crouch){const stride=f.cfg.id==='golem'?43:f.cfg.id==='imp'?34:39;f.stepPhase=((f.stepPhase||0)+Math.abs(f.x-beforeX)*Math.PI*2/stride)%(Math.PI*2);}
  if(!f.grounded||f.vy<0){f.vy+=590*dt;f.y+=f.vy*dt;if(f.y>=FLOOR){if(f.knockdown>0&&f.hp>0)emitSound('duel-knockdown');f.y=FLOOR;f.vy=0;f.grounded=true;f.landRecovery=Math.max(f.landRecovery,f.attack?.def?.air ? .10 : .065);if(f.attack?.def.air)f.attack=null;}}
  if(f.attack){f.attack.t+=dt;if(f.attack.t>=f.attack.def.total){f.attack=null;if(f.buffer&&f.bufferTime>0){const k=f.buffer;f.buffer=null;request(f,k);}}}
  f.energy=Math.min(100,f.energy+dt*2.0);
  const clip=f.hp<=0?'death':f.attack?'attack':Math.abs(f.vx)>8&&!f.guard?'walk':'idle';f.animClock+=dt;
  if(f.animClock>(clip==='walk'?profile.walk:clip==='idle'?profile.idle:.10)||clip!==f.anim.state_name){f.animClock=0;f.anim=nextActorState(ANIM,f.anim,[clip]);}
 }
 function resolveAttacks(){
  const active=[];
  for(const f of fighters){
   const a=f.attack,box=duelAttackBox(f,a);if(!box)continue;
   const o=fighters[1-f.id];if(a.kind==='special'&&!['werewolf','skeleton'].includes(f.cfg.id)){
    a.hit=true;const isMagus=f.cfg.id==='skeleton_wizard',isImp=f.cfg.id==='imp',isStone=f.cfg.id==='golem';
    if(shots.length<8){emitSound('duel-projectile');shots.push({owner:f.id,x:f.x+a.face*20,y:f.y-(isStone?8:35),vx:a.face*(isStone?122:isMagus?146:isImp?225:186),t:2.0,col:f.cfg.color,r:isStone?9:isMagus?10:isImp?5:7,level:isStone?'low':'mid',style:isStone?'wave':isMagus?'orb':isImp?'spark':'burst'});}continue;
   }
   if(a.kind==='throw'&&(!o.grounded||o.knockdown>0||o.stun>0))continue;
   const boxes=duelHurtboxes(o),hit=boxes.some(h=>duelOverlap(box,h));if(hit){a.hit=true;active.push([f,o,a.kind,a.combo]);}else if(!a.sfxSwing){a.sfxSwing=true;emitSound(kickKind(a.kind)?'duel-kick-whiff':'duel-whiff');}
  }
  for(const [a,b,k,c] of active)deal(a,b,k,c);
 }
 function tick(dt,controls){
  time+=dt;shake=Math.max(0,shake-dt*20);
  for(let i=effects.length-1;i>=0;i--){let e=effects[i];e.t-=dt;e.x+=e.vx*dt;e.y+=e.vy*dt;if(e.t<=0)effects.splice(i,1);}
  if(hitstop>0){hitstop=Math.max(0,hitstop-dt);if(phase==='ko')return;const vs=[input(controls),input(controls.p2)];for(let i=0;i<count;i++){const f=fighters[i],v=vs[i],direct=v.attack&&(v.attackPulse||v.attack!==f.lastAttack)?v.attack:null;sampleJump(f,v);recordDuelDirection(f.dirs,v,f.face,time);const k=direct?chooseAttack(f,fighters[1-i],direct,v):v.a&&!f.lastA?chooseAttack(f,fighters[1-i],'light',v):v.b&&!f.lastB?(!f.grounded?'air':f.crouch?'uppercut':v.x*f.face>.4?'special':'heavy'):null;if(k&&!f.knockdown){f.buffer=k;f.bufferTime=.20;}f.lastAttack=v.attack||null;f.lastA=v.a;f.lastB=v.b;}return}
  if(phase==='ko'){settleKO(dt);return;}
  if(phase!=='fight'){if(phase==='ready'){const vs=[input(controls),input(controls.p2)];for(let i=0;i<count;i++){const f=fighters[i],v=vs[i];sampleJump(f,v,dt);const direct=v.attack&&(v.attackPulse||v.attack!==f.lastAttack)?v.attack:null;if(phaseTime<=.12){const k=direct?chooseAttack(f,fighters[1-i],direct,v):v.a&&!f.lastA?chooseAttack(f,fighters[1-i],'light',v):null;if(k){f.buffer=k;f.bufferTime=.17;}}f.lastAttack=v.attack||null;f.lastA=v.a;f.lastB=v.b;}}phaseTime-=dt;if(phaseTime<=0){if(phase==='ready'){phase='fight';phaseTime=0;emitSound('duel-round-start');}else if(wins.some(n=>n>=2)){finish(wins[0]>=2?0:1);}else{if(roundWinner!==null){round++;arena=(arena+1)%LEVELS.length;}setupRound();}}return}
  roundTime=Math.max(0,roundTime-dt);
  const a=fighters[0],b=fighters[1],p1=input(controls),p2=count===2?input(controls.p2):cpu(b,a,dt);
  move(a,b,p1,dt);move(b,a,p2,dt);
  resolveDuelPush(a,b,W);
  resolveAttacks();
  for(const s of shots){s.x+=s.vx*dt;s.t-=dt;}
  for(let i=shots.length-1;i>=0;i--){let s=shots[i];if(!s)continue;const j=shots.findIndex((v,k)=>k<i&&v.owner!==s.owner&&Math.abs(v.x-s.x)<(v.r||7)+(s.r||7)&&Math.abs(v.y-s.y)<(v.r||7)+(s.r||7));if(j>=0){emitSound('duel-clash');burst((s.x+shots[j].x)/2,(s.y+shots[j].y)/2,'#ead9ac',9);shots.splice(i,1);shots.splice(j,1);i--;}}
  for(let i=shots.length-1;i>=0;i--){let s=shots[i],o=fighters[1-s.owner];if(s.t<=0||s.x<0||s.x>W){shots.splice(i,1);continue;}
   const r=s.r||7,box=duelRect(s.x-r,s.y-r,s.x+r,s.y+r);if(duelHurtboxes(o).some(h=>duelOverlap(box,h))){deal(fighters[s.owner],o,'special',1,s.x-Math.sign(s.vx)*r,s.level);shots.splice(i,1);}
  }
  if(a.hp<=0||b.hp<=0||roundTime<=0){const ar=a.hp/a.maxHp,br=b.hp/b.maxHp;const w=Math.abs(ar-br)<.00001?null:ar>br?0:1;if(a.hp<=0||b.hp<=0)beginKO(w);else finishRound(w)}
 }
 function update(dt,controls={}){if(disposed)return getState();let t=clamp(Number(dt)||0,0,.15);
  if(mode==='title'){attract+=t;const arr=[input(controls),input(controls.p2)],side=controls.selectSide===1?1:0;for(let i=0;i<2;i++){let v=count===1?(i===side?arr[0]:input()):arr[i];let x=Math.abs(v.x)>.5?Math.sign(v.x):Math.abs(v.y)>.55?Math.sign(v.y)*3:0;if(x&&x!==selAxis[i])selectFighter(i,selected[i]+x);selAxis[i]=x;}return getState();}
  if(mode!=='playing')return getState();let sampled=controls;while(t>1e-7&&mode==='playing'){const h=Math.min(t,MAX_STEP);tick(h,sampled);t-=h;if(sampled===controls&&(controls.attackPulse||controls.p2?.attackPulse))sampled={...controls,attackPulse:false,p2:controls.p2?{...controls.p2,attackPulse:false}:undefined};}notify();return getState();}
 function sprite(c,cfg,x,y,face,clip='idle',frame=0,flash=false,scale=cfg.scale){
  if(!art.drawArcadeSprite(c,atlas,{id:cfg.id,x,y,direction:face>0?6:2,action:clip,frame,scale,flash}))fallback(c,cfg,x,y,scale,face,flash);
 }
 function polygon(c,points,col){c.fillStyle=col;c.beginPath();c.moveTo(Math.round(points[0][0]),Math.round(points[0][1]));for(const [x,y] of points.slice(1))c.lineTo(Math.round(x),Math.round(y));c.closePath();c.fill();}
 function arch(c,x,y,w,h,edge,inside){
  rect(c,x,y+10,w,h-10,edge);rect(c,x+3,y+5,w-6,h-5,edge);rect(c,x+7,y,w-14,h,edge);
  rect(c,x+5,y+15,w-10,h-15,inside);rect(c,x+9,y+9,w-18,h-9,inside);rect(c,x+13,y+6,w-26,h-6,inside);
 }
 function flame(c,x,y,col='#f6ce90'){
  const t=Math.floor(time*12+Math.abs(x))%4;rect(c,x-3,y+5,7,3,'#342934');rect(c,x-5,y+7,11,2,'#8a664d');
  polygon(c,[[x-4,y+4],[x-5,y],[x-2,y-5],[x,y-11-t],[x+2,y-5],[x+5,y-1],[x+3,y+4]],'#dc704c');
  polygon(c,[[x-2,y+4],[x-1,y-3],[x+1,y-7],[x+2,y-2],[x+3,y+4]],col);
  rect(c,x,y,1,3,'#fff5be');
 }
 function paintBackground(c,scroll){
  if(arena===0){ // vaulted library, stained glass and deep bookcase recesses
   rect(c,0,0,W,H,'#22283a');rect(c,0,36,W,117,'#393c4a');rect(c,0,44,W,3,'#4a4953');rect(c,0,150,W,5,'#59505a');
   for(let i=-1;i<7;i++){const x=Math.floor(i*84-scroll);arch(c,x,39,67,116,'#676068','#252c3a');
    rect(c,x+4,151,59,3,'#a09079');
    for(let j=0;j<5;j++){rect(c,x+1,65+j*16,3,1,'#94837c');rect(c,x+61,65+j*16,3,1,'#85776f');}
    rect(c,x+15,47,36,2,'#4d424c');
    if(i%3===1){arch(c,x+15,54,37,75,'#9a8268','#334f68');for(let n=0;n<4;n++){const y=68+n*13;rect(c,x+20,y,27,8,['#586b85','#8c75a0','#b98767','#586b85'][n]);rect(c,x+32,y,2,8,'#b9a67a');}rect(c,x+32,65,3,65,'#6b5755');}
    else {for(let sh=0;sh<4;sh++){const y=83+sh*16;rect(c,x+7,y+10,53,3,'#aa7753');rect(c,x+7,y+12,53,1,'#573a3b');let bx=x+9;for(let j=0;j<12&&bx<x+58;j++){let h=6+(i*7+sh*3+j*5+70)%5;let bw=3+(j%3===0?1:0);rect(c,bx,y+10-h,bw,h,['#ad825e','#708271','#7d566a','#597b8c','#c29f6b'][((j+i+sh+9)%5)]);rect(c,bx+1,y+11-h,1,1,'#dcbd84');bx+=bw+1;}}}
   }
   for(let i=0;i<4;i++){const x=11+i*123;rect(c,x,43,10,111,'#5e5761');rect(c,x+2,43,2,111,'#8c7c73');rect(c,x-3,42,16,5,'#a99479');rect(c,x-3,151,16,5,'#88746b');}
  }else if(arena===1){ // orange sky, balustrade, ornamental garden
   rect(c,0,0,W,H,'#313b54');rect(c,0,35,W,37,'#a16d67');rect(c,0,72,W,78,'#ca9476');
   ellipse(c,294-scroll*.25,79,29,29,'#eed4a5');
   for(let j=0;j<6;j++){const x=(j*89+9-scroll*.15)%W,y=49+j%3*10;rect(c,x,y,27+(j%3)*7,2,'#c48d80');rect(c,x+8,y-2,16,2,'#d7a18d');}
   for(let i=-1;i<6;i++){let x=i*92-scroll*.7;polygon(c,[[x-13,137],[x+1,109],[x+15,100],[x+27,77],[x+40,94],[x+57,92],[x+73,115],[x+110,137]],'#697b74');}
   for(let i=-1;i<8;i++){let x=i*60-scroll;const y=137;rect(c,x+20,y-48,6,51,'#645b49');
    for(let j=0;j<5;j++){const yy=y-75+j*10,ww=j*5+8;polygon(c,[[x+23,yy],[x+23-ww,yy+25],[x+23-ww+5,yy+22],[x+23-ww+7,yy+28],[x+23+ww,yy+25]],j%2?'#384e47':'#4b6652');rect(c,x+19-ww,yy+18,ww*.7,1,'#597361');}
    if(i%2===0)art.drawArcadeTile(c,terrain,{id:'pine',x:x-6,y:70+(i%3)*3,scale:4});
   }
   rect(c,0,139,W,10,'#a48972');rect(c,0,137,W,3,'#d2baa0');
   for(let x=0;x<W;x+=23){rect(c,x+7,146,6,18,'#8e8d79');rect(c,x+4,146,12,3,'#ccb493');rect(c,x+4,159,12,3,'#d0b8a0');}
   for(let x=28;x<W;x+=109){rect(c,x-7,129,15,39,'#776e66');rect(c,x-5,128,3,39,'#b3a58b');rect(c,x-9,126,19,4,'#d9bc9c');art.drawArcadeTile(c,terrain,{id:'bush',x:x-15,y:108,scale:2});}
  }else{ // ruined moon temple, luminous crystals, actual wilderness tiles
   rect(c,0,0,W,H,'#202c40');rect(c,0,34,W,120,'#343c50');
   ellipse(c,298,64,25,25,'#c0c6b6');ellipse(c,307,55,24,24,'#343c50');
   for(let j=0;j<28;j++){const x=(j*53+17)%W,y=42+(j*19)%64;rect(c,x,y,1+(j%6===0),1,'#81969e');}
   for(let i=-1;i<15;i++){let x=i*31-scroll,y=115+(i*7)%16,ht=38+(i*11)%25;for(let n=0;n<5;n++){let w=7+n*5;rect(c,x-w/2,y-ht+n*8,w,10,i%2?'#263d41':'#30494a');}rect(c,x-2,y-7,4,22,'#384749');}
   for(let i=0;i<8;i++){const x=i*52-18-scroll,y=105+(i%3)*8;art.drawArcadeTile(c,terrain,{id:'pine',x,y:112+(i%3)*2,scale:2.5});}
   for(let i=0;i<4;i++){const x=21+i*111,y=94+(i%2)*15;rect(c,x,y,12,60-(i%2)*15,'#636570');rect(c,x+2,y,2,60-(i%2)*15,'#889095');rect(c,x-4,y,20,4,'#98988d');rect(c,x-3,151,18,5,'#8c8a88');for(let j=0;j<3;j++){rect(c,x+5,y+12+j*13,1,4,'#454c59');rect(c,x+5+j%2*2,y+15+j*13,3,1,'#454c59');}art.drawArcadeTile(c,terrain,{id:'crystal',x:x+15,y:132,scale:1.75});}
  }
  const base=['#605b57','#97866e','#505a57'][arena],shade=['#47454c','#746b5b','#39464a'][arena],edge=['#947d6a','#c5ab84','#8a9686'][arena];
  rect(c,0,155,W,47,base);rect(c,0,154,W,3,edge);rect(c,0,160,W,1,shade);
  for(let y=162,row=0;y<202;y+=8+row*2,row++){const wid=18+row*14;rect(c,0,y,W,1,shade);for(let x=-wid+(row%2)*wid/2;x<W;x+=wid){rect(c,x,y,1,8+row*2,shade);if((x+row*8)%3===0)rect(c,x+3,y+2,Math.min(wid-5,12),1,edge);}}
  rect(c,0,201,W,15,'#202839');rect(c,0,201,W,1,edge);
  text(c,schemes[0]==='classic'?'BACK GUARD / DOWN CROUCH / UP JUMP / MOTION + ATTACK':'BACK GUARD / DOWN CROUCH / UP JUMP / L > M > H / DOWN + S RISE',W/2,204,7,'#d1d7c5','center');
 }
 function background(c){
  const scroll=Math.round(fighters.length?(fighters[0].x+fighters[1].x-W)*.055:Math.sin(attract*.2)*4),key=arena+':'+scroll+':'+schemes[0];
  // Paint hundreds of unchanged native background pixels once, not on every
  // fighting frame. One tiny 384x216 canvas per match, no readback, and no
  // loss of the actual authored fighter or dynamic torch art.
  if(!backgroundCache){let cv;try{if(typeof OffscreenCanvas==='function')cv=new OffscreenCanvas(W,H);else if(typeof document!=='undefined'){cv=document.createElement('canvas');cv.width=W;cv.height=H;}else cv=new c.canvas.constructor(W,H);}catch{}if(cv)backgroundCache={cv,ctx:cv.getContext('2d'),key:null,terrain:null};}
  const bg=backgroundCache;if(bg?.ctx){if(bg.key!==key||bg.terrain!==terrain){bg.ctx.imageSmoothingEnabled=false;paintBackground(bg.ctx,scroll);bg.key=key;bg.terrain=terrain;}c.drawImage(bg.cv,0,0);}else paintBackground(c,scroll);
  if(arena===0)for(let i=0;i<4;i++){const x=11+i*123;flame(c,x+17,94);c.globalAlpha=.10;ellipse(c,x+17,92,20,19,'#e7aa65');c.globalAlpha=1;}
 }
 function drawFighter(c,f){
  const altitude=Math.max(0,FLOOR-f.y),shadowScale=1-Math.min(.5,altitude/180);
  ellipse(c,f.x,FLOOR+2,(f.cfg.id==='golem'?24:19)*shadowScale,4*shadowScale,'rgba(21,25,29,.47)');
  if(f.grounded&&f.landRecovery>0&&!f.knockdown){const pulse=Math.min(1,f.landRecovery/.08);c.globalAlpha=pulse*.55;for(let i=0;i<3;i++){rect(c,f.x-8-i*4,FLOOR-1-i,3-i,1,'#d4bfa0');rect(c,f.x+7+i*4,FLOOR-1-i,3-i,1,'#d4bfa0');}c.globalAlpha=1;}
  for(const t of f.trail||[]){c.globalAlpha=t.life*.9;drawWildsDuelFighter(c,{...f,x:t.x,y:t.y,attack:null,anim:{state_name:'walk',frame_index:f.anim.frame_index}},{x:t.x,y:t.y,face:f.face,scale:f.cfg.scale});c.globalAlpha=1;}
  drawWildsDuelFighter(c,f,{x:f.x,y:f.y,face:f.face,scale:f.cfg.scale,flash:f.flash>0,time});
  if(f.labelTime>0&&f.hitLabel)text(c,f.hitLabel,clamp(f.x,54,W-54),Math.max(48,f.y-106),8,f.parry>0?'#fff3a3':'#b9e4df','center');
  if(f.parry>0){rect(c,f.x+f.face*17,f.y-39,3,2,'#d1f6e4');rect(c,f.x+f.face*20,f.y-43,1,5,'#fff2bc');}
 }
 function portrait(c,f,x,face){
  rect(c,x,3,24,27,'#0f1825');border(c,x,3,24,27,f.cfg.color);
  c.save();c.beginPath();c.rect(x+1,4,22,25);c.clip();
  rect(c,x+1,4,22,25,'#34404b');rect(c,x+1,20,22,9,'#202d39');
  drawWildsDuelFighter(c,{cfg:f.cfg,hp:f.cfg.hp,grounded:true,anim:{state_name:'idle',frame_index:0}},{x:x+12,y:52,face,scale:2.0});
  c.restore();
 }
 function hudBar(c,x,y,w,h,value,col,mirror=false){
  rect(c,x,y,w,h,'#422c3a');const amount=Math.round(Math.max(0,Math.min(1,value))*(w-2));
  if(amount>0){const left=mirror?x+w-1-amount:x+1;rect(c,left,y+1,amount,h-2,col);rect(c,left,y+1,amount,1,'#f8e8b0');}
  border(c,x,y,w,h,'#c5b28b');
 }
 function hud(c){
  rect(c,0,0,W,33,'#18222f');rect(c,0,31,W,2,'#9a8267');rect(c,0,0,W,1,'#55616b');
  const [a,b]=fighters;if(!a||!b)return;
  portrait(c,a,5,1);portrait(c,b,W-29,-1);
  text(c,a.cfg.name,34,3,8,a.cfg.color);text(c,b.cfg.name,W-34,3,8,b.cfg.color,'right');
  const color=f=>f.hp/f.maxHp<.25?'#d77e69':f.hp/f.maxHp<.5?'#e5b66b':'#a8cb7a';
  hudBar(c,34,13,119,11,a.hp/a.maxHp,color(a));
  hudBar(c,W-153,13,119,11,b.hp/b.maxHp,color(b),true);
  // Numbers remain readable within dark outlined bars, including zero HP.
  text(c,String(Math.ceil(a.hp)),39,15,7,'#fff4c9');
  text(c,String(Math.ceil(b.hp)),W-39,15,7,'#fff4c9','right');
  hudBar(c,34,26,96,4,a.energy/100,a.energy>=30?'#80d6cc':'#7293ab');
  hudBar(c,W-130,26,96,4,b.energy/100,b.energy>=30?'#80d6cc':'#7293ab',true);
  for(let i=0;i<2;i++){rect(c,136+i*8,26,6,4,wins[0]>i?'#f1cc79':'#4b4c59');rect(c,W-142-i*8,26,6,4,wins[1]>i?'#f1cc79':'#4b4c59');}
  rect(c,162,2,60,27,'#111b28');border(c,162,2,60,27,'#af9270');
  text(c,String(Math.ceil(roundTime)).padStart(2,'0'),W/2,2,17,roundTime<=10?'#f28e70':'#fff0c3','center');text(c,'ROUND '+round,W/2,20,7,'#b9c5c5','center');
  text(c,'P1 '+String(score).padStart(5,'0'),8,34,7,'#f5dbad');text(c,count===2?'P2 '+String(p2Score).padStart(5,'0'):'CPU',W-8,34,7,'#e8d7af','right');text(c,LEVELS[arena],W/2,34,7,'#d3d8c1','center');
 }
 function rosterCard(c,cfg,i,x,y){
  const p1=selected[0]===i,p2=selected[1]===i,profile=duelFighterProfile(cfg.id),edge=p1?'#f2c487':p2?'#87d8da':'#61747f';
  rect(c,x+2,y+2,104,60,p1?'#3e4142':p2?'#344753':'#28343e');border(c,x+2,y+2,104,60,edge);
  rect(c,x+3,y+3,37,58,'#172630');rect(c,x+3,y+3,37,2,cfg.color);
  ellipse(c,x+21,y+54,15,3,'#15212a');
  drawWildsDuelFighter(c,{cfg,grounded:true,hp:cfg.hp,animClock:attract%profile.idle,anim:{state_name:'idle',frame_index:Math.floor(attract/profile.idle)%4}},{x:x+20,y:y+54,face:1,scale:2.05});
  text(c,cfg.name,x+72,y+8,8,cfg.color,'center');
  text(c,profile.style,x+72,y+19,7,'#e3d5b3','center');
  text(c,'LB '+cfg.special,x+72,y+30,6,'#e1cc9a','center');
  // Small power and mobility gauges are honest reflections of actual stats.
  for(const [j,val,col] of [[0,cfg.speed/148,'#82cdd0'],[1,cfg.heavy/25,'#e4ac79']]){
   rect(c,x+46+j*29,y+42,23,3,'#171f29');rect(c,x+46+j*29,y+42,Math.round(val*23),3,col);
  }
  if(p1){rect(c,x+43,y+51,22,9,'#8f643c');text(c,'P1',x+54,y+52,7,'#ffe4a8','center');}
  if(p2){rect(c,x+76,y+51,27,9,'#3f777e');text(c,count===2?'P2':'CPU',x+89,y+52,7,'#d5ffff','center');}
  if(p1&&p2){rect(c,x+105,y+3,1,58,'#87d8da');rect(c,x+103,y+4,2,56,'#87d8da');}
 }
 function roundBanner(c,title,sub,col='#f7dba0'){
  rect(c,121,74,142,44,'#13202bf2');rect(c,128,72,128,2,'#948064');rect(c,128,118,128,2,'#948064');
  rect(c,121,79,2,34,col);rect(c,261,79,2,34,col);
  text(c,title,W/2,76,21,col,'center');if(sub)text(c,sub,W/2,104,9,'#c9ddd1','center');
 }
 function panel(c,x,y,w,h){rect(c,x,y,w,h,'#202435');border(c,x,y,w,h,'#a89c86');}
 function draw(){if(disposed||!ctx)return false;const c=ctx;c.imageSmoothingEnabled=false;background(c);
  if(mode==='title'){drawDuelRosterBackdrop(c);text(c,count===2?'TWO PLAYER VERSUS':'SINGLE PLAYER VS CPU',W/2,39,8,'#aad3c7','center');
   for(let i=0;i<6;i++){const col=i%3,row=Math.floor(i/3),x=30+col*108,y=47+row*64;rosterCard(c,WILDS_DUEL_FIGHTERS[i],i,x,y);}
   rect(c,31,176,322,28,'#172632');border(c,31,176,322,28,'#786f5f');text(c,'STAGE: '+(stageSelection<0?'RANDOM':LEVELS[stageSelection]),W/2,179,9,'#b9e3de','center');text(c,'P1 '+schemes[0].toUpperCase()+'  ·  P2 '+schemes[1].toUpperCase(),W/2,191,8,'#f5dc9d','center');return true;}
  c.save();if(shake)c.translate(Math.sin(time*80)*shake,0);for(const f of [...fighters].sort((a,b)=>a.y-b.y))drawFighter(c,f);
  for(const s of shots){const r=s.r||7,dir=Math.sign(s.vx)||1,x=s.x,y=s.y;
   if(s.style==='wave'){for(let i=4;i>=0;i--){const xx=x-dir*i*3,peak=Math.max(2,8-i*2);rect(c,xx-2,y+2-peak,5,peak,'#586955');rect(c,xx-1,y+1-peak,3,peak-1,s.col);}rect(c,x-2,y-5,4,2,'#e3e7bc');}
   else if(s.style==='orb'){ellipse(c,x,y,r,r*.8,'#503d70');ellipse(c,x,y,r-2,(r-2)*.72,s.col);ellipse(c,x,y,r*.43,r*.39,'#f1ddfa');const a=time*7;rect(c,x+Math.cos(a)*r-1,y+Math.sin(a)*r*.8-1,3,3,'#e9b1e5');}
   else if(s.style==='spark'){polygon(c,[[x+dir*r,y],[x-dir*r,y-r],[x-dir*r*.4,y-2],[x-dir*(r+6),y],[x-dir*r*.4,y+2],[x-dir*r,y+r]],'#ab4e40');polygon(c,[[x+dir*r,y],[x-dir*r,y-3],[x-dir*(r+2),y],[x-dir*r,y+3]],'#f49b56');rect(c,x-1,y-1,3,3,'#ffefb1');}
   else{polygon(c,[[x+dir*r,y],[x+dir*3,y-r],[x-dir*3,y-r+2],[x-dir*r,y],[x-dir*3,y+r-2],[x+dir*3,y+r]],'#718c58');polygon(c,[[x+dir*(r-1),y],[x+dir*2,y-r+2],[x-dir*r+2,y],[x+dir*2,y+r-2]],s.col);rect(c,x-2,y-2,4,4,'#fff1bc');}
  }
  for(const e of effects){const strength=Math.min(1,e.t/e.max*2);if(e.contact){const r=e.strong?10:6;c.globalAlpha=strength*.85;polygon(c,[[e.x-r,e.y],[e.x-2,e.y-2],[e.x,e.y-r],[e.x+2,e.y-2],[e.x+r,e.y],[e.x+2,e.y+2],[e.x,e.y+r],[e.x-2,e.y+2]],e.col);c.globalAlpha=strength;rect(c,e.x-1,e.y-1,3,3,'#fff9e8');continue;}c.globalAlpha=strength*.42;
   const mag=Math.hypot(e.vx,e.vy)||1,dx=e.vx/mag,dy=e.vy/mag;
   for(let j=1;j<=3;j++)rect(c,e.x-dx*j,e.y-dy*j,1,1,e.col);
   c.globalAlpha=strength;rect(c,e.x,e.y,2,2,e.col);
   if(strength>.7){c.globalAlpha=strength*.65;rect(c,e.x,e.y,1,1,'#fff0c4');}
  }c.globalAlpha=1;c.restore();hud(c);
  if(mode==='paused'){panel(c,64,66,256,76);text(c,'PAUSED',W/2,79,16,'#f5d99f','center');text(c,'START TO RESUME',W/2,114,9,'#bdded5','center');}
  else if(mode==='won'||mode==='lost'){
   const champ=fighters[winner],win=winner===0||count===2;rect(c,0,0,W,H,'#151b2b');panel(c,11,9,362,198);
   border(c,15,13,354,190,win?'#bf9e68':'#a27673');rect(c,19,17,346,33,win?'#475247':'#513c48');
   text(c,count===2?'PLAYER '+(winner+1)+' WINS':winner===0?'VICTORY':'DEFEAT',W/2,21,21,win?'#f7d99a':'#efb996','center');
   if(champ){
    // Portrait stage: native winner silhouette on a tournament medallion,
    // with a fighter-specific celebration instead of the same idle grip.
    rect(c,26,54,126,111,'#1a2a34');border(c,26,54,126,111,'#6b7e78');
    ellipse(c,89,106,45,45,'#273b43');ellipse(c,89,106,36,36,'#30454b');
    for(let i=0;i<6;i++){const a=i*Math.PI/3;rect(c,89+Math.cos(a)*48-1,106+Math.sin(a)*48-1,3,3,'#b69e72');}
    rect(c,39,166,101,7,'#394851');rect(c,44,164,91,2,'#ae9c76');
    drawWildsDuelFighter(c,{...champ,hp:champ.maxHp,grounded:true,guard:false,crouch:false,knockdown:0,stun:0,landRecovery:0,attack:null,victory:true,anim:{state_name:'idle',frame_index:0}},{x:90,y:166,face:1,scale:champ.cfg.scale*1.08});
   }
   rect(c,161,55,197,116,'#172730');border(c,161,55,197,116,'#6d7d7d');
   text(c,champ?.cfg.name||'CHAMPION',259,61,13,champ?.cfg.color||'#e7d6af','center');if(champ)text(c,duelFighterProfile(champ.cfg.id).style,259,77,7,'#bbcfc8','center');
   rect(c,177,88,165,1,'#6d7d7d');text(c,'MATCH RESULT',259,93,8,'#c1ccd1','center');
   text(c,wins[0]+'   -   '+wins[1],259,103,22,'#f5dc9b','center');
   text(c,'P1 SCORE '+score,259,136,9,'#e7d6af','center');if(count===2)text(c,'P2 SCORE '+p2Score,259,150,9,'#e7d6af','center');
   rect(c,28,176,328,23,'#34414b');border(c,28,176,328,23,'#ac9b7b');text(c,'A / START  FIGHTER SELECT',192,182,10,'#dbe4d7','center');
  }
  else if(phase==='ready'){roundBanner(c,phaseTime<.45?'FIGHT!':'ROUND '+round,phaseTime<.45?'':'GET READY');}
  else if(phase==='ko'){roundBanner(c,'K.O.','','#f5b07f');}
  else if(phase==='result'){roundBanner(c,roundWinner===null?'DRAW':roundTime<=0?'TIME UP':'K.O.',roundWinner===null?'REPLAY ROUND':roundWinner===0?'PLAYER ONE TAKES ROUND':count===2?'PLAYER TWO TAKES ROUND':'CPU TAKES ROUND');}
  else if(fighters[0]?.hitChain>1)text(c,fighters[0].hitChain+' HIT COMBO!',22,55,10,'#f4d698');
  return true;
 }
 function exportSave(){
  if(disposed||mode==='title')return null;
  return clone({version:1,game:'wilds-duel',random:random.state(),count,selected,controlSchemes:schemes,mode,fighters,time,roundTime,round,wins,score,p2Score,high,phase,phaseTime,attract,hitstop,shake,shots,effects,winner,roundWinner,aiClock,aiInput,aiDifficulty,arena,stageSelection});
 }
 function importSave(raw,validateOnly=false){
  if(disposed||!raw||raw.version!==1||raw.game!=='wilds-duel'||raw.count!==count||!['playing','paused','won','lost'].includes(raw.mode))return false;
  try{
   const v=clone(raw);if(!Array.isArray(v.selected)||v.selected.length!==2||!v.selected.every(x=>Number.isInteger(x)&&x>=0&&x<WILDS_DUEL_FIGHTERS.length))return false;
   if(!Array.isArray(v.fighters)||v.fighters.length!==2||v.fighters.some((f,i)=>f.id!==i||!finite(f.hp,0,WILDS_DUEL_FIGHTERS[v.selected[i]].hp)||!finite(f.x,0,W)||!finite(f.y,-H,FLOOR)||!finite(f.energy,0,100)||!f.anim||!ANIM.states[f.anim.state_name]||f.attack&&!ARMS[f.attack.kind]))return false;
   if(!Number.isInteger(v.round)||v.round<1||v.round>99||!finite(v.phaseTime,0,3)||!finite(v.attract,0,1e7)||!finite(v.hitstop,0,2)||!finite(v.shake,0,100)||!finite(v.aiClock,-1,2)||!finite(v.high,0,1e10)||!v.aiInput||![null,0,1].includes(v.winner)||![null,0,1].includes(v.roundWinner))return false;
   if(v.fighters.some(f=>!Array.isArray(f.trail)||f.trail.length>10||!finite(f.guardAge,0,100)||!finite(f.vx,-1000,1000)||!finite(f.vy,-1000,1000)||f.attack&&(!finite(f.attack.t,0,Math.max(ARMS[f.attack.kind].total,.85))||![-1,1].includes(f.attack.face))))return false;
   if(!finite(v.random,0,4294967295)||!finite(v.roundTime,0,60)||!finite(v.time,0,1e7)||!finite(v.score,0,1e10)||!Number.isInteger(v.arena)||v.arena<0||v.arena>=LEVELS.length||!['ready','fight','ko','result'].includes(v.phase)||!Array.isArray(v.wins)||v.wins.length!==2||!v.wins.every(x=>Number.isInteger(x)&&x>=0&&x<=2)||!Array.isArray(v.shots)||v.shots.length>100||!Array.isArray(v.effects)||v.effects.length>100)return false;
   for(const f of v.fighters){f.lastAttack=f.lastAttack||null;f.jumpBuffer=finite(f.jumpBuffer,0,.145)?f.jumpBuffer:0;f.lastUp=!!f.lastUp;f.cfg=WILDS_DUEL_FIGHTERS[v.selected[f.id]];for(const k of ['blockstun','knockdown','wakeInv','landRecovery'])if(!finite(f[k],0,2))f[k]=0;f.dirs=Array.isArray(f.dirs)?f.dirs.filter(d=>['N','U','D','B','F','UB','UF','DB','DF'].includes(d.dir)&&finite(d.t,0,1e7)).slice(-10):[];if(f.attack){const old=f.attack.def,next=duelMoveFor(f.cfg,f.attack.kind),elapsed=f.attack.t;
    if(old&&finite(old.start,0,1)&&finite(old.active,0,1)&&finite(old.total,0,2)&&old.total!==next.total){f.attack.t=elapsed<old.start?elapsed/Math.max(.001,old.start)*next.start:elapsed<old.start+old.active?next.start+(elapsed-old.start)/Math.max(.001,old.active)*next.active:next.start+next.active+(elapsed-old.start-old.active)/Math.max(.001,old.total-old.start-old.active)*(next.total-next.start-next.active);}
    f.attack.def=next;f.attack.t=Math.min(f.attack.t,next.total);f.attack.hitResult=['hit','block'].includes(f.attack.hitResult)?f.attack.hitResult:null;}}
   if(validateOnly)return true;random.restore(v.random);selected=v.selected;schemes=Array.isArray(v.controlSchemes)&&v.controlSchemes.length===2?v.controlSchemes.map(normalizeDuelScheme):['classic','classic'];mode=v.mode;fighters=v.fighters;time=v.time;roundTime=v.roundTime;round=v.round;wins=v.wins;score=v.score;p2Score=finite(v.p2Score,0,1e10)?v.p2Score:0;high=Math.max(high,v.high||0,score);phase=v.phase;phaseTime=v.phaseTime;attract=v.attract;hitstop=v.hitstop;shake=v.shake;shots=v.shots;effects=v.effects;winner=v.winner;roundWinner=v.roundWinner;aiClock=v.aiClock;aiInput=v.aiInput;aiDifficulty=duelAILevel(v.aiDifficulty??aiDifficulty);arena=v.arena;stageSelection=Number.isInteger(v.stageSelection)&&v.stageSelection>=-1&&v.stageSelection<LEVELS.length?v.stageSelection:-1;notify(true);return true;
  }catch{return false;}
 }
 function dispose(){if(disposed)return false;disposed=true;fighters=[];shots=[];effects=[];backgroundCache=null;ctx=null;return true;}
 function inspect(){return {state:getState(),fighters:fighters.map(f=>({...f,cfg:{...f.cfg},attack:f.attack?{...f.attack,def:{...f.attack.def}}:null,anim:{...f.anim},dirs:(f.dirs||[]).map(d=>({...d})),hurtboxes:duelHurtboxes(f),hitbox:duelAttackBox(f)})),shots:shots.map(s=>({...s})),hitstop,aiPlan:count===1?aiInput.plan||'ready':null,aiDifficulty,disposed};}
 notify(true);return Object.freeze({getState,start,restart,returnToTitle,setPaused,setPlayerCount,selectFighter,selectFighterAt,setControlScheme,cycleStage,update,draw,dispose,inspect,exportSave,importSave,validateSave:raw=>importSave(raw,true),assetsReady});
}

/*
MIT License

Copyright (c) 2018 Allen Ussher

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
