// Wilds Duel — original Wildbound fighting cabinet. No upstream graphics/audio.
// MIT adaptation of YokosukaJS animata.js (c) 2018 Allen Ussher;
// https://github.com/allenu/YokosukaJS/tree/e5c2af9037d0ad3af88e1807aeb0b340c0809ddb
// Full notice embedded below.
import * as art from './felix-arcade-sprite-art.mjs';
export const WILDS_DUEL_WIDTH=384,WILDS_DUEL_HEIGHT=216;
const W=384,H=216,FLOOR=181,MAX_STEP=1/60,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),round=Math.round;
const rng=seed=>{let n=(Number(seed)||0xa75b92a)>>>0;const roll=()=>{n=(n+0x6d2b79f5)>>>0;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};roll.state=()=>n;roll.restore=v=>{n=v>>>0;};return roll;};
const clone=v=>JSON.parse(JSON.stringify(v));
const finite=(v,lo,hi)=>Number.isFinite(v)&&v>=lo&&v<=hi;
export const WILDS_DUEL_FIGHTERS=Object.freeze([
 {id:'hero',name:'EXPLORER',tag:'BALANCED',speed:93,hp:100,scale:4,color:'#a9ce87',light:8,heavy:16,reach:33,special:'SUNBURST'},
 {id:'skeleton',name:'BONE GUARD',tag:'KICKS',speed:80,hp:100,scale:4,color:'#e8cb9c',light:9,heavy:19,reach:38,special:'BONE CHARM'},
 {id:'werewolf',name:'MOON RAIDER',tag:'GRAPPLE',speed:76,hp:110,scale:4,color:'#d5a47c',light:10,heavy:23,reach:35,special:'MOON POUNCE'},
 {id:'skeleton_wizard',name:'ASH MAGUS',tag:'RANGED',speed:83,hp:92,scale:4,color:'#cbb1e8',light:7,heavy:15,reach:32,special:'ASH ORB'},
 {id:'imp',name:'EMBER IMP',tag:'COMBO',speed:117,hp:92,scale:4,color:'#edab80',light:7,heavy:14,reach:30,special:'EMBER BOLT'},
 {id:'golem',name:'STONE WARDEN',tag:'TANK',speed:62,hp:132,scale:4.5,color:'#a6b6af',light:12,heavy:25,reach:34,special:'FAULT WAVE'},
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
const ARMS={
 light:{start:.075,active:.12,total:.29,reach:0,stun:.22,force:48,level:'mid'},
 medium:{start:.12,active:.13,total:.39,reach:4,stun:.28,force:73,level:'mid'},
 lightKick:{start:.10,active:.14,total:.34,reach:7,stun:.24,force:58,level:'mid'},
 mediumKick:{start:.16,active:.15,total:.46,reach:13,stun:.32,force:90,level:'mid'},
 heavyKick:{start:.23,active:.17,total:.65,reach:19,stun:.42,force:128,level:'mid'},
 sweep:{start:.17,active:.16,total:.51,reach:12,stun:.36,force:88,level:'low'},
 airKick:{start:.13,active:.21,total:.45,reach:15,stun:.31,force:91,level:'high'},
 heavy:{start:.19,active:.16,total:.58,reach:8,stun:.38,force:114,level:'mid'},
 low:{start:.09,active:.14,total:.34,reach:2,stun:.26,force:65,level:'low'},
 air:{start:.09,active:.22,total:.39,reach:7,stun:.27,force:77,level:'high'},
 special:{start:.24,active:.08,total:.76,reach:0,stun:.40,force:115,level:'mid'},
 uppercut:{start:.13,active:.18,total:.55,reach:5,stun:.38,force:82,level:'high'}
};
export const WILDS_DUEL_ATTACKS=Object.freeze([{id:'light',pad:2,key:'KeyZ',label:'X LP',name:'Light punch'},{id:'medium',pad:3,key:'KeyX',label:'Y MP',name:'Medium punch'},{id:'heavy',pad:5,key:'KeyC',label:'RB HP',name:'Heavy punch'},{id:'lightKick',pad:0,key:'KeyJ',label:'A LK',name:'Light kick'},{id:'mediumKick',pad:1,key:'KeyK',label:'B MK',name:'Medium kick'},{id:'heavyKick',pad:7,key:'KeyL',label:'RT HK',name:'Heavy kick'},{id:'special',pad:4,key:'KeyV',label:'LB SP',name:'Special move'}].map(Object.freeze));
const LEVELS=['HOLLOW ARCHIVE','IRONWOOD COURTYARD','MOONLIT RUINS'];
const input=v=>({x:clamp(Number(v?.x)||0,-1,1),y:clamp(Number(v?.y)||0,-1,1),a:!!(v?.action||v?.fire),b:!!v?.secondary,attack:WILDS_DUEL_ATTACKS.some(a=>a.id===v?.attack)?v.attack:null});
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
export function createWildsDuelGame({canvas=null,seed=0x7c5331,highScore=0,onStateChange=null,onHighScore=null,players=1,assets=null}={}){
 let ctx=canvas?.getContext?.('2d')||null;if(canvas){canvas.width=W;canvas.height=H;if(ctx)ctx.imageSmoothingEnabled=false;}
 const initialSeed=Number(seed)||0x7c5331;
 let disposed=false,atlas=assets?.atlas||assets?.sprites||null,terrain=assets?.terrain||null;
 const pending=[];if(!atlas&&canvas)pending.push(art.loadArcadeSpriteAtlas().then(v=>{if(!disposed)atlas=v}));if(!terrain&&canvas)pending.push(art.loadArcadeTerrainAtlas().then(v=>{if(!disposed)terrain=v}));
 const assetsReady=Promise.allSettled(pending);
 let random=rng(initialSeed),count=players===2?2:1,selected=[0,1],selAxis=[0,0],mode='title',fighters=[],time=0,roundTime=60,round=1,wins=[0,0],score=0,p2Score=0,high=Math.max(0,Math.floor(Number(highScore)||0)),phase='ready',phaseTime=0,attract=0,hitstop=0,shake=0,shots=[],effects=[],winner=null,roundWinner=null,signature='',aiClock=0,aiInput={},arena=0,stageSelection=-1;
 function makeFighter(i){
  const cfg=WILDS_DUEL_FIGHTERS[selected[i]];
  return {id:i,cfg,x:i===0?112:272,y:FLOOR,vx:0,vy:0,face:i===0?1:-1,hp:cfg.hp,maxHp:cfg.hp,stun:0,flash:0,guard:false,crouch:false,attack:null,combo:0,comboTimer:0,hitChain:0,energy:45,anim:{state_name:'idle',frame_index:0},animClock:0,lastA:false,lastB:false,lastUp:false,lastAttack:null,buffer:null,bufferTime:0,grounded:true,lastDir:0,tapDir:0,tapTimer:0,dash:0,dashCd:0,guardAge:1,parry:0,hitLabel:'',labelTime:0,trail:[],aiStyle:i===0?'human':cfg.tag};
 }
 function getState(){return {title:'WILDS DUEL',mode,players:count,score,playerScores:[score,p2Score],highScore:high,time,round,roundTime:Math.ceil(roundTime),roundPhase:phase,wins:[...wins],winner,roundWinner,arena,arenaName:LEVELS[arena],stageSelection,stageName:stageSelection<0?'RANDOM':LEVELS[stageSelection],selection:[...selected],fighterNames:selected.map(i=>WILDS_DUEL_FIGHTERS[i].name),hp:fighters[0]?.hp??WILDS_DUEL_FIGHTERS[selected[0]].hp,maxHp:fighters[0]?.maxHp??WILDS_DUEL_FIGHTERS[selected[0]].hp,p2Hp:fighters[1]?.hp??WILDS_DUEL_FIGHTERS[selected[1]].hp,p2MaxHp:fighters[1]?.maxHp??WILDS_DUEL_FIGHTERS[selected[1]].hp,energy:Math.floor(fighters[0]?.energy??45),attackKinds:fighters.map(f=>f.attack?.kind||null),choices:[]};}
 function notify(force=false){if(!onStateChange||disposed)return;let s=getState(),k=JSON.stringify([s.mode,s.players,s.score,s.playerScores,s.highScore,s.round,s.roundTime,s.roundPhase,s.arena,s.stageSelection,s.wins,s.winner,s.selection,s.hp,s.p2Hp,s.energy]);if(force||k!==signature){signature=k;onStateChange(s)}}
 function setupRound(){fighters=[makeFighter(0),makeFighter(1)];roundTime=60;phase='ready';phaseTime=1.55;shots=[];effects=[];hitstop=shake=aiClock=0;aiInput={};roundWinner=null;}
 function setPlayerCount(n){if(disposed||![1,2].includes(n)||mode==='playing'||mode==='paused')return false;count=n;notify(true);return true;}
 function selectFighter(player,index){if(mode!=='title'||disposed||player<0||player>1)return false;selected[player]=((index%WILDS_DUEL_FIGHTERS.length)+WILDS_DUEL_FIGHTERS.length)%WILDS_DUEL_FIGHTERS.length;notify(true);return true;}
 function cycleStage(){if(mode!=='title')return false;stageSelection=(stageSelection+2)%4-1;notify(true);return true;}
 function selectFighterAt(x,y,player=0){if(mode!=='title'||x<30||x>354||y<47||y>174)return false;const col=clamp(Math.floor((x-30)/108),0,2),row=clamp(Math.floor((y-47)/64),0,1);return selectFighter(player,row*3+col);}
 function start(s=initialSeed){if(disposed)return false;random=rng(s);mode='playing';round=1;wins=[0,0];score=p2Score=time=0;winner=null;arena=stageSelection<0?Math.floor(random()*LEVELS.length):stageSelection;setupRound();notify(true);return true}
 function restart(){return start(initialSeed);}
 function setPaused(v=true){if(disposed)return false;if(v&&mode==='playing'){mode='paused';notify(true);return true}if(!v&&mode==='paused'){mode='playing';fighters.forEach(f=>{f.lastA=f.lastB=f.lastUp=false;f.lastAttack=null;});notify(true);return true}return false}
 function burst(x,y,col,n=14){for(let i=0;i<n&&effects.length<100;i++){const a=random()*Math.PI*2,s=30+random()*90,t=.17+random()*.28;effects.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t,max:t,col});}}
 function finish(w){winner=w;mode=w===0?'won':'lost';if(w===0)score+=1000+Math.round(roundTime*10);else if(count===2)p2Score+=1000+Math.round(roundTime*10);high=Math.max(score,high);onHighScore?.({score,highScore:high,playerScores:[score,p2Score],won:w===0,winner:w,players:count});notify(true);}
 function finishRound(w){if(phase!=='fight')return;roundWinner=w;if(w!==null)wins[w]++;if(w===0)score+=500;else if(w===1&&count===2)p2Score+=500;phase='result';phaseTime=2.2;shots=[];notify(true);}
 function request(f,kind){
  if(f.stun>0||f.hp<=0)return false;
  if(f.attack){if(f.attack.t>f.attack.def.total*.47){f.buffer=kind;f.bufferTime=.25;}return false}
  if(kind==='special'&&f.energy<30)kind='heavy';
  if(kind==='special')f.energy-=30;
  const combo=kind==='light'&&f.comboTimer>0?Math.min(3,f.combo+1):1;
  f.combo=combo;f.comboTimer=.62;
  f.attack={kind,def:ARMS[kind],t:0,hit:false,face:f.face,combo};
  f.guard=false;f.crouch=kind==='low'||kind==='sweep';return true;
 }
 function deal(attacker,target,kind,combo=1){
  const d=ARMS[kind],cfg=attacker.cfg;
  const front=Math.sign(attacker.x-target.x)===target.face;
  const blocked=target.guard&&target.grounded&&front&&(d.level==='mid'||(d.level==='high'&&!target.crouch)||(d.level==='low'&&target.crouch));
  let damage=kind==='light'||kind==='low'||kind==='air'?cfg.light+(combo-1)*3:kind==='lightKick'?cfg.light+1:kind==='medium'?Math.round((cfg.light+cfg.heavy)/2):kind==='mediumKick'||kind==='airKick'?Math.round((cfg.light+cfg.heavy)/2)+1:kind==='heavyKick'?cfg.heavy+2:kind==='sweep'?cfg.light+4:kind==='special'?cfg.heavy+6:cfg.heavy;
  const perfect=blocked&&target.guardAge<.13;
  if(attacker.cfg.tag==='KICKS'&&(kind.endsWith('Kick')||kind==='sweep'))damage+=2;if(attacker.cfg.tag==='GRAPPLE'&&kind==='heavy'&&Math.abs(attacker.x-target.x)<26)damage+=4;if(blocked)damage=perfect?0:Math.max(1,Math.floor(damage*.13));
  if(perfect){target.parry=.34;target.energy=Math.min(100,target.energy+12);target.hitLabel='JUST GUARD';target.labelTime=.72;attacker.stun=Math.max(attacker.stun,.12);}
  else {target.hitLabel=blocked?'GUARD':kind==='uppercut'?'RISING CUT':kind==='special'?attacker.cfg.special:kind==='low'?'LOW HIT':kind==='air'?'AIR STRIKE':kind==='heavy'?'HEAVY HIT':kind==='sweep'?'SWEEP':kind==='medium'?'CROSS':kind==='heavyKick'?'ROUNDHOUSE':kind==='mediumKick'?'SIDE KICK':kind==='lightKick'?'SNAP KICK':kind==='airKick'?'AIR KICK':'';target.labelTime=.55;}
  target.hp=Math.max(0,target.hp-damage);target.stun=blocked?.12:d.stun;
  target.flash=.16;target.vx=(Math.sign(target.x-attacker.x)||attacker.face)*d.force*(blocked?.4:1);
  if(!blocked){target.attack=null;target.buffer=null;attacker.energy=Math.min(100,attacker.energy+10);target.energy=Math.min(100,target.energy+7);attacker.hitChain=Math.min(9,attacker.hitChain+1);}
  else{attacker.hitChain=0;target.energy=Math.min(100,target.energy+4);}
  if(attacker.id===0)score+=blocked?15:damage*10;else if(count===2)p2Score+=blocked?15:damage*10;
  hitstop=blocked?.035:kind==='heavy'||kind==='heavyKick'||kind==='special'?.095:.065;shake=blocked?1:kind==='heavy'||kind==='heavyKick'||kind==='special'?4:2;
  burst((target.x+attacker.x)/2,target.y-26,blocked?'#a4e5f2':'#ffe3a5',blocked?8:18);
 }
 function cpu(f,other,dt){
  aiClock-=dt;if(aiClock>0)return aiInput;
  aiClock=.18+random()*.16;let dist=Math.abs(other.x-f.x),toward=Math.sign(other.x-f.x),danger=other.attack&&dist<other.cfg.reach+20;
  const r=random();let x=0,y=0,a=false,b=false,attack=null;
  if(danger&&r<.36){x=-toward;y=other.attack.kind==='low'?1:0;}
  else if(dist>f.cfg.reach+8){x=toward;if(dist>90&&f.energy>=30&&f.cfg.tag==='RANGED'&&r<.27)b=true;else if(r<.16)y=-1;}
  else if(r<(f.cfg.tag==='COMBO'?.68:.47)){a=true;y=r<.12?1:0;}
  else if(r<(f.cfg.tag==='GRAPPLE'?.84:.67)){b=true;x=r<.58?toward:0;}
  else{x=-toward;y=r>.94?-1:0;}
  // Alternate pulses so CPU uses exactly the same attack edge contract.
  if(f.lastA)a=false;if(f.lastB)b=false;
  return aiInput={x,y,a,b,attack};
 }
 function move(f,other,v,dt){
  f.flash=Math.max(0,f.flash-dt);f.labelTime=Math.max(0,f.labelTime-dt);f.parry=Math.max(0,f.parry-dt);f.tapTimer=Math.max(0,f.tapTimer-dt);f.dashCd=Math.max(0,f.dashCd-dt);f.dash=Math.max(0,f.dash-dt);
  f.trail=f.trail.filter(t=>(t.life-=dt)>0);
  const direction=Math.abs(v.x)>.65?Math.sign(v.x):0;
  if(direction&&direction!==f.lastDir&&f.grounded&&!f.attack&&!f.stun){
   if(f.tapTimer>0&&direction===f.tapDir&&f.dashCd<=0){f.dash=.18;f.dashCd=.52;f.tapTimer=0;f.energy=Math.min(100,f.energy+2);f.trail.push({x:f.x,y:f.y,life:.18});}
   else{f.tapDir=direction;f.tapTimer=.24;}
  }f.lastDir=direction;
  f.stun=Math.max(0,f.stun-dt);f.comboTimer=Math.max(0,f.comboTimer-dt);f.bufferTime=Math.max(0,f.bufferTime-dt);if(!f.comboTimer)f.hitChain=0;
  if(!f.attack&&f.stun<=0)f.face=Math.sign(other.x-f.x)||f.face;
  const ae=v.a&&!f.lastA,be=v.b&&!f.lastB,up=v.y<-.55&&!f.lastUp;f.lastA=v.a;f.lastB=v.b;f.lastUp=v.y<-.55;
  f.grounded=f.y>=FLOOR-.5;f.crouch=!f.attack&&f.grounded&&v.y>.45;const wasGuard=f.guard;f.guard=!f.attack&&f.grounded&&v.x*f.face<-.3&&f.dash<=0;
  f.guardAge=f.guard?(wasGuard?f.guardAge+dt:0):1;
  if(f.stun<=0){
   if(up&&f.grounded&&!f.attack){f.vy=-213;f.grounded=false;}
   const direct=v.attack&&v.attack!==f.lastAttack?v.attack:null;f.lastAttack=v.attack||null;
   if(direct){let k=direct;if(direct!=='special'){const kick=direct.endsWith('Kick');if(!f.grounded)k=kick?'airKick':'air';else if(f.crouch)k=kick?(direct==='lightKick'?'low':'sweep'):(direct==='heavy'?'uppercut':'low');}request(f,k);}
   else if(ae)request(f,!f.grounded?'air':f.crouch?'low':'light');
   if(be&&!direct)request(f,!f.grounded?'air':f.crouch?'uppercut':v.x*f.face>.4?'special':'heavy');
   if(!f.attack){f.vx=v.x*f.cfg.speed*(f.crouch?.35:f.guard?.55:1);if(f.dash>0){f.vx=f.tapDir*f.cfg.speed*2.1;if(f.trail.length<4&&Math.floor(f.dash*60)%3===0)f.trail.push({x:f.x,y:f.y,life:.15});}}
   else if(f.attack.kind==='special'&&f.cfg.id==='werewolf'&&f.attack.t<.32){f.vx=f.attack.face*115;}
   else f.vx*=Math.pow(.008,dt);
  }else f.vx*=Math.pow(.035,dt);
  f.x=clamp(f.x+f.vx*dt,18,W-18);if(!f.grounded||f.vy<0){f.vy+=530*dt;f.y+=f.vy*dt;if(f.y>=FLOOR){f.y=FLOOR;f.vy=0;f.grounded=true;}}
  if(f.attack){f.attack.t+=dt;
   if(f.attack.t>=f.attack.def.total){f.attack=null;if(f.buffer&&f.bufferTime>0){let kind=f.buffer;f.buffer=null;request(f,kind)}}
  }
  f.energy=Math.min(100,f.energy+dt*2.1);
  let clip=f.hp<=0?'death':f.attack?'attack':Math.abs(f.vx)>8&&!f.guard?'walk':'idle';f.animClock+=dt;
  if(f.animClock>.10||clip!==f.anim.state_name){f.animClock=0;f.anim=nextActorState(ANIM,f.anim,[clip]);}
 }
 function resolveAttacks(){
  const active=[];for(const f of fighters){const a=f.attack;if(!a||a.hit||a.t<a.def.start||a.t>a.def.start+a.def.active)continue;
   const o=fighters[1-f.id];if(a.kind==='special'&&f.cfg.id!=='werewolf'&&f.cfg.id!=='golem'){a.hit=true;shots.push({owner:f.id,x:f.x+a.face*17,y:f.y-23,vx:a.face*195,t:1.9,col:f.cfg.color});continue;}
   const kick=a.kind.endsWith('Kick')||a.kind==='sweep',max=f.cfg.reach+a.def.reach+(a.kind==='special'?16:0)+(kick&&f.cfg.tag==='KICKS'?7:0);
   if((o.x-f.x)*a.face>=-3&&Math.abs(o.x-f.x)<=max&&Math.abs(o.y-f.y)<(a.kind==='uppercut'?58:37)){
    if((a.kind==='low'||a.kind==='sweep')&&!o.grounded)continue;a.hit=true;active.push([f,o,a.kind,a.combo]);
   }
  }
  for(const [a,b,k,c] of active)deal(a,b,k,c);
 }
 function tick(dt,controls){
  time+=dt;shake=Math.max(0,shake-dt*20);
  for(let i=effects.length-1;i>=0;i--){let e=effects[i];e.t-=dt;e.x+=e.vx*dt;e.y+=e.vy*dt;if(e.t<=0)effects.splice(i,1);}
  if(hitstop>0){hitstop=Math.max(0,hitstop-dt);return}
  if(phase!=='fight'){phaseTime-=dt;if(phaseTime<=0){if(phase==='ready'){phase='fight';phaseTime=0;}else if(wins.some(n=>n>=2)){finish(wins[0]>=2?0:1);}else{if(roundWinner!==null){round++;arena=(arena+1)%LEVELS.length;}setupRound();}}return}
  roundTime=Math.max(0,roundTime-dt);
  const a=fighters[0],b=fighters[1],p1=input(controls),p2=count===2?input(controls.p2):cpu(b,a,dt);
  move(a,b,p1,dt);move(b,a,p2,dt);
  if(Math.abs(a.y-b.y)<34&&Math.abs(a.x-b.x)<22){let side=Math.sign(a.x-b.x)||-1,n=(22-Math.abs(a.x-b.x))/2;a.x=clamp(a.x+side*n,18,W-18);b.x=clamp(b.x-side*n,18,W-18);}
  resolveAttacks();
  for(let i=shots.length-1;i>=0;i--){let s=shots[i],o=fighters[1-s.owner];s.x+=s.vx*dt;s.t-=dt;if(s.t<=0||s.x<0||s.x>W){shots.splice(i,1);continue;}
   if(Math.abs(o.x-s.x)<13&&s.y>o.y-50&&s.y<o.y-4){deal(fighters[s.owner],o,'special');shots.splice(i,1);}
  }
  if(a.hp<=0||b.hp<=0||roundTime<=0){const ar=a.hp/a.maxHp,br=b.hp/b.maxHp;finishRound(Math.abs(ar-br)<.00001?null:ar>br?0:1)}
 }
 function update(dt,controls={}){if(disposed)return getState();let t=clamp(Number(dt)||0,0,.15);
  if(mode==='title'){attract+=t;const arr=[input(controls),input(controls.p2)];for(let i=0;i<2;i++){let v=arr[i];let axis=i===1&&count===1?arr[0].y:v.x;let x=Math.abs(axis)>.5?Math.sign(axis):count===2?Math.abs(v.y)>.55?Math.sign(v.y)*3:0:0;if(x&&x!==selAxis[i])selectFighter(i,selected[i]+x);selAxis[i]=x;}return getState();}
  if(mode!=='playing')return getState();while(t>1e-7&&mode==='playing'){const h=Math.min(t,MAX_STEP);tick(h,controls);t-=h;}notify();return getState();}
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
 function background(c){
  const scroll=fighters.length?(fighters[0].x+fighters[1].x-W)*.055:Math.sin(attract*.2)*4;
  if(arena===0){ // vaulted library, stained glass and deep bookcase recesses
   rect(c,0,0,W,H,'#22283a');rect(c,0,36,W,117,'#393c4a');rect(c,0,44,W,3,'#4a4953');rect(c,0,150,W,5,'#59505a');
   for(let i=-1;i<7;i++){const x=Math.floor(i*84-scroll);arch(c,x,39,67,116,'#676068','#252c3a');
    rect(c,x+4,151,59,3,'#a09079');
    for(let j=0;j<5;j++){rect(c,x+1,65+j*16,3,1,'#94837c');rect(c,x+61,65+j*16,3,1,'#85776f');}
    rect(c,x+15,47,36,2,'#4d424c');
    if(i%3===1){arch(c,x+15,54,37,75,'#9a8268','#334f68');for(let n=0;n<4;n++){const y=68+n*13;rect(c,x+20,y,27,8,['#586b85','#8c75a0','#b98767','#586b85'][n]);rect(c,x+32,y,2,8,'#b9a67a');}rect(c,x+32,65,3,65,'#6b5755');}
    else {for(let sh=0;sh<4;sh++){const y=83+sh*16;rect(c,x+7,y+10,53,3,'#aa7753');rect(c,x+7,y+12,53,1,'#573a3b');let bx=x+9;for(let j=0;j<12&&bx<x+58;j++){let h=6+(i*7+sh*3+j*5+70)%5;let bw=3+(j%3===0?1:0);rect(c,bx,y+10-h,bw,h,['#ad825e','#708271','#7d566a','#597b8c','#c29f6b'][((j+i+sh+9)%5)]);rect(c,bx+1,y+11-h,1,1,'#dcbd84');bx+=bw+1;}}}
   }
   for(let i=0;i<4;i++){const x=11+i*123;rect(c,x,43,10,111,'#5e5761');rect(c,x+2,43,2,111,'#8c7c73');rect(c,x-3,42,16,5,'#a99479');rect(c,x-3,151,16,5,'#88746b');flame(c,x+17,94);c.globalAlpha=.10;ellipse(c,x+17,92,20,19,'#e7aa65');c.globalAlpha=1;}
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
  text(c,'BACK GUARD / UP JUMP / DOWN CROUCH / LB SPECIAL',W/2,204,7,'#d1d7c5','center');
 }
 function drawFighter(c,f){
  ellipse(c,f.x,FLOOR+2,19,4,'rgba(21,25,29,.55)');
  for(const t of f.trail||[]){c.globalAlpha=t.life*.85;sprite(c,f.cfg,t.x,t.y,f.face,'walk',f.anim.frame_index,false);c.globalAlpha=1;}
  c.save();if(f.crouch){c.translate(f.x,f.y);c.scale(1,.72);c.translate(-f.x,-f.y)}
  const clip=f.hp<=0?'death':f.attack?'attack':f.anim.state_name;
  let frame=f.attack?Math.min(3,Math.floor(f.attack.t/f.attack.def.total*4)):f.anim.frame_index;
  sprite(c,f.cfg,f.x,f.y,f.face,clip,frame,f.flash>0);c.restore();
  if(f.guard){const x=f.x+f.face*16,y=f.y-(f.crouch?22:43);const col=f.parry>0?'#fff3ac':'#83cfe5';polygon(c,[[x-f.face*5,y-1],[x+f.face*6,y+3],[x+f.face*8,y+15],[x+f.face*2,y+24],[x-f.face*4,y+23],[x+f.face*3,y+13]],'#50697d');rect(c,x,y+4,2,14,col);rect(c,x-f.face*4,y,5,2,col);}
  if(f.labelTime>0&&f.hitLabel)text(c,f.hitLabel,clamp(f.x,54,W-54),Math.max(48,f.y-94),8,f.parry>0?'#fff3a3':'#b9e4df','center');
  if(f.attack&&f.attack.t>=f.attack.def.start&&f.attack.t<=f.attack.def.start+f.attack.def.active){const a=f.attack,x=f.x+a.face*(f.cfg.reach/2+9),y=f.y-(a.kind==='low'||a.kind==='sweep'?9:a.kind==='uppercut'?41:a.kind.endsWith('Kick')?18:26),heavy=['heavy','heavyKick','special','uppercut'].includes(a.kind),r=heavy?19:a.kind.endsWith('Kick')?16:11;
   const tilt=a.kind==='uppercut'?-1:a.kind==='air'||a.kind==='airKick'?1:0;
   if(a.kind.endsWith('Kick')||a.kind==='sweep'){const hipY=f.y-14,kickY=a.kind==='sweep'?f.y-4:f.y-22,reach=f.face*(f.cfg.reach+a.def.reach-8);polygon(c,[[f.x,f.y-19],[f.x+reach,kickY-3],[f.x+reach+f.face*4,kickY+3],[f.x,f.y-7]],'#252936');polygon(c,[[f.x+f.face*4,hipY-3],[f.x+reach,kickY-1],[f.x+reach+f.face*3,kickY+3],[f.x+f.face*5,hipY+4]],f.cfg.color);}
   else if(a.kind==='medium'||a.kind==='heavy'){polygon(c,[[f.x,f.y-31],[f.x+f.face*(f.cfg.reach+a.def.reach-5),f.y-34],[f.x+f.face*(f.cfg.reach+a.def.reach),f.y-28],[f.x,f.y-22]],f.cfg.color);}
   polygon(c,[[x-a.face*r,y-9],[x+a.face*r,y+tilt*8],[x+a.face*(r+4),y+4+tilt*8],[x-a.face*4,y+6],[x+a.face*3,y+1]],heavy?'#e4ac6d':'#ddd4a3');
   polygon(c,[[x-a.face*(r-3),y-6],[x+a.face*r,y+tilt*8],[x-a.face*2,y+3]],'#fff1b5');
   if(heavy)rect(c,x+a.face*r,y-2,3,3,'#fff5cb');}
 }
 function hud(c){rect(c,0,0,W,33,'#171e30');let a=fighters[0],b=fighters[1];if(!a||!b)return;const widths=140;
  text(c,a.cfg.name,9,3,8,a.cfg.color);text(c,b.cfg.name,W-9,3,8,b.cfg.color,'right');text(c,String(Math.ceil(roundTime)).padStart(2,'0'),W/2,4,19,'#fce7b0','center');
  rect(c,8,14,widths,10,'#713f49');rect(c,8,14,widths*a.hp/a.maxHp,10,'#c9db7f');border(c,8,14,widths,10,'#efe2c9');
  rect(c,W-148,14,widths,10,'#713f49');rect(c,W-8-widths*b.hp/b.maxHp,14,widths*b.hp/b.maxHp,10,'#c9db7f');border(c,W-148,14,widths,10,'#efe2c9');
  rect(c,8,27,widths*a.energy/100,3,'#84cdda');rect(c,W-8-widths*b.energy/100,27,widths*b.energy/100,3,'#84cdda');
  for(let i=0;i<2;i++){rect(c,154+i*8,25,5,5,wins[0]>i?'#f2ce7c':'#515367');rect(c,W-159-i*8,25,5,5,wins[1]>i?'#f2ce7c':'#515367');}
  text(c,'P1 '+String(score).padStart(5,'0'),8,34,7);text(c,count===2?'P2 '+String(p2Score).padStart(5,'0'):'CPU',W-8,34,7,'#e8d7af','right');text(c,LEVELS[arena],W/2,34,7,'#b8c5c4','center');
 }
 function panel(c,x,y,w,h){rect(c,x,y,w,h,'#202435');border(c,x,y,w,h,'#a89c86');}
 function draw(){if(disposed||!ctx)return false;const c=ctx;c.imageSmoothingEnabled=false;background(c);
  if(mode==='title'){panel(c,15,12,354,193);text(c,'WILDS DUEL',W/2,19,18,'#f4d698','center');text(c,count===2?'TWO PLAYER VERSUS':'SINGLE PLAYER VS CPU',W/2,39,8,'#aad3c7','center');
   for(let i=0;i<6;i++){const col=i%3,row=Math.floor(i/3),x=30+col*108,y=47+row*64,cfg=WILDS_DUEL_FIGHTERS[i],p1=selected[0]===i,p2=selected[1]===i;
    rect(c,x+2,y+2,104,60,'#2d3343');border(c,x+2,y+2,104,60,p1?'#f0b67e':p2?'#82d3d8':'#556579');
    sprite(c,cfg,x+22,y+47,1,'idle',Math.floor(attract*7)%4,false,1.8);
    text(c,cfg.name,x+67,y+10,7,cfg.color,'center');text(c,cfg.tag,x+68,y+23,7,'#c1c1c9','center');
    if(p1)text(c,'P1',x+48,y+40,8,'#ffd4a2');if(p2)text(c,count===2?'P2':'CPU',x+75,y+40,8,'#9ce1e7');
   }
   text(c,'STAGE: '+(stageSelection<0?'RANDOM':LEVELS[stageSelection]),W/2,178,9,'#b9e3de','center');text(c,'X STAGE / A START',W/2,191,8,'#f5dc9d','center');return true;}
  c.save();if(shake)c.translate(Math.sin(time*80)*shake,0);for(const f of [...fighters].sort((a,b)=>a.y-b.y))drawFighter(c,f);
  for(const s of shots){ellipse(c,s.x,s.y,8,5,s.col);rect(c,s.x-3,s.y-2,6,4,'#fff1bc');}
  for(const e of effects){c.globalAlpha=Math.min(1,e.t/e.max*2);rect(c,e.x,e.y,2,2,e.col)}c.globalAlpha=1;c.restore();hud(c);
  if(mode==='paused'||mode==='lost'||mode==='won'){panel(c,64,66,256,76);text(c,mode==='paused'?'PAUSED':winner===0?'PLAYER ONE WINS':count===2?'PLAYER TWO WINS':'CPU WINS',W/2,79,16,'#f5d99f','center');text(c,mode==='paused'?'START TO RESUME':`MATCH ${wins[0]} - ${wins[1]}  /  START REMATCH`,W/2,114,9,'#bdded5','center');}
  else if(phase==='ready'){text(c,'ROUND '+round,W/2,75,21,'#f5db9b','center');text(c,phaseTime<.45?'FIGHT!':'GET READY',W/2,104,13,'#e6b8a1','center');}
  else if(phase==='result'){text(c,roundWinner===null?'DRAW':roundTime<=0?'TIME UP':'K.O.',W/2,75,24,'#f5d99f','center');text(c,roundWinner===null?'REPLAY ROUND':roundWinner===0?'PLAYER ONE TAKES ROUND':count===2?'PLAYER TWO TAKES ROUND':'CPU TAKES ROUND',W/2,108,10,'#bdded5','center');}
  else if(fighters[0]?.hitChain>1)text(c,fighters[0].hitChain+' HIT COMBO!',22,55,10,'#f4d698');
  return true;
 }
 function exportSave(){
  if(disposed||mode==='title')return null;
  return clone({version:1,game:'wilds-duel',random:random.state(),count,selected,mode,fighters,time,roundTime,round,wins,score,p2Score,high,phase,phaseTime,attract,hitstop,shake,shots,effects,winner,roundWinner,aiClock,aiInput,arena,stageSelection});
 }
 function importSave(raw){
  if(disposed||!raw||raw.version!==1||raw.game!=='wilds-duel'||raw.count!==count||!['playing','paused','won','lost'].includes(raw.mode))return false;
  try{
   const v=clone(raw);if(!Array.isArray(v.selected)||v.selected.length!==2||!v.selected.every(x=>Number.isInteger(x)&&x>=0&&x<WILDS_DUEL_FIGHTERS.length))return false;
   if(!Array.isArray(v.fighters)||v.fighters.length!==2||v.fighters.some((f,i)=>f.id!==i||!finite(f.hp,0,WILDS_DUEL_FIGHTERS[v.selected[i]].hp)||!finite(f.x,0,W)||!finite(f.y,-H,FLOOR)||!finite(f.energy,0,100)||!f.anim||!ANIM.states[f.anim.state_name]||f.attack&&!ARMS[f.attack.kind]))return false;
   if(!Number.isInteger(v.round)||v.round<1||v.round>99||!finite(v.phaseTime,0,3)||!finite(v.attract,0,1e7)||!finite(v.hitstop,0,2)||!finite(v.shake,0,100)||!finite(v.aiClock,-1,2)||!finite(v.high,0,1e10)||!v.aiInput||![null,0,1].includes(v.winner)||![null,0,1].includes(v.roundWinner))return false;
   if(v.fighters.some(f=>!Array.isArray(f.trail)||f.trail.length>10||!finite(f.guardAge,0,100)||!finite(f.vx,-1000,1000)||!finite(f.vy,-1000,1000)||f.attack&&(!finite(f.attack.t,0,ARMS[f.attack.kind].total)||![-1,1].includes(f.attack.face))))return false;
   if(!finite(v.random,0,4294967295)||!finite(v.roundTime,0,60)||!finite(v.time,0,1e7)||!finite(v.score,0,1e10)||!Number.isInteger(v.arena)||v.arena<0||v.arena>=LEVELS.length||!['ready','fight','result'].includes(v.phase)||!Array.isArray(v.wins)||v.wins.length!==2||!v.wins.every(x=>Number.isInteger(x)&&x>=0&&x<=2)||!Array.isArray(v.shots)||v.shots.length>100||!Array.isArray(v.effects)||v.effects.length>100)return false;
   for(const f of v.fighters){f.lastAttack=f.lastAttack||null;f.cfg=WILDS_DUEL_FIGHTERS[v.selected[f.id]];if(f.attack)f.attack.def=ARMS[f.attack.kind];}
   random.restore(v.random);selected=v.selected;mode=v.mode;fighters=v.fighters;time=v.time;roundTime=v.roundTime;round=v.round;wins=v.wins;score=v.score;p2Score=finite(v.p2Score,0,1e10)?v.p2Score:0;high=Math.max(high,v.high||0,score);phase=v.phase;phaseTime=v.phaseTime;attract=v.attract;hitstop=v.hitstop;shake=v.shake;shots=v.shots;effects=v.effects;winner=v.winner;roundWinner=v.roundWinner;aiClock=v.aiClock;aiInput=v.aiInput;arena=v.arena;stageSelection=Number.isInteger(v.stageSelection)&&v.stageSelection>=-1&&v.stageSelection<LEVELS.length?v.stageSelection:-1;notify(true);return true;
  }catch{return false;}
 }
 function dispose(){if(disposed)return false;disposed=true;fighters=[];shots=[];effects=[];ctx=null;return true;}
 function inspect(){return {state:getState(),fighters:fighters.map(f=>({...f,cfg:{...f.cfg},attack:f.attack?{...f.attack,def:{...f.attack.def}}:null,anim:{...f.anim}})),shots:shots.map(s=>({...s})),hitstop,disposed};}
 notify(true);return Object.freeze({getState,start,restart,setPaused,setPlayerCount,selectFighter,selectFighterAt,cycleStage,update,draw,dispose,inspect,exportSave,importSave,assetsReady});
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
