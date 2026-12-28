import {FRONTIER_UNITS as U,FRONTIER_CARDS as CARDS,FRONTIER_STAGES as STAGES,FRONTIER_LANES as LANES} from './felix-arcade-frontier-data.mjs';
import {drawFrontierFrame} from './felix-arcade-frontier-art.mjs';
import * as atlasArt from './felix-arcade-sprite-art.mjs';
export {FRONTIER_UNITS,FRONTIER_CARDS,FRONTIER_STAGES,FRONTIER_LANES} from './felix-arcade-frontier-data.mjs';
export const FRONTIER_WIDTH=384,FRONTIER_HEIGHT=216;
const cap=(n,a,b)=>Math.min(b,Math.max(a,n)),clone=v=>JSON.parse(JSON.stringify(v)),finite=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
const MAX_UNIT=70,MAX_SHOT=100,MAX_EFFECT=60,STEP=1/60;
const LEFT=40,RIGHT=344,MINE=82;
function rng(seed){let n=seed>>>0;return {next(){n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296},get state(){return n}};}
export function createLegendaryFrontierGame({canvas=null,seed=4321,highScore=0,onStateChange,onHighScore,onSound,assets}={}){
 let ctx=canvas?.getContext?.('2d')||null,atlas=assets?.atlas||assets?.sprites||null;
 if(canvas){canvas.width=FRONTIER_WIDTH;canvas.height=FRONTIER_HEIGHT;if(ctx)ctx.imageSmoothingEnabled=false;}
 let disposed=false;const assetsReady=atlas||!canvas?Promise.resolve():atlasArt.loadArcadeSpriteAtlas().then(a=>{if(!disposed)atlas=a}).catch(()=>{});
 let mode='title',phase='fight',stage=0,runSeed=Number(seed)>>>0||4321,random=rng(runSeed),elapsed=0,score=0,best=Math.max(0,Math.floor(highScore||0)),uid=1,ore=120,home=360,homeMax=360,keep=265,keepMax=265,units=[],shots=[],effects=[],lane=1,card=0,deployCd=0,gatherCd=[0,0,0],mineStock=[12,12,12],spawnClock=4,bossSpawned=false,bossDefeated=false,bossLane=1,notice='',noticeTime=0,attract=0,selectX=0,selectY=0,selectClock=0,lastAction=false,lastSecondary=false,lastNotify='';
 const sound=id=>{try{onSound?.(id)}catch{}};
 const setNotice=(text,t=1.5)=>{notice=text;noticeTime=t};
 function getState(){return {title:'LEGENDARY FRONTIER',mode,phase,stage:stage+1,level:stage+1,score,highScore:best,time:elapsed,resource:Math.floor(ore),hp:Math.ceil(home),maxHp:homeMax,enemyHP:Math.ceil(keep),enemyMaxHP:keepMax,selection:card,lane,boss:STAGES[stage].boss?U[STAGES[stage].boss].name:null,choices:[],resultTitle:mode==='won'?'THE FRONTIER IS YOURS':mode==='lost'?'THE KEEP HAS FALLEN':undefined,resultAction:'NEW CAMPAIGN'};}
 function notify(force=false){const m=getState(),sig=JSON.stringify([m.mode,m.phase,m.stage,m.score,m.resource,m.hp,m.enemyHP,m.selection,m.lane]);if(force||sig!==lastNotify){lastNotify=sig;onStateChange?.(m)}}
 function stageStart(i){
  stage=i;phase='fight';elapsed=0;homeMax=360+stage*18;home=homeMax;keepMax=STAGES[stage].keep;keep=keepMax;
  ore=120+stage*8;units=[];shots=[];effects=[];lane=1;card=0;deployCd=0;gatherCd=[0,0,0];mineStock=[12,12,12];
  spawnClock=4.0;bossSpawned=false;bossDefeated=false;bossLane=1;selectX=selectY=selectClock=0;notice=STAGES[stage].name;noticeTime=2.2;lastAction=lastSecondary=false;sound('entry');notify(true);
 }
 function start(newSeed=runSeed){if(disposed)return false;runSeed=Number(newSeed)>>>0||4321;random=rng(runSeed);mode='playing';score=0;uid=1;stageStart(0);return true;}
 function restart(){return start(runSeed)}
 function returnToTitle(){if(disposed)return false;mode='title';units=[];shots=[];effects=[];attract=0;notify(true);return true;}
 function setPaused(v=true){if(disposed)return false;if(v&&mode==='playing')mode='paused';else if(!v&&mode==='paused')mode='playing';else return false;lastAction=lastSecondary=false;notify(true);return true}
 function spawn(type,side,l,boss=false){
  if(units.length>=MAX_UNIT||!U[type])return null;const d=U[type],scale=side>0?1+stage*.045:!boss?STAGES[stage].scale:1;
  const q={id:uid++,type,side,lane:l,x:side>0?LEFT:RIGHT,hp:Math.round(d.hp*scale),maxHp:Math.round(d.hp*scale),cd:0,age:0,hit:0,attack:0,moving:false,workerState:type==='miner'?'out':null,workerClock:0,workerCargo:0,boss:!!boss};
  units.push(q);return q;
 }
 function deploy(){const type=CARDS[card],d=U[type];if(deployCd>0||phase!=='fight')return false;
  if(ore<d.cost){setNotice('NEED '+d.cost+' ORE',.75);sound('deny');deployCd=.26;return false;}
  if(units.filter(u=>u.side>0).length>=35||units.some(u=>u.side===1&&u.lane===lane&&u.x<LEFT+10)||type==='miner'&&units.some(u=>u.side===1&&u.lane===lane&&u.type==='miner')){setNotice(type==='miner'?'ONE MINER PER LANE':'WAIT FOR CLEAR PATH',.8);deployCd=.24;return false;}
  if(!spawn(type,1,lane))return false;ore-=d.cost;deployCd=.40;sound('deploy');return true;
 }
 function gather(){if(phase!=='fight'||gatherCd[lane]>0)return false;const n=Math.min(12,Math.floor(mineStock[lane]));if(n<2){setNotice('MINE RECHARGING',.7);sound('deny');return false;}
  mineStock[lane]-=n;ore=cap(ore+n,0,450);gatherCd[lane]=2.8;score+=n;setNotice('+'+n+' ORE',.7);sound('gather');return true;
 }
 function kill(q){if(q.hp>0)return;const d=U[q.type];if(q.side<0){score+=q.boss?600:Math.round(d.hp*.7);ore=cap(ore+(q.boss?30:5),0,450);if(q.boss){bossDefeated=true;setNotice(d.name.toUpperCase()+' FALLS',2);sound('bossDown');}else sound('enemyDown');}
  if(effects.length<MAX_EFFECT)effects.push({x:q.x,lane:q.lane,t:.35,color:q.side>0?'#92d09b':'#d79878',kind:'vanish'});
 }
 function harm(q,amount){if(!q||q.hp<=0)return false;q.hp=Math.max(0,q.hp-amount);q.hit=.17;if(q.hp<=0)kill(q);return true;}
 function hitKeep(side,damage){if(side>0){keep=Math.max(STAGES[stage].boss&&!bossDefeated?1:0,keep-damage);}else home=Math.max(0,home-damage);sound('keep');}
 function attack(q,target){
  const d=U[q.type],weight=q.side>0?1+stage*.055:!q.boss?STAGES[stage].scale:1,damage=Math.round(d.damage*weight);
  q.cd=d.cd;q.attack=.23;
  if(d.reach>30){if(shots.length<MAX_SHOT)shots.push({id:uid++,side:q.side,lane:q.lane,x:q.x+q.side*6,to:target?.id||null,damage,splash:q.type==='mage',color:d.color,speed:q.type==='mage'||q.type==='mageEnemy'||q.boss?105:148,ttl:2.8});sound(q.type==='mage'||q.type==='mageEnemy'||q.boss?'magic':'arrow');}
  else{if(target)harm(target,damage);else hitKeep(q.side,damage);sound('clash');}
 }
 function movement(q,dt,nearby){
  if(q.hp<=0)return;const startX=q.x;q.moving=false;q.age+=dt;q.cd=Math.max(0,q.cd-dt);q.attack=Math.max(0,q.attack-dt);q.hit=Math.max(0,q.hit-dt);
  const d=U[q.type];let e=null,nearest=Infinity;
  for(const v of nearby)if(v.hp>0&&v.side!==q.side){const gap=Math.abs(v.x-q.x);if(gap<nearest){nearest=gap;e=v;}}
  if(q.type==='miner'){
   const threatened=e&&Math.abs(e.x-q.x)<17;
   if(threatened)q.workerState='return';
   if(q.workerState==='out'){q.x=Math.min(MINE,q.x+d.speed*dt);if(q.x>=MINE){q.workerState='mine';q.workerClock=1.1;}}
   else if(q.workerState==='mine'){q.workerClock-=dt;if(q.workerClock<=0){q.workerCargo=18;q.workerState='return';}}
   else{q.x=Math.max(LEFT,q.x-d.speed*dt);if(q.x<=LEFT){if(q.workerCargo){ore=cap(ore+q.workerCargo,0,450);score+=q.workerCargo;sound('gather');q.workerCargo=0;}q.workerState='out';}}
   q.moving=Math.abs(q.x-startX)>.001;return;
  }
  const castle=q.side>0?RIGHT:LEFT,dist=e?Math.abs(e.x-q.x):Math.abs(castle-q.x),target=e||null;
  if(dist<=d.reach+(q.boss?5:0)){if(q.cd<=0)attack(q,target);return;}
  let next=q.x+q.side*d.speed*dt;
  if(e){const bound=e.x-q.side*(d.reach-1);next=q.side>0?Math.min(next,bound):Math.max(next,bound);}
  else next=q.side>0?Math.min(next,castle-d.reach+1):Math.max(next,castle+d.reach-1);
  let ahead=null,aheadGap=Infinity;
  for(const v of nearby)if(v!==q&&v.hp>0&&v.type!=='miner'&&v.side===q.side){const gap=(v.x-q.x)*q.side;if(gap>0&&gap<aheadGap){aheadGap=gap;ahead=v;}}
  if(ahead){const bound=ahead.x-q.side*(ahead.boss?22:13);next=q.side>0?Math.min(next,Math.max(q.x,bound)):Math.max(next,Math.min(q.x,bound));}
  q.x=cap(next,LEFT,RIGHT);q.moving=Math.abs(q.x-startX)>.001;
 }
 function projectiles(dt){
  for(const s of shots){s.ttl-=dt;if(s.ttl<=0)continue;
   const target=units.find(q=>q.id===s.to&&q.hp>0),x=target?.x??(s.side>0?RIGHT:LEFT);
   const next=s.x+s.side*s.speed*dt,hit=(x-s.x)*s.side<=Math.abs(next-s.x)+2;
   if(hit){s.ttl=0;if(target){harm(target,s.damage);if(s.splash)for(const q of units)if(q!==target&&q.side!==s.side&&q.lane===s.lane&&Math.abs(q.x-target.x)<23)harm(q,Math.round(s.damage*.48));}
    else if(s.to==null)hitKeep(s.side,s.damage);
    if(effects.length<MAX_EFFECT)effects.push({x,lane:s.lane,t:.20,color:s.color,kind:'impact'});
   }else s.x=next;
  }shots=shots.filter(s=>s.ttl>0);
 }
 function wave(){
  const d=STAGES[stage],enemies=units.filter(u=>u.side<0).length;
  if(enemies<31){const l=Math.floor(random.next()*3),type=d.foes[Math.floor(random.next()*d.foes.length)];spawn(type,-1,l);
   if(stage>=4&&random.next()<.22+stage*.045){const j=(l+1+Math.floor(random.next()*2))%3;spawn(d.foes[Math.floor(random.next()*d.foes.length)],-1,j);}
  }
  spawnClock=d.wave*(.86+random.next()*.30);
 }
 function beginBoss(){
  const d=STAGES[stage];if(!d.boss||bossSpawned)return;
  bossLane=Math.floor(random.next()*3);if(!spawn(d.boss,-1,bossLane,true))return;
  bossSpawned=true;setNotice(U[d.boss].name.toUpperCase()+' - LANE '+(bossLane+1),3);sound('boss');
 }
 function finishLevel(){score+=300+(stage+1)*60+Math.floor(home);sound('clear');if(stage===9){mode='won';best=Math.max(best,score);onHighScore?.({score,highScore:best,won:true});}else{phase='between';setNotice('SECTOR SECURED',999);lastAction=true;}notify(true);}
 function step(dt,v){
  if(phase==='between'){if((v.action||v.fire)&&!lastAction)stageStart(stage+1);lastAction=!!(v.action||v.fire);return;}
  elapsed+=dt;deployCd=Math.max(0,deployCd-dt);noticeTime=Math.max(0,noticeTime-dt);
  ore=cap(ore+dt*(2.8+stage*.15),0,450);
  for(let i=0;i<3;i++){gatherCd[i]=Math.max(0,gatherCd[i]-dt);mineStock[i]=Math.min(12,mineStock[i]+dt*3.0);}
  const sx=Math.abs(v.x||0)>.42?Math.sign(v.x):0,sy=Math.abs(v.y||0)>.42?Math.sign(v.y):0;selectClock-=dt;
  if((sx!==selectX||sy!==selectY||selectClock<=0)&&(sx||sy)){if(sx)card=(card+sx+CARDS.length)%CARDS.length;if(sy)lane=(lane+sy+3)%3;selectClock=.26;}
  selectX=sx;selectY=sy;
  if(v.pointerTap&&Number.isFinite(v.pointerX+v.pointerY)){
   if(v.pointerY>=169){card=cap(Math.floor((v.pointerX-3)/76),0,4);}
   else if(v.pointerY>37){lane=cap(Math.round((v.pointerY-LANES[0])/42),0,2);if(v.pointerX<109&&v.pointerX>54)gather();else deploy();}
  }
  const a=!!(v.action||v.fire),b=!!v.secondary;if(a&&!lastAction)deploy();if(b&&!lastSecondary)gather();lastAction=a;lastSecondary=b;
  spawnClock-=dt;if(spawnClock<=0)wave();
  if(STAGES[stage].boss&&!bossSpawned&&(elapsed>=22+stage*1.5||keep<=keepMax*.58))beginBoss();
  // Move each team's front line first, so following troops respect spacing.
  const ordered=units.slice().sort((a,b)=>a.side===b.side?(b.x-a.x)*a.side:a.side-b.side),laneUnits=[[],[],[]];
  for(const q of units)laneUnits[q.lane].push(q);
  for(const q of ordered)movement(q,dt,laneUnits[q.lane]);projectiles(dt);units=units.filter(q=>q.hp>0);
  for(const e of effects)e.t-=dt;effects=effects.filter(e=>e.t>0);
  if(home<=0){mode='lost';best=Math.max(best,score);sound('lost');onHighScore?.({score,highScore:best,won:false});notify(true);}
  else if(keep<=0)finishLevel();
 }
 function update(dt,v={}){if(disposed)return getState();let t=cap(Number(dt)||0,0,.15);
  if(mode==='title'){attract+=t;return getState();}
  if(mode!=='playing')return getState();
  // Pointer events and button edges consume on the first substep only.
  let once=true;while(t>1e-8&&mode==='playing'){const h=Math.min(t,STEP);step(h,once?v:{...v,pointerTap:false});t-=h;once=false;}notify();return getState();}
 function draw(){if(disposed||!ctx)return false;drawFrontierFrame(ctx,{...getState(),stageIndex:stage,atlas,units,shots,effects,ore,home,keep,gatherCd,mineStock,notice:noticeTime>0?notice:'',noticeTime,bossSpawned,bossDefeated,bossLane,attract},atlasArt.drawArcadeSprite);return true;}
 function exportSave(){if(disposed||!['playing','paused'].includes(mode))return null;return clone({version:1,game:'legendary-frontier',mode,phase,stage,runSeed,random:random.state,elapsed,score,best,uid,ore,home,homeMax,keep,keepMax,units,shots,effects,lane,card,deployCd,gatherCd,mineStock,spawnClock,bossSpawned,bossDefeated,bossLane,notice,noticeTime});}
 function importSave(raw,validate=false){
  if(disposed||raw?.version!==1||raw.game!=='legendary-frontier'||!['playing','paused'].includes(raw.mode)||!['fight','between'].includes(raw.phase))return false;
  let s;try{s=clone(raw)}catch{return false}
  if(!Number.isInteger(s.stage)||s.stage<0||s.stage>9||!finite(s.runSeed,0,4294967295)||!finite(s.random,0,4294967295)||!finite(s.elapsed,0,100000)||!finite(s.ore,0,450)||!finite(s.score,0,100000000)||!finite(s.best,0,100000000)||!finite(s.uid,1,100000000)||s.homeMax!==360+s.stage*18||s.keepMax!==STAGES[s.stage].keep||!finite(s.home,0,s.homeMax)||!finite(s.keep,0,s.keepMax)||!Number.isInteger(s.card)||s.card<0||s.card>=CARDS.length||!Number.isInteger(s.lane)||s.lane<0||s.lane>2||!Array.isArray(s.gatherCd)||s.gatherCd.length!==3||!s.gatherCd.every(v=>finite(v,0,3))||!Array.isArray(s.mineStock)||s.mineStock.length!==3||!s.mineStock.every(v=>finite(v,0,12))||!finite(s.spawnClock,-1,8)||!finite(s.deployCd,0,1)||!finite(s.noticeTime,0,999)||typeof s.notice!=='string'||s.notice.length>90||typeof s.bossSpawned!=='boolean'||typeof s.bossDefeated!=='boolean'||!Number.isInteger(s.bossLane)||s.bossLane<0||s.bossLane>2)return false;
  if(!Array.isArray(s.units)||s.units.length>MAX_UNIT||s.units.some(q=>!q||!Object.hasOwn(U,q.type)||![1,-1].includes(q.side)||!Number.isInteger(q.lane)||q.lane<0||q.lane>2||!finite(q.x,LEFT,RIGHT)||!finite(q.id,1,100000000)||!finite(q.maxHp,1,1200)||!finite(q.hp,1,q.maxHp)||!finite(q.cd,0,3)||!finite(q.age,0,100000)||!finite(q.hit,0,1)||!finite(q.attack,0,1)||typeof q.moving!=='boolean'||!finite(q.workerClock,-1,2)||!finite(q.workerCargo,0,18)||![null,'mine','out','return'].includes(q.workerState)||typeof q.boss!=='boolean'||q.boss!==!!U[q.type].boss||(q.side>0)!==CARDS.includes(q.type))||new Set(s.units.map(q=>q.id)).size!==s.units.length)return false;
  if(!Array.isArray(s.shots)||s.shots.length>MAX_SHOT||s.shots.some(q=>!q||!finite(q.id,1,100000000)||![1,-1].includes(q.side)||!Number.isInteger(q.lane)||q.lane<0||q.lane>2||!finite(q.x,LEFT-8,RIGHT+8)||!finite(q.damage,1,100)||!finite(q.speed,50,200)||!finite(q.ttl,0,3)||!(q.to==null||finite(q.to,1,100000000))||typeof q.color!=='string'||typeof q.splash!=='boolean')||!Array.isArray(s.effects)||s.effects.length>MAX_EFFECT||s.effects.some(q=>!q||!finite(q.x,LEFT-8,RIGHT+8)||!Number.isInteger(q.lane)||q.lane<0||q.lane>2||!finite(q.t,0,.4)||typeof q.color!=='string'||!['impact','vanish'].includes(q.kind)))return false;
  if(validate)return true;const previousBest=best;
  ({mode,phase,stage,runSeed,elapsed,score,best,uid,ore,home,homeMax,keep,keepMax,units,shots,effects,lane,card,deployCd,gatherCd,mineStock,spawnClock,bossSpawned,bossDefeated,bossLane,notice,noticeTime}=s);best=Math.max(previousBest,best);random=rng(s.random);lastAction=lastSecondary=false;selectX=selectY=selectClock=0;notify(true);return true;
 }
 function inspect(){return clone({state:getState(),units,shots,ore,home,keep,elapsed,mineStock,gatherCd,bossSpawned,bossDefeated,bossLane,notice,runSeed,uid})}
 function dispose(){if(disposed)return false;disposed=true;mode='title';ctx=null;atlas=null;units=[];shots=[];effects=[];sound('stop');return true;}
 return Object.freeze({getState,start,restart,returnToTitle,setPaused,update,draw,exportSave,importSave,validateSave:s=>importSave(s,true),inspect,dispose,assetsReady});
}
