// Native arcade implementation using Epoch Strike's MIT deterministic RNG.
// Copyright notice retained in docs/licenses/FELIX-ARCADE-EMBER-VANGUARD-MIT.txt.
// All authored stages, artwork, enemy behaviors and gameplay adaptation are original.
import {rng} from './vendor/ember-vanguard-rng.mjs';
import {EMBER_STAGES,EMBER_DROPS,EMBER_WEAPONS,emberLevel,emberChamber,emberHazardState} from './felix-arcade-ember-levels.mjs';
import {tickEmberEnemy,tickEmberBoss} from './felix-arcade-ember-encounters.mjs';
import {loadArcadeSpriteAtlas,loadArcadeTerrainAtlas} from './felix-arcade-sprite-art.mjs';
import {loadEmberBackdropArt} from './felix-arcade-ember-environment.mjs';
import {drawEmberTitle,drawEmberPlay,drawEmberResult} from './felix-arcade-ember-art.mjs';
export const EMBER_WIDTH=384,EMBER_HEIGHT=216,EMBER_CAMPAIGN=8;
const STEP=1/60,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),copy=x=>JSON.parse(JSON.stringify(x));
const specs={ward_mount:{hp:3,speed:0,shot:true,mount:true},skeleton:{hp:2,speed:25},slime:{hp:1,speed:19},wolf:{hp:2,speed:42},werewolf:{hp:4,speed:43},skeleton_wizard:{hp:3,speed:10,shot:true},spider:{hp:2,speed:30},bat:{hp:1,speed:37,fly:true},imp:{hp:2,speed:26,fly:true,shot:true},golem:{hp:5,speed:14,shot:true},beholder:{hp:4,speed:18,fly:true,shot:true},ghost:{hp:2,speed:26,fly:true,shot:true}};
const player=(x=30,y=192)=>({x,y,vx:0,vy:0,face:1,aimX:1,aimY:0,grounded:true,drop:0,jumpEdge:false,coyote:0,jumpBuffer:0,crouch:false,walk:0,inv:2,cool:0,weapon:'pulse',shield:0,hp:3,shotFlash:0});
const initial=(seed,best=0)=>({v:1,layoutVersion:2,kind:'ember-vanguard',seed:seed>>>0,mode:'title',stage:1,phase:'explore',room:1,score:0,best:Math.max(0,Math.floor(best)||0),lives:3,time:0,stageTime:0,clock:0,acc:0,uid:1,player:player(),enemies:[],pods:[],loot:[],shots:[],hostiles:[],effects:[],warnings:[],boss:null,camX:0,camY:0,checkpointX:30,checkpointY:192,kills:0,cleared:0,transition:0,rngCount:0,nextLife:6000});
const actor=(source,uid,stage)=>({...source,uid,originX:source.x,originY:source.y,hp:specs[source.id].hp+Math.floor((stage-1)/4),clock:0,shot:1.2+(uid%5)*.25,dir:-1,flash:0});
const shootable=(x,y,t,r=0)=>Math.abs(x-t.x)<(t.w||10)/2+r&&Math.abs(y-(t.y-(t.h||20)/2))<(t.h||20)/2+r;
// The vertical route tops out at world y=0, not at the last ledge.
// Leave room above the hero and Matriarch for their sprites and the fixed HUD.
// Preserve the upward-only scrolling ratchet, including ordinary fall behavior.
const climbCameraY=(level,feetY,prior=feetY-176)=>clamp(Math.min(prior,feetY-138),0,level.floor-170);
export function createEmberVanguardGame({canvas=null,seed=4367,highScore=0,onStateChange=()=>{},onSound=()=>{}}={}){
 let ctx=canvas?.getContext?.('2d')||null,d=initial(seed,highScore),level=emberLevel(1),random=rng(d.seed),disposed=false,atlas=null,terrain=null,notice='';
 if(canvas){loadEmberBackdropArt();canvas.width=EMBER_WIDTH;canvas.height=EMBER_HEIGHT;loadArcadeSpriteAtlas().then(v=>{if(!disposed)atlas=v;});loadArcadeTerrainAtlas().then(v=>{if(!disposed)terrain=v;});}
 const rand=()=>{d.rngCount++;return random();};
 const sound=id=>{try{onSound(id)}catch{}};
 function getState(){return {mode:d.mode,title:'EMBER VANGUARD',score:d.score,highScore:Math.max(d.best,d.score),stage:d.stage,level:d.stage,totalStages:8,stageName:level.name,phase:d.phase,lives:d.lives,hp:d.player.hp,weapon:d.player.weapon,kills:d.kills,boss:d.boss?.hp||0,cleared:d.cleared,time:d.time,resultTitle:d.mode==='won'?'TWILIGHT SEALED':'VANGUARD DOWN',resultAction:'PLAY AGAIN'};}
 function notify(force=false){let s=getState(),k=[s.mode,s.stage,s.phase,s.score,s.lives,s.hp,s.weapon].join('|');if(force||notice!==k){notice=k;try{onStateChange(s)}catch{}}return s}
 function setup(stage,carry=false){const p=d.player;d.stage=stage;d.layoutVersion=2;level=emberLevel(stage);d.mode='playing';d.phase=level.mode==='corridor'?'chamber':'explore';d.room=1;d.stageTime=0;d.transition=0;d.shots=[];d.hostiles=[];d.effects=[];d.warnings=[];d.loot=[];d.boss=null;d.enemies=level.enemies.map(s=>actor(s,d.uid++,stage));d.pods=level.pods.map(s=>({...s,uid:d.uid++,hp:1}));
  let x=level.mode==='corridor'?192:level.mode==='climb'?110:30,y=level.mode==='corridor'?190:level.mode==='climb'?level.floor:192;
  d.player=player(x,y);if(carry){d.player.weapon=p.weapon;d.player.hp=3;d.player.shield=p.shield}d.checkpointX=x;d.checkpointY=y;d.camX=0;d.camY=level.mode==='climb'?climbCameraY(level,y):0;
  if(level.mode==='corridor')roomSetup();sound('entry');notify(true);
 }
 function roomSetup(){d.hostiles=[];d.shots=[];d.pods=[];d.enemies=[];d.warnings=[];const final=d.room===level.rooms;
  if(d.layoutVersion===2){for(const source of emberChamber(d.stage,d.room))d.enemies.push({...actor(source,d.uid++,d.stage),seal:true,hp:2+(final?1:0),w:26,h:28});if(final)bossStart(true);return;}
  const gap=d.stage===2?88:76;for(let k=0;k<(d.stage===2?3:4);k++){const x=192+(k-((d.stage===2?3:4)-1)/2)*gap;d.enemies.push({...actor({x,y:84,id:level.foes[k%level.foes.length]},d.uid++,d.stage),seal:true,hp:2+(final?1:0),w:26,h:28});}
  if(final)bossStart(true);
 }
 function reset(){let b=Math.max(d.best,d.score);d=initial(seed,b);random=rng(d.seed);setup(1);return true}
 function start(){return !disposed&&d.mode==='title'&&reset()}
 function restart(){return !disposed&&reset()}
 function continueRun(){if(disposed||d.mode!=='lost')return false;d.lives=3;d.mode='playing';const fresh=player(d.checkpointX,d.checkpointY);fresh.inv=3;d.player=fresh;d.hostiles=[];d.shots=[];d.warnings=[];if(level.mode==='climb')d.camY=climbCameraY(level,fresh.y);else d.camX=Math.max(0,fresh.x-90);sound('entry');notify(true);return true;}
 function setPaused(on){if(on&&d.mode==='playing'){d.mode='paused';sound('stop');}else if(!on&&d.mode==='paused'){d.mode='playing';d.player.jumpEdge=false;}return notify(true)}
 function award(v){d.score+=v;d.best=Math.max(d.best,d.score);if(d.score>=d.nextLife){d.lives=Math.min(6,d.lives+1);d.nextLife+=8000;sound('pickup');}}
 function spark(x,y,color='#f6dca6',n=8){for(let k=0;k<n&&d.effects.length<130;k++){const a=rand()*6.283,s=14+rand()*48;tPush({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:.22+rand()*.36,color})}}
 function tPush(v){d.effects.push(v)}
 function fire(p,dx,dy){const w=EMBER_WEAPONS[p.weapon]||EMBER_WEAPONS.pulse,ang=Math.atan2(dy,dx);
  for(const delta of w.spread){if(d.shots.length>95)break;const a=ang+delta;d.shots.push({x:p.x+Math.cos(a)*13,y:p.y-(p.crouch?5:10)+Math.sin(a)*10,vx:Math.cos(a)*w.speed,vy:Math.sin(a)*w.speed,kind:p.weapon,damage:w.damage,t:1.5,...(d.layoutVersion===2&&p.weapon==='beam'?{pierce:1,hitIds:[]}:{} )});}
  p.cool=w.rate;p.shotFlash=.075;sound('fire'+(EMBER_WEAPONS[p.weapon]?p.weapon[0].toUpperCase()+p.weapon.slice(1):'Pulse'));
 }
 function hostile(x,y,p,spread=0,speed=82,style='basic'){if(d.hostiles.length>=95)return;const a=Math.atan2(p.y-12-y,p.x-x)+spread;d.hostiles.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,t:4,style});}
 function drop(x,y,type){d.loot.push({x,y,vy:-35,type,t:12,bob:0});}
 function damage(force=false){const p=d.player;if(p.inv>0&&!force)return;if(p.shield&&!force){p.shield=0;p.inv=1.1;spark(p.x,p.y-10,'#8ae2ec',12);sound('shield');return;}
  spark(p.x,p.y-10,'#f09182',10);p.hp-=force?3:1;p.inv=1.7;sound('hurt');if(p.hp>0)return;
  d.lives--;if(d.lives<=0){d.mode='lost';sound('lost');notify(true);return;}
  const fresh=player(d.checkpointX,d.checkpointY);fresh.inv=3;d.player=fresh;d.hostiles=[];d.shots=[];d.warnings=[];if(level.mode==='climb')d.camY=climbCameraY(level,fresh.y);else d.camX=Math.max(0,fresh.x-90);sound('entry');
 }
 // Directional one-way platform crossing uses the same feet anchor and
 // downward overlap rule as Epoch Strike, adapted to hand-authored ledges.
 function feet(p,dt){const prev=p.y;p.vy=Math.min(335,p.vy+500*dt);p.y+=p.vy*dt;p.grounded=false;
  if(p.vy>=0&&p.drop<=0){let landing=null;for(const a of level.platforms){if(p.x+5>a.x&&p.x-5<a.x+a.w&&prev<=a.y+.02&&p.y>=a.y&&(!landing||a.y<landing.y))landing=a;}
   if(landing){if(p.vy>96)sound('land');p.y=landing.y;p.vy=0;p.grounded=true;}
  }p.drop=Math.max(0,p.drop-dt);
 }
 function bossStart(corridor=false){if(d.boss)return;const x=corridor?192:level.mode==='climb'?265:level.len-60,y=corridor?75:level.mode==='climb'?132:level.floor;
  d.boss={x,y,originX:x,originY:y,uid:d.uid++,id:level.actor,w:42,h:42,hp:22+d.stage*5,maxHp:22+d.stage*5,clock:0,shot:1.1,flash:0,pattern:level.pattern};d.phase='boss';d.checkpointX=corridor?192:level.mode==='climb'?110:level.len-255;d.checkpointY=corridor?190:level.mode==='climb'?132:level.floor;sound('boss');
 }
 function legacyBossTick(b,dt){const p=d.player;b.clock+=dt;b.flash=Math.max(0,b.flash-dt);b.shot-=dt;
  const a=b.clock;switch(b.pattern){
   case'roots':b.x=b.originX+Math.sin(a*.8)*17;break;
   case'gates':b.x=192+Math.sin(a*.7)*58;break;
   case'web':b.x=192+Math.sin(a*1.05)*104;b.y=b.originY+Math.sin(a*2)*8;break;
   case'mirror':b.x=192+Math.sin(a*.95)*94;b.y=b.originY+Math.cos(a*1.45)*4;break;
   case'charge':b.x=b.originX-50-Math.sin(a*1.35)*42;break;
   case'vent':b.y=b.originY-12-(Math.sin(a*2)+1)*10;break;
   case'sweep':b.x=b.originX-55+Math.sin(a*.8)*48;b.y=b.originY-35+Math.sin(a*1.8)*20;break;
   case'crown':b.x=b.originX-40+Math.sin(a*.9)*45;b.y=b.originY-24+Math.sin(a*1.9)*23;break;
  }
  if(b.shot<=0){b.shot=Math.max(.8,1.95-d.stage*.09);
   const spread=b.pattern==='mirror'||b.pattern==='crown'?[-.26,0,.26]:b.pattern==='roots'||b.pattern==='gates'?[0]:[-.16,.16];
   for(const v of spread)hostile(b.x,b.y-b.h*.53,p,v,55+d.stage*4);
   if(b.pattern==='crown'&&d.enemies.filter(e=>e.summoned).length<2){const id='ghost';d.enemies.push({...actor({id,x:b.x-25,y:b.y-25},d.uid++,d.stage),summoned:true});}
   spark(b.x,b.y-b.h*.6,'#dfbeda',3);sound('enemy');
  }
 }
 const ops=(p)=>({fire:hostile,spark,sound,damage:()=>damage(),hazard:h=>{if((d.warnings||=[]).length<8)d.warnings.push({...h,age:0});},summon:b=>{if(d.enemies.filter(e=>e.summoned).length<2)d.enemies.push({...actor({id:'ghost',x:b.x-25,y:b.y-25},d.uid++,d.stage),summoned:true});}});
 function killBoss(){const b=d.boss;if(!b)return;spark(b.x,b.y-b.h/2,'#f7cb83',30);d.boss=null;d.enemies=[];d.hostiles=[];d.shots=[];d.warnings=[];d.cleared++;d.lives=Math.min(6,d.lives+1);award(1500+d.stage*400);d.phase='clear';d.transition=1.4;sound('clear');}
 function progress(dt){if(d.phase==='clear'){d.transition-=dt;if(d.transition<=0){if(d.stage>=8){d.mode='won';sound('won');}else setup(d.stage+1,true);}return true}return false}
 function step(dt,input){
  if(d.mode!=='playing')return;d.time+=dt;d.stageTime+=dt;if(progress(dt))return;const p=d.player,ix=clamp(Number(input.x)||0,-1,1),iy=clamp(Number(input.y)||0,-1,1),left=Math.abs(ix)>.23,vertical=Math.abs(iy)>.23;
  p.inv=Math.max(0,p.inv-dt);p.cool=Math.max(0,p.cool-dt);p.shotFlash=Math.max(0,p.shotFlash-dt);
  if(left)p.face=Math.sign(ix);p.crouch=level.mode!=='climb'&&p.grounded&&iy>.45&&!left;
  let dx=left?Math.sign(ix):vertical&&iy<0?0:p.face,dy=vertical&&(!p.crouch||left)?Math.sign(iy):0;if(level.mode==='corridor'){dx=0;dy=-1;}
  const ln=Math.hypot(dx,dy)||1;p.aimX=dx/ln;p.aimY=dy/ln;
  const jump=!!input.secondary;
  if(d.layoutVersion===2){
   p.coyote=p.grounded?.095:Math.max(0,(p.coyote||0)-dt);
   p.jumpBuffer=jump&&!p.jumpEdge?.12:Math.max(0,(p.jumpBuffer||0)-dt);
   if(p.jumpBuffer>0&&(p.grounded||p.coyote>0)){
    const lower=level.platforms.some(a=>a.y>p.y+8&&a.y<=p.y+100&&p.x>=a.x+4&&p.x<=a.x+a.w-4);
    if(iy>.55&&level.mode!=='corridor'&&p.grounded&&p.y<level.floor&&lower){p.drop=.23;p.y+=2;p.grounded=false;}
    else if(iy<=.55||level.mode==='corridor'){p.vy=-234;p.grounded=false;sound('jump');}
    p.jumpBuffer=p.coyote=0;
   }
  }else if(jump&&!p.jumpEdge&&p.grounded){if(iy>.55&&level.mode!=='corridor'){p.drop=.23;p.y+=2;p.grounded=false;}else{p.vy=-234;p.grounded=false;sound('jump');}}
  p.jumpEdge=jump;
  if(level.mode==='corridor'){
   p.vx+=(ix*104-p.vx)*Math.min(1,dt*15);p.x=clamp(p.x+p.vx*dt,32,352);
   if(p.vy<0||p.y<190){p.vy+=610*dt;p.y+=p.vy*dt;if(p.y>=190){if(p.vy>96)sound('land');p.y=190;p.vy=0;p.grounded=true;}}
   else{p.y=190;p.grounded=true;}
   // Clearing seals opens the next chamber; forward commits the advance.
   if(!d.boss&&!d.enemies.length){d.phase='gate';if(iy<-.45){d.room++;d.phase='chamber';roomSetup();sound('entry');}}
  }else{
   const max=level.mode==='climb'?376:level.len-8;let speed=p.crouch?0:82;
   p.vx+=(ix*speed-p.vx)*Math.min(1,dt*(level.theme==='snow'?5:18));p.x=clamp(p.x+p.vx*dt,8,max);feet(p,dt);
   if(level.mode==='climb'){
    d.camY=climbCameraY(level,p.y,d.camY);
    if(p.grounded&&p.y<d.checkpointY-75){d.checkpointX=p.x;d.checkpointY=p.y;}
    if(p.y>level.floor+48||p.y>d.camY+238){damage(true);return;}
    if(p.y<=145&&!d.boss)bossStart();
   }else{
    d.camX=clamp(p.x-132,0,level.len-384);
    if(p.grounded&&p.x>d.checkpointX+180&&p.x<level.len-300){
     const support=level.platforms.find(a=>Math.abs(a.y-p.y)<.1&&p.x>=a.x&&p.x<=a.x+a.w);
     if(d.layoutVersion!==2||support&&support.w>=34&&!level.hazards.some(h=>h.y===p.y&&Math.abs(h.x-p.x)<h.w+22)){
      d.checkpointX=support?clamp(p.x,support.x+14,support.x+support.w-14):p.x;d.checkpointY=p.y;
     }
    }
    if(p.y>245){damage(true);return;}
    if(p.x>=level.len-300&&!d.boss)bossStart();
    if(d.boss&&p.x<level.len-384)p.x=level.len-384;
   }
  }
  p.walk+=Math.abs(p.vx)*dt/13;
  if((input.fire||input.action)&&p.cool===0)fire(p,p.aimX,p.aimY);
  const view=e=>level.mode==='corridor'||(e.x>d.camX-44&&e.x<d.camX+428&&e.y>d.camY-64&&e.y<d.camY+260);
  const attackOps=ops(p);
  for(const e of d.enemies){if(!view(e))continue;if(d.layoutVersion===2){tickEmberEnemy(e,p,level,d.stage,dt,attackOps);if(d.player!==p||d.mode!=='playing')return;continue;}e.clock+=dt;e.flash=Math.max(0,e.flash-dt);e.shot-=dt;
   const s=specs[e.id];e.dir=p.x<e.x?-1:1;
   if(s.mount){
    // Mounted ward: stationary base registered to the same platform as its art.
    // The native pixel chamber lights amber for the final .4s, then fires.
    if(e.shot<=0){e.shot=2.35+(e.uid%4)*.24;hostile(e.x+e.dir*11,e.y-13,p,0,62+d.stage*3);spark(e.x+e.dir*11,e.y-13,'#efd29b',3);sound('enemy');}
    continue;
   }
   if(level.mode==='corridor'){
    if(d.stage===4)e.x=clamp(e.originX+Math.sin(e.clock*.9+e.uid)*18,32,352);
   }else if(!e.seal){if(s.fly)e.y=e.originY-14+Math.sin(e.clock*2.5+e.uid)*15;
    e.x=clamp(e.originX+Math.sin(e.clock*s.speed/25+e.uid)*(s.fly?30:20),e.originX-35,e.originX+35);}
   if((s.shot||e.seal)&&e.shot<=0){e.shot=1.9+(e.uid%4)*.32;hostile(e.x,e.y-12,p,0,55+d.stage*3);spark(e.x,e.y-12,'#d2b3c5',2);}
   if(level.mode!=='corridor'&&Math.abs(e.x-p.x)<11&&Math.abs(e.y-10-(p.y-10))<16)damage();
  }
  if(d.boss){if(d.layoutVersion===2)tickEmberBoss(d.boss,p,level,d.stage,dt,attackOps);else legacyBossTick(d.boss,dt);if(d.player!==p||d.mode!=='playing')return;}
  for(const e of d.pods){e.bob=Math.sin(d.time*3+e.uid)*4;if(!view(e))continue;}
  const hitEnemy=(enemy,amount,b)=>{if(enemy.hp<=0)return;enemy.hp-=amount;enemy.flash=.12;spark(b.x,b.y,'#ffdba4',3);if(enemy.hp>0)sound('hit');if(enemy.hp<=0){d.kills++;award(enemy.seal?180:100);if(!enemy.seal&&(d.kills%4===0||enemy.summoned))drop(enemy.x,enemy.y-14,EMBER_DROPS[(d.kills+d.stage)%EMBER_DROPS.length]);spark(enemy.x,enemy.y-12,'#b2e4b8',8);sound('enemyDown');}};
  for(const b of d.shots){b.t-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;
   if(b.t<=0)continue;const pod=d.pods.find(e=>e.hp>0&&Math.abs(b.x-e.x)<8&&Math.abs(b.y-e.y-e.bob)<8);
   if(pod){pod.hp=0;sound('break');drop(pod.x,pod.y,pod.type);spark(pod.x,pod.y, '#9fe3b5');award(50);b.t=0;continue;}
   const enemy=d.enemies.find(e=>e.hp>0&&view(e)&&!b.hitIds?.includes(e.uid)&&shootable(b.x,b.y,e,3));
   if(enemy){hitEnemy(enemy,b.damage,b);
    if(d.layoutVersion===2&&b.kind==='flare'){spark(b.x,b.y,'#f39768',10);for(const other of d.enemies)if(other!==enemy&&other.hp>0&&Math.hypot(other.x-b.x,other.y-10-b.y)<23)hitEnemy(other,1,b);}
    if(b.pierce>0){b.pierce--;b.hitIds.push(enemy.uid);}else b.t=0;
    continue;}
   if(d.boss&&shootable(b.x,b.y,d.boss,4)){const shielded=level.mode==='corridor'&&d.enemies.some(e=>e.hp>0);b.t=0;if(shielded){spark(b.x,b.y,'#82b9db',3);sound('shield');continue;}
    d.boss.hp-=b.damage;d.boss.flash=.1;spark(b.x,b.y,'#ffe0a0',3);if(d.boss.hp<=0)killBoss();else sound('hit');}
  }
  d.shots=d.shots.filter(b=>b.t>0);d.enemies=d.enemies.filter(e=>e.hp>0);d.pods=d.pods.filter(e=>e.hp>0);
  for(const b of d.hostiles){b.t-=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;if(shootable(b.x,b.y,{x:p.x,y:p.y,h:p.crouch?9:23,w:11},2)){b.t=0;damage();if(d.player!==p||d.mode!=='playing')return;}}
  d.hostiles=d.hostiles.filter(b=>b.t>0);
  for(const l of d.loot){l.t-=dt;l.bob=(l.bob||0)+dt;l.vy=Math.min(72,l.vy+160*dt);const old=l.y;l.y+=l.vy*dt;
   for(const a of level.platforms)if(l.x>=a.x&&l.x<=a.x+a.w&&old<=a.y-9&&l.y>=a.y-9){l.y=a.y-9;l.vy=0;}
   if(level.mode==='corridor'&&l.y>181){l.y=181;l.vy=0;}
   if(Math.abs(l.x-p.x)<14&&Math.abs(l.y-(p.y-12))<18){l.t=0;if(l.type==='heart')p.hp=Math.min(3,p.hp+1);else if(l.type==='shield')p.shield=1;else p.weapon=l.type;award(100);sound('pickup');}
  }d.loot=d.loot.filter(l=>l.t>0);
  if(level.hazards.length)for(const h of level.hazards)if(emberHazardState(h,d.layoutVersion===2?d.stageTime:d.time)==='active'&&Math.abs(p.x-h.x)<h.w&&p.y>h.y-21&&p.y<h.y+8){damage();if(d.player!==p||d.mode!=='playing')return;}
  if(d.warnings){for(const h of d.warnings){h.age+=dt;if(h.age>=h.warning&&h.age<h.warning+h.active&&Math.abs(p.x-h.x)<h.w&&p.y>h.y-36&&p.y<h.y+8){damage();if(d.player!==p||d.mode!=='playing')return;}}d.warnings=d.warnings.filter(h=>h.age<h.warning+h.active); }
  for(const f of d.effects){f.t-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;}d.effects=d.effects.filter(f=>f.t>0);
 }
 function update(dt,input={}){if(disposed)return false;dt=clamp(Number(dt)||0,0,.12);d.clock+=dt;if(d.mode==='playing'){d.acc+=dt;while(d.acc+1e-9>=STEP&&d.mode==='playing'){d.acc=Math.max(0,d.acc-STEP);step(STEP,input);}notify();}return true}
 function draw(){if(!ctx||disposed)return;ctx.imageSmoothingEnabled=false;if(d.mode==='title')drawEmberTitle(ctx,d,atlas,terrain);else{drawEmberPlay(ctx,d,level,atlas,terrain);if(d.mode!=='playing')drawEmberResult(ctx,d);}}
 function exportSave(){if(!['playing','paused'].includes(d.mode))return null;const s=copy(d);s.mode='paused';s.player.jumpEdge=false;return s}
 function validateSave(s){if(!s||s.v!==1||s.kind!=='ember-vanguard'||s.mode!=='paused'||!Number.isInteger(s.stage)||s.stage<1||s.stage>8||!Number.isInteger(s.rngCount)||s.rngCount<0||s.rngCount>350000||!s.player||!EMBER_WEAPONS[s.player.weapon])return false;
  if(!Number.isInteger(s.lives)||s.lives<1||s.lives>6||!Number.isFinite(s.score)||s.score<0||!Number.isFinite(s.player.x+s.player.y+s.player.hp+s.camX+s.camY+s.acc+s.time+s.stageTime)||s.acc<0||s.acc>STEP+.001||s.player.hp<1||s.player.hp>3)return false;
  const lev=emberLevel(s.stage,s.layoutVersion??1);if(s.layoutVersion!==undefined&&s.layoutVersion!==2)return false;if(s.warnings&&(!Array.isArray(s.warnings)||s.warnings.length>8||s.warnings.some(h=>!Number.isFinite(h.x+h.y+h.warning+h.active+h.age+h.w))))return false;if(!['explore','boss','clear','chamber','gate'].includes(s.phase)||lev.mode==='corridor'&&(!Number.isInteger(s.room)||s.room<1||s.room>lev.rooms))return false;
  if(!['enemies','pods','loot','shots','hostiles','effects'].every(k=>Array.isArray(s[k])&&s[k].length<=160&&s[k].every(o=>o&&Number.isFinite(o.x+o.y))))return false;
  if(s.enemies.some(e=>!specs[e.id]||!Number.isFinite(e.hp+e.clock+e.originX+e.originY+e.shot))||s.boss&&(!Number.isFinite(s.boss.hp+s.boss.x+s.boss.y+s.boss.clock)||s.boss.id!==lev.actor))return false;
  return Number.isFinite(s.seed)&&Number.isFinite(s.uid)&&Number.isFinite(s.checkpointX+s.checkpointY+s.transition+s.clock+s.best+s.nextLife);
 }
 function importSave(s){if(disposed||!validateSave(s))return false;d=copy(s);level=emberLevel(d.stage,d.layoutVersion??1);if(level.mode==='climb')d.camY=climbCameraY(level,d.player.y,d.camY);random=rng(d.seed);for(let k=0;k<d.rngCount;k++)random();notify(true);return true;}
 function dispose(){disposed=true;ctx=null;sound('stop');return true;}
 return Object.freeze({getState,start,restart,continueRun,setPaused,update,draw,inspect:()=>copy(d),exportSave,importSave,validateSave,dispose});
}
