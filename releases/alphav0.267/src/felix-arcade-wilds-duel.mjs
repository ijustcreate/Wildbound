// Wilds Duel — original Wildbound fighting cabinet. No upstream graphics/audio.
// MIT adaptation of YokosukaJS animata.js (c) 2018 Allen Ussher;
// https://github.com/allenu/YokosukaJS/tree/e5c2af9037d0ad3af88e1807aeb0b340c0809ddb
// Full notice embedded below.
import * as art from './felix-arcade-sprite-art.mjs';
export const WILDS_DUEL_WIDTH=384,WILDS_DUEL_HEIGHT=216;
const W=384,H=216,FLOOR=181,MAX_STEP=1/60,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),round=Math.round;
const rng=seed=>{let n=Number(seed)||0xa75b92a;return ()=>{n=(n+0x6d2b79f5)>>>0;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;}};
export const WILDS_DUEL_FIGHTERS=Object.freeze([
 {id:'hero',name:'EXPLORER',tag:'BALANCED',speed:93,hp:100,scale:3,color:'#a9ce87',light:8,heavy:16,reach:33,special:'SUNBURST'},
 {id:'skeleton',name:'BONE GUARD',tag:'REACH',speed:80,hp:100,scale:3,color:'#e8cb9c',light:9,heavy:19,reach:38,special:'BONE CHARM'},
 {id:'werewolf',name:'MOON RAIDER',tag:'POWER',speed:76,hp:110,scale:3,color:'#d5a47c',light:10,heavy:23,reach:35,special:'MOON POUNCE'},
 {id:'skeleton_wizard',name:'ASH MAGUS',tag:'RANGED',speed:83,hp:92,scale:3,color:'#cbb1e8',light:7,heavy:15,reach:32,special:'ASH ORB'},
 {id:'imp',name:'EMBER IMP',tag:'SPEED',speed:117,hp:92,scale:3,color:'#edab80',light:7,heavy:14,reach:30,special:'EMBER BOLT'},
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
 heavy:{start:.19,active:.16,total:.58,reach:8,stun:.38,force:114,level:'mid'},
 low:{start:.09,active:.14,total:.34,reach:2,stun:.26,force:65,level:'low'},
 air:{start:.09,active:.22,total:.39,reach:7,stun:.27,force:77,level:'high'},
 special:{start:.24,active:.08,total:.76,reach:0,stun:.40,force:115,level:'mid'},
 uppercut:{start:.13,active:.18,total:.55,reach:5,stun:.38,force:82,level:'high'}
};
const LEVELS=['HOLLOW ARCHIVE','IRONWOOD COURTYARD','MOONLIT RUINS'];
const input=v=>({x:clamp(Number(v?.x)||0,-1,1),y:clamp(Number(v?.y)||0,-1,1),a:!!(v?.action||v?.fire),b:!!v?.secondary});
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
 let random=rng(initialSeed),count=players===2?2:1,selected=[0,1],selAxis=[0,0],mode='title',fighters=[],time=0,roundTime=60,round=1,wins=[0,0],score=0,high=Math.max(0,Math.floor(Number(highScore)||0)),phase='ready',phaseTime=0,attract=0,hitstop=0,shake=0,shots=[],effects=[],winner=null,roundWinner=null,signature='',aiClock=0,aiInput={},arena=0;
 function makeFighter(i){
  const cfg=WILDS_DUEL_FIGHTERS[selected[i]];
  return {id:i,cfg,x:i===0?112:272,y:FLOOR,vx:0,vy:0,face:i===0?1:-1,hp:cfg.hp,maxHp:cfg.hp,stun:0,flash:0,guard:false,crouch:false,attack:null,combo:0,comboTimer:0,hitChain:0,energy:45,anim:{state_name:'idle',frame_index:0},animClock:0,lastA:false,lastB:false,lastUp:false,buffer:null,bufferTime:0,grounded:true,aiStyle:i===0?'human':cfg.tag};
 }
 function getState(){return {title:'WILDS DUEL',mode,players:count,score,highScore:high,time,round,roundTime:Math.ceil(roundTime),roundPhase:phase,wins:[...wins],winner,roundWinner,selection:[...selected],fighterNames:selected.map(i=>WILDS_DUEL_FIGHTERS[i].name),hp:fighters[0]?.hp??WILDS_DUEL_FIGHTERS[selected[0]].hp,maxHp:fighters[0]?.maxHp??WILDS_DUEL_FIGHTERS[selected[0]].hp,p2Hp:fighters[1]?.hp??WILDS_DUEL_FIGHTERS[selected[1]].hp,p2MaxHp:fighters[1]?.maxHp??WILDS_DUEL_FIGHTERS[selected[1]].hp,energy:Math.floor(fighters[0]?.energy??45),choices:[]};}
 function notify(force=false){if(!onStateChange||disposed)return;let s=getState(),k=JSON.stringify([s.mode,s.players,s.score,s.highScore,s.round,s.roundTime,s.roundPhase,s.wins,s.winner,s.selection,s.hp,s.p2Hp,s.energy]);if(force||k!==signature){signature=k;onStateChange(s)}}
 function setupRound(){fighters=[makeFighter(0),makeFighter(1)];roundTime=60;phase='ready';phaseTime=1.55;shots=[];effects=[];hitstop=shake=aiClock=0;aiInput={};roundWinner=null;}
 function setPlayerCount(n){if(disposed||![1,2].includes(n)||mode==='playing'||mode==='paused')return false;count=n;notify(true);return true;}
 function selectFighter(player,index){if(mode!=='title'||disposed||player<0||player>1)return false;selected[player]=((index%WILDS_DUEL_FIGHTERS.length)+WILDS_DUEL_FIGHTERS.length)%WILDS_DUEL_FIGHTERS.length;notify(true);return true;}
 function start(s=initialSeed){if(disposed)return false;random=rng(s);mode='playing';round=1;wins=[0,0];score=time=0;winner=null;arena=Math.floor(random()*LEVELS.length);setupRound();notify(true);return true}
 function restart(){return start(initialSeed);}
 function setPaused(v=true){if(disposed)return false;if(v&&mode==='playing'){mode='paused';notify(true);return true}if(!v&&mode==='paused'){mode='playing';fighters.forEach(f=>{f.lastA=f.lastB=f.lastUp=false});notify(true);return true}return false}
 function burst(x,y,col,n=14){for(let i=0;i<n&&effects.length<100;i++){const a=random()*Math.PI*2,s=30+random()*90,t=.17+random()*.28;effects.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t,max:t,col});}}
 function finish(w){winner=w;mode=w===0?'won':'lost';if(w===0)score+=1000+Math.round(roundTime*10);high=Math.max(score,high);onHighScore?.({score,highScore:high,won:w===0,winner:w,players:count});notify(true);}
 function finishRound(w){if(phase!=='fight')return;roundWinner=w;if(w!==null)wins[w]++;if(w===0)score+=500;phase='result';phaseTime=2.2;shots=[];notify(true);}
 function request(f,kind){
  if(f.stun>0||f.hp<=0)return false;
  if(f.attack){if(f.attack.t>f.attack.def.total*.47){f.buffer=kind;f.bufferTime=.25;}return false}
  if(kind==='special'&&f.energy<30)kind='heavy';
  if(kind==='special')f.energy-=30;
  const combo=kind==='light'&&f.comboTimer>0?Math.min(3,f.combo+1):1;
  f.combo=combo;f.comboTimer=.62;
  f.attack={kind,def:ARMS[kind],t:0,hit:false,face:f.face,combo};
  f.guard=false;f.crouch=kind==='low';return true;
 }
 function deal(attacker,target,kind,combo=1){
  const d=ARMS[kind],cfg=attacker.cfg;
  const front=Math.sign(attacker.x-target.x)===target.face;
  const blocked=target.guard&&target.grounded&&front&&(d.level==='mid'||(d.level==='high'&&!target.crouch)||(d.level==='low'&&target.crouch));
  let damage=kind==='light'||kind==='low'||kind==='air'?cfg.light+(combo-1)*3:kind==='special'?cfg.heavy+6:cfg.heavy;
  if(blocked)damage=Math.max(1,Math.floor(damage*.13));
  target.hp=Math.max(0,target.hp-damage);target.stun=blocked?.12:d.stun;
  target.flash=.16;target.vx=(Math.sign(target.x-attacker.x)||attacker.face)*d.force*(blocked?.4:1);
  if(!blocked){target.attack=null;target.buffer=null;attacker.energy=Math.min(100,attacker.energy+10);target.energy=Math.min(100,target.energy+7);attacker.hitChain=Math.min(9,attacker.hitChain+1);}
  else{attacker.hitChain=0;target.energy=Math.min(100,target.energy+4);}
  if(attacker.id===0)score+=blocked?15:damage*10;
  hitstop=blocked?.035:kind==='heavy'||kind==='special'?.095:.065;shake=blocked?1:kind==='heavy'||kind==='special'?4:2;
  burst((target.x+attacker.x)/2,target.y-26,blocked?'#a4e5f2':'#ffe3a5',blocked?8:18);
 }
 function cpu(f,other,dt){
  aiClock-=dt;if(aiClock>0)return aiInput;
  aiClock=.18+random()*.16;let dist=Math.abs(other.x-f.x),toward=Math.sign(other.x-f.x),danger=other.attack&&dist<other.cfg.reach+20;
  const r=random();let x=0,y=0,a=false,b=false;
  if(danger&&r<.36){x=-toward;y=other.attack.kind==='low'?1:0;}
  else if(dist>f.cfg.reach+8){x=toward;if(dist>90&&f.energy>=30&&f.cfg.tag==='RANGED'&&r<.27)b=true;else if(r<.16)y=-1;}
  else if(r<(f.cfg.tag==='SPEED'?.68:.47)){a=true;y=r<.12?1:0;}
  else if(r<(f.cfg.tag==='POWER'?.84:.67)){b=true;x=r<.58?toward:0;}
  else{x=-toward;y=r>.94?-1:0;}
  // Alternate pulses so CPU uses exactly the same attack edge contract.
  if(f.lastA)a=false;if(f.lastB)b=false;
  return aiInput={x,y,a,b};
 }
 function move(f,other,v,dt){
  f.flash=Math.max(0,f.flash-dt);f.stun=Math.max(0,f.stun-dt);f.comboTimer=Math.max(0,f.comboTimer-dt);f.bufferTime=Math.max(0,f.bufferTime-dt);if(!f.comboTimer)f.hitChain=0;
  if(!f.attack&&f.stun<=0)f.face=Math.sign(other.x-f.x)||f.face;
  const ae=v.a&&!f.lastA,be=v.b&&!f.lastB,up=v.y<-.55&&!f.lastUp;f.lastA=v.a;f.lastB=v.b;f.lastUp=v.y<-.55;
  f.grounded=f.y>=FLOOR-.5;f.crouch=!f.attack&&f.grounded&&v.y>.45;f.guard=!f.attack&&f.grounded&&v.x*f.face<-.3;
  if(f.stun<=0){
   if(up&&f.grounded&&!f.attack){f.vy=-213;f.grounded=false;}
   if(ae)request(f,!f.grounded?'air':f.crouch?'low':'light');
   if(be)request(f,!f.grounded?'air':f.crouch?'uppercut':v.x*f.face>.4?'special':'heavy');
   if(!f.attack)f.vx=v.x*f.cfg.speed*(f.crouch?.35:f.guard?.55:1);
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
   const o=fighters[1-f.id];if(a.kind==='special'&&f.cfg.id!=='werewolf'){a.hit=true;shots.push({owner:f.id,x:f.x+a.face*17,y:f.y-23,vx:a.face*195,t:1.9,col:f.cfg.color});continue;}
   const max=f.cfg.reach+a.def.reach+(a.kind==='special'?16:0);
   if((o.x-f.x)*a.face>=-3&&Math.abs(o.x-f.x)<=max&&Math.abs(o.y-f.y)<(a.kind==='uppercut'?58:37)){
    if(a.kind==='low'&&!o.grounded)continue;a.hit=true;active.push([f,o,a.kind,a.combo]);
   }
  }
  for(const [a,b,k,c] of active)deal(a,b,k,c);
 }
 function tick(dt,controls){
  time+=dt;shake=Math.max(0,shake-dt*20);
  for(let i=effects.length-1;i>=0;i--){let e=effects[i];e.t-=dt;e.x+=e.vx*dt;e.y+=e.vy*dt;if(e.t<=0)effects.splice(i,1);}
  if(hitstop>0){hitstop=Math.max(0,hitstop-dt);return}
  if(phase!=='fight'){phaseTime-=dt;if(phaseTime<=0){if(phase==='ready'){phase='fight';phaseTime=0;}else if(wins.some(n=>n>=2)){finish(wins[0]>=2?0:1);}else{if(roundWinner!==null)round++;setupRound();}}return}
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
  if(mode==='title'){attract+=t;const arr=[input(controls),input(controls.p2)];for(let i=0;i<2;i++){let axis=i===1&&count===1?arr[0].y:arr[i].x;let x=Math.abs(axis)>.5?Math.sign(axis):0;if(x&&x!==selAxis[i])selectFighter(i,selected[i]+x);selAxis[i]=x;}return getState();}
  if(mode!=='playing')return getState();while(t>1e-7&&mode==='playing'){const h=Math.min(t,MAX_STEP);tick(h,controls);t-=h;}notify();return getState();}
 function sprite(c,cfg,x,y,face,clip='idle',frame=0,flash=false,scale=cfg.scale){
  if(!art.drawArcadeSprite(c,atlas,{id:cfg.id,x,y,direction:face>0?6:2,action:clip,frame,scale,flash}))fallback(c,cfg,x,y,scale,face,flash);
 }
 function background(c){
  rect(c,0,0,W,H,'#252941');rect(c,0,33,W,124,'#393c50');
  // distant Wildbound pines, moon, crystal ruins, stone courtyard.
  ellipse(c,298,63,22,22,'#b7b3aa');ellipse(c,304,58,20,20,'#393c50');
  for(let i=0;i<14;i++){let x=i*31-10,y=108+(i*7)%18,ht=31+(i*11)%37;
   for(let n=0;n<5;n++){let w=7+n*5;rect(c,x-w/2,y-ht+n*8,w,10,i%2?'#263d41':'#2e4546');}
   rect(c,x-2,y-7,4,18,'#384749');
  }
  for(let i=0;i<9;i++){
    const x=i*44-12,y=100+(i%3)*8;
    c.globalAlpha=.64;art.drawArcadeTile(c,terrain,{id:'pine',x,y,scale:3});c.globalAlpha=1;
  }
  rect(c,0,143,W,73,'#49504a');rect(c,0,154,W,4,'#9d9475');
  for(let y=158;y<216;y+=16)for(let x=0;x<W;x+=16)if(!art.drawArcadeTile(c,terrain,{id:(x+y)%48?'paving':'paving2',x,y,scale:1}))rect(c,x,y,15,15,(x+y)%48?'#6a6d64':'#777769');
  for(let i=0;i<4;i++){const x=20+i*112;rect(c,x,91,12,64,'#626275');rect(c,x-3,90,18,5,'#848088');rect(c,x-2,151,16,5,'#8a8585');rect(c,x+2,96,3,49,'#77788c');art.drawArcadeTile(c,terrain,{id:i%2?'crystal':'lantern',x:x+18,y:138,scale:1.5});}
  rect(c,0,201,W,15,'#232a38');text(c,'MOVE / BACK GUARD  |  UP JUMP  DOWN CROUCH  |  A LIGHT  X HEAVY',W/2,205,6,'#c1d2cb','center');
 }
 function drawFighter(c,f){
  ellipse(c,f.x,FLOOR+2,19,4,'rgba(21,25,29,.55)');
  c.save();if(f.crouch){c.translate(f.x,f.y);c.scale(1,.72);c.translate(-f.x,-f.y)}
  const clip=f.hp<=0?'death':f.attack?'attack':f.anim.state_name;
  let frame=f.attack?Math.min(3,Math.floor(f.attack.t/f.attack.def.total*4)):f.anim.frame_index;
  sprite(c,f.cfg,f.x,f.y,f.face,clip,frame,f.flash>0);c.restore();
  if(f.guard){border(c,f.x+f.face*13-3,f.y-40,6,30,'#94d9e7');}
  if(f.attack&&f.attack.t>=f.attack.def.start&&f.attack.t<=f.attack.def.start+f.attack.def.active){let x=f.x+f.attack.face*(f.cfg.reach/2+9),y=f.y-(f.attack.kind==='low'?9:26);rect(c,x-11,y,22,2,'#f5d6a0');rect(c,x-6,y-4,12,2,'#e3a56c');}
 }
 function hud(c){rect(c,0,0,W,33,'#171e30');let a=fighters[0],b=fighters[1];if(!a||!b)return;const widths=140;
  text(c,a.cfg.name,9,3,8,a.cfg.color);text(c,b.cfg.name,W-9,3,8,b.cfg.color,'right');text(c,String(Math.ceil(roundTime)).padStart(2,'0'),W/2,4,19,'#fce7b0','center');
  rect(c,8,14,widths,10,'#713f49');rect(c,8,14,widths*a.hp/a.maxHp,10,'#c9db7f');border(c,8,14,widths,10,'#efe2c9');
  rect(c,W-148,14,widths,10,'#713f49');rect(c,W-8-widths*b.hp/b.maxHp,14,widths*b.hp/b.maxHp,10,'#c9db7f');border(c,W-148,14,widths,10,'#efe2c9');
  rect(c,8,27,widths*a.energy/100,3,'#84cdda');rect(c,W-8-widths*b.energy/100,27,widths*b.energy/100,3,'#84cdda');
  for(let i=0;i<2;i++){rect(c,154+i*8,25,5,5,wins[0]>i?'#f2ce7c':'#515367');rect(c,W-159-i*8,25,5,5,wins[1]>i?'#f2ce7c':'#515367');}
  text(c,count===2?'P1':'1P',8,34,7);text(c,count===2?'P2':'CPU',W-8,34,7,'#e8d7af','right');text(c,LEVELS[arena],W/2,34,7,'#b8c5c4','center');
 }
 function panel(c,x,y,w,h){rect(c,x,y,w,h,'#202435');border(c,x,y,w,h,'#a89c86');}
 function draw(){if(disposed||!ctx)return false;const c=ctx;c.imageSmoothingEnabled=false;background(c);
  if(mode==='title'){panel(c,15,12,354,187);text(c,'WILDS DUEL',W/2,22,23,'#f4d698','center');text(c,count===2?'TWO PLAYER VERSUS':'SINGLE PLAYER VS CPU',W/2,50,10,'#aad3c7','center');
   for(let i=0;i<2;i++){let x=i===0?104:280,cfg=WILDS_DUEL_FIGHTERS[selected[i]];sprite(c,cfg,x,133,i===0?1:-1,'idle',Math.floor(attract*7)%4,false,3);text(c,cfg.name,x,139,10,cfg.color,'center');text(c,cfg.tag,x,153,8,'#c1c1c9','center');text(c,i===0?'P1 < / >':count===2?'P2 < / >':'CPU UP / DOWN',x,164,8,'#e5d2aa','center')}
   text(c,'VS',W/2,106,17,'#edaa8b','center');text(c,'PRESS START TO FIGHT',W/2,183,10,'#f5dc9d','center');return true;}
  c.save();if(shake)c.translate(Math.sin(time*80)*shake,0);for(const f of [...fighters].sort((a,b)=>a.y-b.y))drawFighter(c,f);
  for(const s of shots){ellipse(c,s.x,s.y,8,5,s.col);rect(c,s.x-3,s.y-2,6,4,'#fff1bc');}
  for(const e of effects){c.globalAlpha=Math.min(1,e.t/e.max*2);rect(c,e.x,e.y,2,2,e.col)}c.globalAlpha=1;c.restore();hud(c);
  if(mode==='paused'||mode==='lost'||mode==='won'){panel(c,64,66,256,76);text(c,mode==='paused'?'PAUSED':winner===0?'PLAYER ONE WINS':count===2?'PLAYER TWO WINS':'CPU WINS',W/2,79,16,'#f5d99f','center');text(c,mode==='paused'?'START TO RESUME':`MATCH ${wins[0]} - ${wins[1]}  /  START REMATCH`,W/2,114,9,'#bdded5','center');}
  else if(phase==='ready'){text(c,'ROUND '+round,W/2,75,21,'#f5db9b','center');text(c,phaseTime<.45?'FIGHT!':'GET READY',W/2,104,13,'#e6b8a1','center');}
  else if(phase==='result'){text(c,roundWinner===null?'DRAW':roundTime<=0?'TIME UP':'K.O.',W/2,75,24,'#f5d99f','center');text(c,roundWinner===null?'REPLAY ROUND':roundWinner===0?'PLAYER ONE TAKES ROUND':count===2?'PLAYER TWO TAKES ROUND':'CPU TAKES ROUND',W/2,108,10,'#bdded5','center');}
  else if(fighters[0]?.hitChain>1)text(c,fighters[0].hitChain+' HIT COMBO!',22,55,10,'#f4d698');
  return true;
 }
 function dispose(){if(disposed)return false;disposed=true;fighters=[];shots=[];effects=[];ctx=null;return true;}
 function inspect(){return {state:getState(),fighters:fighters.map(f=>({...f,cfg:{...f.cfg},attack:f.attack?{...f.attack,def:{...f.attack.def}}:null,anim:{...f.anim}})),shots:shots.map(s=>({...s})),hitstop,disposed};}
 notify(true);return Object.freeze({getState,start,restart,setPaused,setPlayerCount,selectFighter,update,draw,dispose,inspect,assetsReady});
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
