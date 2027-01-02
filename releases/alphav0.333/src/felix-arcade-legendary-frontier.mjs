import {FRONTIER_UNITS as U,FRONTIER_CARDS as CARDS,FRONTIER_STAGES as STAGES,FRONTIER_LANES as LANES} from './felix-arcade-frontier-data.mjs';
import {drawFrontierFrame} from './felix-arcade-frontier-art.mjs';
import * as atlasArt from './felix-arcade-sprite-art.mjs';
export {FRONTIER_UNITS,FRONTIER_CARDS,FRONTIER_STAGES,FRONTIER_LANES} from './felix-arcade-frontier-data.mjs';
export const FRONTIER_WIDTH=384,FRONTIER_HEIGHT=216;
const cap=(n,a,b)=>Math.min(b,Math.max(a,n)),clone=v=>JSON.parse(JSON.stringify(v)),finite=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
const MAX_UNIT=70,MAX_SHOT=100,MAX_EFFECT=60,STEP=1/60;
const LEFT=40,RIGHT=344,MINE=82,COMMANDS=['ONE','TYPE','ALL','ADV','HOLD','BACK','FORM','POWER'];
const battleGoal=i=>i%2===0?'defense':'siege',defenseDuration=i=>42+i*3;
const stable=q=>Math.abs((q.lanePos??q.lane)-q.lane)<.20;
const stepToward=(a,b,n)=>a+Math.sign(b-a)*Math.min(n,Math.abs(b-a));
function rng(seed){let n=seed>>>0;return {next(){n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296},get state(){return n}};}
export function createLegendaryFrontierGame({canvas=null,seed=4321,highScore=0,onStateChange,onHighScore,onSound,assets}={}){
 let ctx=canvas?.getContext?.('2d')||null,atlas=assets?.atlas||assets?.sprites||null;
 if(canvas){canvas.width=FRONTIER_WIDTH;canvas.height=FRONTIER_HEIGHT;if(ctx)ctx.imageSmoothingEnabled=false;}
 let disposed=false;const assetsReady=atlas||!canvas?Promise.resolve():atlasArt.loadArcadeSpriteAtlas().then(a=>{if(!disposed)atlas=a}).catch(()=>{});
 let goal='defense',legacyEconomy=false,selectedId=null,scope='one',selectedType=null,tactical=false,cursorX=115,cursorY=109;
 let mode='title',phase='fight',stage=0,runSeed=Number(seed)>>>0||4321,random=rng(runSeed),elapsed=0,score=0,best=Math.max(0,Math.floor(highScore||0)),uid=1,ore=120,home=360,homeMax=360,keep=265,keepMax=265,units=[],shots=[],effects=[],lane=1,card=0,deployCd=0,gatherCd=[0,0,0],mineStock=[12,12,12],spawnClock=4,bossSpawned=false,bossDefeated=false,bossLane=1,notice='',noticeTime=0,attract=0,selectX=0,selectY=0,selectClock=0,lastAction=false,lastSecondary=false,lastNotify='';
 const sound=id=>{try{onSound?.(id)}catch{}};
 const setNotice=(text,t=1.5)=>{notice=text;noticeTime=t};
 function getState(){return {title:'LEGENDARY FRONTIER',mode,phase,stage:stage+1,level:stage+1,score,highScore:best,time:elapsed,resource:Math.floor(ore),goal,holdTime:goal==='defense'?Math.max(0,defenseDuration(stage)-elapsed):null,tactical,selectedId,scope,selectedType,selectedCount:chosen().length,hp:Math.ceil(home),maxHp:homeMax,enemyHP:Math.ceil(keep),enemyMaxHP:keepMax,selection:card,lane,boss:STAGES[stage].boss?U[STAGES[stage].boss].name:null,choices:[],resultTitle:mode==='won'?'THE FRONTIER IS YOURS':mode==='lost'?'THE KEEP HAS FALLEN':undefined,resultAction:'NEW CAMPAIGN'};}
 function notify(force=false){const m=getState(),sig=JSON.stringify([m.mode,m.phase,m.stage,m.score,m.resource,m.hp,m.enemyHP,m.selection,m.lane,m.goal,m.selectedId,m.scope,m.selectedCount,m.tactical,Math.ceil(m.holdTime??0)]);if(force||sig!==lastNotify){lastNotify=sig;onStateChange?.(m)}}
 function stageStart(i){
  stage=i;phase='fight';goal=battleGoal(i);legacyEconomy=false;selectedId=selectedType=null;scope='one';tactical=false;cursorX=115;cursorY=109;elapsed=0;homeMax=360+stage*18;home=homeMax;keepMax=STAGES[stage].keep;keep=keepMax;
  ore=120+stage*8;units=[];shots=[];effects=[];lane=1;card=0;deployCd=0;gatherCd=[0,0,0];mineStock=[12,12,12];
  spawnClock=4.0;bossSpawned=false;bossDefeated=false;bossLane=1;selectX=selectY=selectClock=0;notice=i===0?'TAP HERO THEN DESTINATION':STAGES[stage].name;noticeTime=i===0?3.2:2.2;lastAction=lastSecondary=false;spawn('miner',1,1);sound('entry');notify(true);
 }
 function start(newSeed=runSeed){if(disposed)return false;runSeed=Number(newSeed)>>>0||4321;random=rng(runSeed);mode='playing';score=0;uid=1;stageStart(0);return true;}
 function restart(){return start(runSeed)}
 function returnToTitle(){if(disposed)return false;mode='title';units=[];shots=[];effects=[];attract=0;notify(true);return true;}
 function setPaused(v=true){if(disposed)return false;if(v&&mode==='playing')mode='paused';else if(!v&&mode==='paused')mode='playing';else return false;lastAction=lastSecondary=false;notify(true);return true}
 function spawn(type,side,l,boss=false){
  if(units.length>=MAX_UNIT||!U[type])return null;const d=U[type],scale=side>0?1+stage*.045:!boss?STAGES[stage].scale:1;
  const q={id:uid++,type,side,lane:l,lanePos:l,targetLane:l,order:'advance',orderX:null,targetId:null,energy:0,ward:0,facing:side,x:side>0?LEFT:RIGHT,hp:Math.round(d.hp*scale),maxHp:Math.round(d.hp*scale),cd:0,age:0,hit:0,attack:0,moving:false,workerState:type==='miner'?'out':null,workerClock:0,workerCargo:0,boss:!!boss};
  units.push(q);return q;
 }
 // Selection is independent of recruitment card and spawn lane. Miners
 // have their own work loop; all/type commands include combat heroes only.
 function chosen(){const alive=units.filter(q=>q.side>0&&q.hp>0&&q.type!=='miner');return scope==='all'?alive:scope==='type'?alive.filter(q=>q.type===selectedType):alive.filter(q=>q.id===selectedId);}
 function select(q){if(q.type==='miner')return harvest(q);selectedId=q.id;selectedType=q.type;scope='one';lane=q.targetLane??q.lane;setNotice(U[q.type].name.toUpperCase()+' SELECTED',.8);return true;}
 function selectAt(x,y){let nearest=null,best=Infinity;for(const q of units){if(q.hp<=0)continue;const feet=LANES[0]+42*(q.lanePos??q.lane)+2,scale=q.boss?1.42:q.type==='guard'||q.type==='golem'?1.05:.83,dx=(q.x-x)/12,dy=(feet-11*scale-y)/(15*scale),metric=dx*dx+dy*dy;if(metric<=1&&metric<best){nearest=q;best=metric;}}return nearest;}
 function harvest(q){if(q?.type==='miner'&&q.side>0&&q.workerCargo>0){const n=q.workerCargo;q.workerCargo=0;ore=cap(ore+n,0,450);score+=n;setNotice('+'+n+' GEMS',.8);sound('gather');return true;}setNotice('MINER WORKING',.7);return false;}
 function command(name,x=null,l=null,target=null){const actors=chosen();if(!actors.length){setNotice('SELECT A HERO / ALL',.8);return false;}
  if(name==='POWER'){let fired=0;for(const q of actors)if(q.energy>=99&&stable(q)){const d=U[q.type];if(q.type==='guard'){q.ward=3.5;fired++;}else{const enemies=units.filter(v=>v.side<0&&v.hp>0&&v.lane===q.lane&&stable(v)&&Math.abs(v.x-q.x)<(q.type==='scout'?44:90)).sort((a,b)=>Math.abs(a.x-q.x)-Math.abs(b.x-q.x));if(!enemies.length)continue;for(const v of enemies.slice(0,q.type==='mage'?4:q.type==='archer'?3:1))harm(v,Math.round(d.damage*(q.type==='scout'?2.7:1.3)));fired++;}q.energy=0;q.attack=.38;if(effects.length<MAX_EFFECT)effects.push({x:q.x,lane:q.lane,t:.35,color:d.color,kind:'impact'});}setNotice(fired?'HERO POWER!':'POWER NOT READY',.9);if(fired)sound('magic');return !!fired;}
  const group=actors.slice().sort((a,b)=>b.x-a.x||a.id-b.id);for(let i=0;i<group.length;i++){const q=group[i];q.targetId=null;q.orderX=null;
   if(name==='ADV'){q.order='advance';}
   else if(name==='HOLD'){q.order='hold';}
   else if(name==='BACK'){q.order='retreat';q.targetLane=q.lane;}
   else if(name==='FORM'){q.targetLane=i%3;q.order='hold';}
   else if(name==='MOVE'){q.targetLane=l;q.order='move';q.orderX=cap(x-i*13,LEFT+8,RIGHT-10);}
   else if(name==='ATTACK'){q.targetLane=target.lane;q.targetId=target.id;q.order='attack';}
  }
  setNotice(name==='MOVE'?'MOVE TO LANE '+(l+1):name==='ATTACK'?'FOCUS ATTACK':name==='FORM'?'FORM THREE LANES':name==='BACK'?'FALL BACK':name==='ADV'?'ADVANCE':name==='HOLD'?'HOLD POSITION':name,.85);return true;
 }
 function commandButton(i){const n=COMMANDS[i];if(n==='ONE'){scope='one';return true;}if(n==='TYPE'){if(!selectedType){setNotice('SELECT A HERO FIRST',.8);return false;}scope='type';return true;}if(n==='ALL'){scope='all';return true;}return command(n);}
 function tap(x,y){if(y>=185){card=cap(Math.floor((x-3)/76),0,CARDS.length-1);return deploy();}if(y>=168){return commandButton(cap(Math.floor(x/48),0,7));}if(y<=32)return false;
  const l=cap(Math.round((y-LANES[0])/42),0,2);if(x>=40&&x<=53){lane=l;return true;}const gem=units.find(q=>q.type==='miner'&&q.side>0&&q.workerCargo>0&&Math.abs(q.x-x)<=10&&Math.abs(LANES[q.lane]-23-y)<=9);if(gem)return harvest(gem);const hit=selectAt(x,y);if(hit?.side>0)return select(hit);if(hit?.side<0&&chosen().length)return command('ATTACK',null,null,hit);
  if(x>60&&x<107){const miner=units.find(q=>q.type==='miner'&&q.side>0&&q.lane===l&&q.workerCargo>0);if(miner)return harvest(miner);if(legacyEconomy&&Math.abs(y-LANES[l])<12)return gather(l);}
  if(chosen().length)return command('MOVE',x,l);lane=l;return true;
 }
 function deploy(){const type=CARDS[card],d=U[type];if(deployCd>0||phase!=='fight')return false;
  if(ore<d.cost){setNotice('NEED '+d.cost+' ORE',.75);sound('deny');deployCd=.26;return false;}
  if(units.filter(u=>u.side>0).length>=35||units.some(u=>u.side===1&&u.type!=='miner'&&u.lane===lane&&u.x<LEFT+10)||type==='miner'&&units.some(u=>u.side===1&&u.lane===lane&&u.type==='miner')){setNotice(type==='miner'?'ONE MINER PER LANE':'WAIT FOR CLEAR PATH',.8);deployCd=.24;return false;}
  if(!spawn(type,1,lane))return false;ore-=d.cost;deployCd=.40;sound('deploy');return true;
 }
 function gather(l=lane){const m=units.find(q=>q.type==='miner'&&q.side>0&&q.lane===l&&q.workerCargo>0);if(m)return harvest(m);if(legacyEconomy&&gatherCd[l]<=0&&mineStock[l]>=2){const n=Math.min(12,Math.floor(mineStock[l]));mineStock[l]-=n;gatherCd[l]=2.8;ore=cap(ore+n,0,450);score+=n;setNotice('+'+n+' GEMS',.7);sound('gather');return true;}setNotice('MINER WORKING',.7);return false;}
 function kill(q){if(q.hp>0)return;const d=U[q.type];if(q.side<0){score+=q.boss?600:Math.round(d.hp*.7);ore=cap(ore+(q.boss?30:5),0,450);if(q.boss){bossDefeated=true;setNotice(d.name.toUpperCase()+' FALLS',2);sound('bossDown');}else sound('enemyDown');}
  if(effects.length<MAX_EFFECT)effects.push({x:q.x,lane:q.lane,t:.35,color:q.side>0?'#92d09b':'#d79878',kind:'vanish'});
 }
 function harm(q,amount){if(!q||q.hp<=0)return false;q.hp=Math.max(0,q.hp-Math.max(1,Math.round(amount*(q.ward>0?.55:1))));q.hit=.17;if(q.hp<=0)kill(q);return true;}
 function hitKeep(side,damage){if(side>0){keep=Math.max(STAGES[stage].boss&&!bossDefeated?1:0,keep-damage);}else home=Math.max(0,home-damage);sound('keep');}
 function attack(q,target){
  const d=U[q.type],weight=q.side>0?1+stage*.055:!q.boss?STAGES[stage].scale:1,damage=Math.round(d.damage*weight);
  q.cd=d.cd;q.attack=.23;q.energy=cap((q.energy||0)+12,0,100);q.facing=target?Math.sign(target.x-q.x)||q.side:q.side;
  if(d.reach>30){if(shots.length<MAX_SHOT)shots.push({id:uid++,side:q.side,dir:q.facing,lane:q.lane,x:q.x+q.facing*6,to:target?.id||null,damage,splash:q.type==='mage',color:d.color,speed:q.type==='mage'||q.type==='mageEnemy'||q.boss?105:148,ttl:2.8});sound(q.type==='mage'||q.type==='mageEnemy'||q.boss?'magic':'arrow');}
  else{if(target)harm(target,damage);else hitKeep(q.side,damage);sound('clash');}
 }
 function movement(q,dt,nearby){
  if(q.hp<=0)return;const startX=q.x;q.moving=false;q.age+=dt;q.cd=Math.max(0,q.cd-dt);q.attack=Math.max(0,q.attack-dt);q.hit=Math.max(0,q.hit-dt);
  const d=U[q.type];q.energy=cap((q.energy||0)+dt*4.5,0,100);q.ward=Math.max(0,(q.ward||0)-dt);
  if(q.type!=='miner'&&q.side>0&&Math.abs(q.lanePos-q.targetLane)>1e-4){q.lanePos=stepToward(q.lanePos,q.targetLane,dt*1.60);q.moving=true;if(Math.abs(q.lanePos-q.targetLane)<1e-4){q.lanePos=q.targetLane;q.lane=q.targetLane;}return;}
  let e=null,nearest=Infinity;for(const v of nearby)if(v.hp>0&&v.side!==q.side&&stable(v)){const gap=Math.abs(v.x-q.x);if(gap<nearest){nearest=gap;e=v;}}
  if(q.type==='miner'){
   const threatened=e&&Math.abs(e.x-q.x)<17;
   if(threatened)q.workerState='return';
   if(q.workerState==='out'){q.x=Math.min(MINE,q.x+d.speed*dt);if(q.x>=MINE){q.workerState='mine';q.workerClock=1.1;}}
   else if(q.workerState==='mine'){q.workerClock-=dt;if(q.workerClock<=0){q.workerCargo=18;q.workerState='return';}}
   else{q.x=Math.max(LEFT,q.x-d.speed*dt);if(q.x<=LEFT){if(q.workerCargo){ore=cap(ore+q.workerCargo,0,450);score+=q.workerCargo;sound('gather');q.workerCargo=0;}q.workerState='out';}}
   q.facing=q.workerState==='return'?-1:1;q.moving=Math.abs(q.x-startX)>.001;return;
  }
  const castle=q.side>0?RIGHT:LEFT,order=q.side>0?q.order:'advance';
  if(order==='attack'){const focus=nearby.find(v=>v.id===q.targetId&&v.hp>0&&v.side!==q.side&&stable(v));if(focus)e=focus;else{q.order='advance';q.targetId=null;}}
  if(order==='advance'&&e&&((e.x-q.x)*q.side<0)&&nearest>d.reach)e=null;
  const dist=e?Math.abs(e.x-q.x):Math.abs(castle-q.x),reach=d.reach+(q.boss?5:0);
  // Retreat ignores combat until reaching the keep. Move orders advance
  // to their actual destination, stopping to fight a same-lane foe.
  if(order!=='retreat'&&dist<=reach&&(e||order==='advance'||order==='attack')){if(q.cd<=0)attack(q,e);return;}
  if(order==='hold')return;
  let dest=order==='retreat'?LEFT+10:order==='move'?q.orderX:e?e.x-(Math.sign(e.x-q.x)||q.side)*(reach-1):castle-q.side*(reach-1);
  if(order==='move'&&e&&Math.abs(e.x-q.x)<Math.abs(dest-q.x)&&(e.x-q.x)*(dest-q.x)>0)dest=e.x-Math.sign(e.x-q.x)*(reach-1);
  const direction=Math.sign(dest-q.x);if(!direction){if(order==='move'||order==='retreat'){q.order='hold';q.orderX=null;}return;}
  let next=stepToward(q.x,dest,d.speed*dt*(order==='retreat'?1.10:1));let ahead=null,aheadGap=Infinity;
  for(const v of nearby)if(v!==q&&v.hp>0&&v.type!=='miner'&&v.side===q.side&&stable(v)){const gap=(v.x-q.x)*direction;if(gap>0&&gap<aheadGap){aheadGap=gap;ahead=v;}}
  if(ahead){const bound=ahead.x-direction*(ahead.boss?22:13);next=direction>0?Math.min(next,Math.max(q.x,bound)):Math.max(next,Math.min(q.x,bound));}
  q.x=cap(next,LEFT,RIGHT);q.moving=Math.abs(q.x-startX)>.001;if(q.moving)q.facing=direction;
  if((order==='move'||order==='retreat')&&Math.abs(q.x-dest)<.08){q.order='hold';q.orderX=null;}

 }
 function projectiles(dt){
  for(const s of shots){s.ttl-=dt;if(s.ttl<=0)continue;
   const target=units.find(q=>q.id===s.to&&q.hp>0&&q.lane===s.lane&&stable(q)),x=target?.x??(s.side>0?RIGHT:LEFT);
   const dir=s.dir??s.side,next=s.x+dir*s.speed*dt,hit=(x-s.x)*dir<=Math.abs(next-s.x)+2;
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
  if(phase==='between'){if((v.action||v.fire||v.pointerTap)&&!lastAction)stageStart(stage+1);lastAction=!!(v.action||v.fire||v.pointerTap);return;}
  elapsed+=dt;deployCd=Math.max(0,deployCd-dt);noticeTime=Math.max(0,noticeTime-dt);
  ore=cap(ore+dt*(legacyEconomy?2.8+stage*.15:1.6+stage*.12),0,450);
  for(let i=0;i<3;i++){gatherCd[i]=Math.max(0,gatherCd[i]-dt);mineStock[i]=Math.min(12,mineStock[i]+dt*3.0);}
  const sx=Math.abs(v.x||0)>.42?Math.sign(v.x):0,sy=Math.abs(v.y||0)>.42?Math.sign(v.y):0;selectClock-=dt;
  const a=!!(v.action||v.fire),b=!!v.secondary;
  if(b&&!lastSecondary){tactical=!tactical;setNotice(tactical?'TACTICS: A SELECT / ORDER':'RECRUIT: A BUILD',1.1);}
  if(tactical){cursorX=cap(cursorX+(v.x||0)*dt*165,4,380);cursorY=cap(cursorY+(v.y||0)*dt*132,35,211);if(a&&!lastAction)tap(cursorX,cursorY);}
  else{if((sx!==selectX||sy!==selectY||selectClock<=0)&&(sx||sy)){if(sx)card=(card+sx+CARDS.length)%CARDS.length;if(sy)lane=(lane+sy+3)%3;selectClock=.26;}if(a&&!lastAction)deploy();}
  if(v.pointerTap&&Number.isFinite(v.pointerX+v.pointerY))tap(v.pointerX,v.pointerY);
  selectX=sx;selectY=sy;lastAction=a;lastSecondary=b;
  spawnClock=Math.max(0,spawnClock-dt);if(spawnClock<=0&&(goal==='siege'||elapsed<defenseDuration(stage)))wave();
  if(STAGES[stage].boss&&!bossSpawned&&(elapsed>=22+stage*1.5||keep<=keepMax*.58))beginBoss();
  // Move each team's front line first, so following troops respect spacing.
  const ordered=units.slice().sort((a,b)=>a.side===b.side?(b.x-a.x)*a.side:a.side-b.side),laneUnits=[[],[],[]];
  for(const q of units)if(stable(q))laneUnits[q.lane].push(q);
  for(const q of ordered)movement(q,dt,laneUnits[q.lane]);projectiles(dt);units=units.filter(q=>q.hp>0);
  for(const e of effects)e.t-=dt;effects=effects.filter(e=>e.t>0);
  if(home<=0){mode='lost';best=Math.max(best,score);sound('lost');onHighScore?.({score,highScore:best,won:false});notify(true);}
  else if(keep<=0||goal==='defense'&&elapsed>=defenseDuration(stage)&&!units.some(q=>q.side<0))finishLevel();
 }
 function update(dt,v={}){if(disposed)return getState();let t=cap(Number(dt)||0,0,.15);
  if(mode==='title'){attract+=t;return getState();}
  if(mode!=='playing')return getState();
  // Pointer events and button edges consume on the first substep only.
  let once=true;while(t>1e-8&&mode==='playing'){const h=Math.min(t,STEP);step(h,once?v:{...v,pointerTap:false});t-=h;once=false;}notify();return getState();}
 function draw(){if(disposed||!ctx)return false;drawFrontierFrame(ctx,{...getState(),stageIndex:stage,atlas,units,shots,effects,ore,home,keep,gatherCd,mineStock,notice:noticeTime>0?notice:'',noticeTime,bossSpawned,bossDefeated,bossLane,attract,selectedIds:chosen().map(q=>q.id),cursorX,cursorY},atlasArt.drawArcadeSprite);return true;}
 function exportSave(){if(disposed||!['playing','paused'].includes(mode))return null;return clone({version:1,goal,legacyEconomy,selectedId,selectedType,scope,tactical,cursorX,cursorY,game:'legendary-frontier',mode,phase,stage,runSeed,random:random.state,elapsed,score,best,uid,ore,home,homeMax,keep,keepMax,units,shots,effects,lane,card,deployCd,gatherCd,mineStock,spawnClock,bossSpawned,bossDefeated,bossLane,notice,noticeTime});}
 function importSave(raw,validate=false){
  if(disposed||raw?.version!==1||raw.game!=='legendary-frontier'||!['playing','paused'].includes(raw.mode)||!['fight','between'].includes(raw.phase))return false;
  let s;try{s=clone(raw)}catch{return false}
  if(!Number.isInteger(s.stage)||s.stage<0||s.stage>9||!finite(s.runSeed,0,4294967295)||!finite(s.random,0,4294967295)||!finite(s.elapsed,0,100000)||!finite(s.ore,0,450)||!finite(s.score,0,100000000)||!finite(s.best,0,100000000)||!finite(s.uid,1,100000000)||s.homeMax!==360+s.stage*18||s.keepMax!==STAGES[s.stage].keep||!finite(s.home,0,s.homeMax)||!finite(s.keep,0,s.keepMax)||!Number.isInteger(s.card)||s.card<0||s.card>=CARDS.length||!Number.isInteger(s.lane)||s.lane<0||s.lane>2||!Array.isArray(s.gatherCd)||s.gatherCd.length!==3||!s.gatherCd.every(v=>finite(v,0,3))||!Array.isArray(s.mineStock)||s.mineStock.length!==3||!s.mineStock.every(v=>finite(v,0,12))||!finite(s.spawnClock,-1,8)||!finite(s.deployCd,0,1)||!finite(s.noticeTime,0,999)||typeof s.notice!=='string'||s.notice.length>90||typeof s.bossSpawned!=='boolean'||typeof s.bossDefeated!=='boolean'||!Number.isInteger(s.bossLane)||s.bossLane<0||s.bossLane>2)return false;
  if(!Array.isArray(s.units)||s.units.length>MAX_UNIT||s.units.some(q=>!q||!Object.hasOwn(U,q.type)||![1,-1].includes(q.side)||!Number.isInteger(q.lane)||q.lane<0||q.lane>2||!finite(q.x,LEFT,RIGHT)||!finite(q.id,1,100000000)||!finite(q.maxHp,1,1200)||!finite(q.hp,1,q.maxHp)||!finite(q.cd,0,3)||!finite(q.age,0,100000)||!finite(q.hit,0,1)||!finite(q.attack,0,1)||typeof q.moving!=='boolean'||!finite(q.workerClock,-1,2)||!finite(q.workerCargo,0,18)||![null,'mine','out','return'].includes(q.workerState)||typeof q.boss!=='boolean'||q.boss!==!!U[q.type].boss||(q.side>0)!==CARDS.includes(q.type))||new Set(s.units.map(q=>q.id)).size!==s.units.length)return false;
  if(!Array.isArray(s.shots)||s.shots.length>MAX_SHOT||s.shots.some(q=>!q||!finite(q.id,1,100000000)||![1,-1].includes(q.side)||!Number.isInteger(q.lane)||q.lane<0||q.lane>2||!finite(q.x,LEFT-8,RIGHT+8)||!finite(q.damage,1,100)||!finite(q.speed,50,200)||!finite(q.ttl,0,3)||!(q.to==null||finite(q.to,1,100000000))||typeof q.color!=='string'||typeof q.splash!=='boolean')||!Array.isArray(s.effects)||s.effects.length>MAX_EFFECT||s.effects.some(q=>!q||!finite(q.x,LEFT-8,RIGHT+8)||!Number.isInteger(q.lane)||q.lane<0||q.lane>2||!finite(q.t,0,.4)||typeof q.color!=='string'||!['impact','vanish'].includes(q.kind)))return false;
  if(s.goal!==undefined&&!['defense','siege'].includes(s.goal))return false;
  if(s.units.some(q=>q.lanePos!==undefined&&(!finite(q.lanePos,0,2)||!Number.isInteger(q.targetLane)||q.targetLane<0||q.targetLane>2||!['advance','hold','retreat','move','attack'].includes(q.order)||!(q.orderX==null||finite(q.orderX,LEFT,RIGHT))||!(q.targetId==null||finite(q.targetId,1,100000000))||!finite(q.energy,0,100)||!finite(q.ward,0,4)||![1,-1].includes(q.facing))))return false;
  if(s.shots.some(q=>q.dir!==undefined&&![1,-1].includes(q.dir)))return false;
  if(validate)return true;const previousBest=best;
  ({mode,phase,stage,runSeed,elapsed,score,best,uid,ore,home,homeMax,keep,keepMax,units,shots,effects,lane,card,deployCd,gatherCd,mineStock,spawnClock,bossSpawned,bossDefeated,bossLane,notice,noticeTime}=s);best=Math.max(previousBest,best);random=rng(s.random);goal=s.goal??'siege';legacyEconomy=s.goal===undefined||s.legacyEconomy===true;for(const q of units){if(q.lanePos===undefined){q.lanePos=q.targetLane=q.lane;q.order='advance';q.orderX=q.targetId=null;q.energy=q.ward=0;q.facing=q.side;}}selectedId=units.some(q=>q.id===s.selectedId&&q.side>0)?s.selectedId:null;selectedType=CARDS.includes(s.selectedType)?s.selectedType:null;scope=['one','type','all'].includes(s.scope)?s.scope:'one';tactical=!!s.tactical;cursorX=finite(s.cursorX,4,380)?s.cursorX:115;cursorY=finite(s.cursorY,35,211)?s.cursorY:109;lastAction=lastSecondary=false;selectX=selectY=selectClock=0;notify(true);return true;
 }
 function inspect(){return clone({state:getState(),units,shots,ore,home,keep,elapsed,mineStock,gatherCd,bossSpawned,bossDefeated,bossLane,notice,runSeed,uid})}
 function dispose(){if(disposed)return false;disposed=true;mode='title';ctx=null;atlas=null;units=[];shots=[];effects=[];sound('stop');return true;}
 return Object.freeze({getState,start,restart,returnToTitle,setPaused,update,draw,exportSave,importSave,validateSave:s=>importSave(s,true),inspect,dispose,assetsReady});
}
