// Underhold — original compact dungeon-management game for Felix's Arcade.
// Four-neighbor BFS queue, opened/parent tracking and backtrace adapted from
// qiao/PathFinding.js (MIT), revision 2904a9afba483c02b5a61eb60fefd63e9b2db78c.
// RoomIndex, per-level room capacity / output and upgrade scaling adapted from
// DungeonKeeperReborn (MIT), revision a2dc0348a133072cb708b89cb21dcc804f264504, src/core/rooms.ts.
// See docs/licenses/FELIX-ARCADE-UNDERHOLD-{PATHFINDING,REBORN}-MIT.txt.
import {loadArcadeSpriteAtlas,loadArcadeTerrainAtlas,drawArcadeSprite,drawArcadeTile} from './felix-arcade-sprite-art.mjs';

export const UNDERHOLD_WIDTH=384, UNDERHOLD_HEIGHT=216;
export const UNDERHOLD_COLS=18, UNDERHOLD_ROWS=9;
const C=UNDERHOLD_COLS,R=UNDERHOLD_ROWS,N=C*R,T=18,OX=3,OY=20;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const cell=(x,y)=>y*C+x;
const xy=i=>[i%C,Math.floor(i/C)];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const manhattan=(i,j)=>{const [x,y]=xy(i),[u,v]=xy(j);return Math.abs(x-u)+Math.abs(y-v)};
const neighbors=i=>{const [x,y]=xy(i),a=[];if(y>0)a.push(i-C);if(x<C-1)a.push(i+1);if(y<R-1)a.push(i+C);if(x>0)a.push(i-1);return a};
const CENTER=cell(4,4),ENTRY=cell(16,4);
// Adapted from DungeonKeeperReborn RoomIndex (MIT): a cached bucket per room
// type is rebuilt only on an actual map edit, not at each worker/creature query.
class RoomIndex {
 constructor(){this.mapVersion=-1;this.buckets=new Map()}
 refresh(tiles,version){if(version===this.mapVersion)return;this.mapVersion=version;this.buckets.clear();
  for(let i=0;i<tiles.length;i++){const room=tiles[i].kind;if(!['lair','food','train','gold','trap'].includes(room))continue;
   let list=this.buckets.get(room);if(!list)this.buckets.set(room,list=[]);list.push(i)}
 }
 tilesOf(tiles,version,type){this.refresh(tiles,version);return this.buckets.get(type)||[]}
 count(tiles,version,type){return this.tilesOf(tiles,version,type).length}
}
// MIT Reborn room output / upgrade cost curve. Widening is cheaper, upgrading
// provides a useful late-game option when the small cabinet map is crowded.
export function underholdRoomOutput(level){return level<=1?1:level===2?1.6:2.3}
export function underholdUpgradeCost(cost,level){return Math.round(cost*(level===1?1.4:2.2))}
const OPEN=new Set(['floor','heart','portal','lair','food','train','gold','trap']);
const pass=t=>OPEN.has(t?.kind);
const TOOL_DEFS=Object.freeze([
 {id:'dig',label:'DIG',cost:0,color:'#e7bb67',hint:'Mark earth / mine ore'},
 {id:'lair',label:'LAIR',cost:32,color:'#c68dca',hint:'2 creature beds'},
 {id:'food',label:'FOOD',cost:40,color:'#a6de78',hint:'Grow mushrooms'},
 {id:'train',label:'TRAIN',cost:46,color:'#efa26c',hint:'Improve guards'},
 {id:'gold',label:'BANK',cost:38,color:'#f2d47c',hint:'Treasury + capacity'},
 {id:'trap',label:'TRAP',cost:30,color:'#f47c71',hint:'3 spike strikes'},
 {id:'repair',label:'MEND',cost:22,color:'#d8a1e4',hint:'Heal dungeon heart'}
]);
export const UNDERHOLD_TOOLS=TOOL_DEFS;
const WAVE_TIMES=[28,59,90,121,152];
const ROSTER=[
 {id:'skeleton',name:'Bone Guard',hp:32,dmg:8,speed:2.2},
 {id:'spider',name:'Silk Guard',hp:28,dmg:7,speed:2.7},
 {id:'wolf',name:'Dire Hound',hp:35,dmg:9,speed:2.6},
 {id:'werewolf',name:'Moon Guard',hp:44,dmg:11,speed:2.2},
 {id:'ghost',name:'Wisp Guard',hp:32,dmg:10,speed:2.4},
 {id:'golem',name:'Stone Guard',hp:60,dmg:12,speed:1.5}
];
function seeded(seed){let a=(Number(seed)||0x24198b)>>>0;return ()=>{a=(a+0x6d2b79f5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
// MIT upstream BFS queue/parent/backtrace; flat local arrays replace mutating
// Grid nodes so simultaneous workers/guards can route without leaking state.
// Avoid shift() churn and permit a target set for shortest adjacent dig jobs.
export function underholdPath(tiles,start,goals){
 const target=new Set(Array.isArray(goals)?goals:[goals]);
 if(!Number.isInteger(start)||start<0||start>=N||!pass(tiles[start]))return [];
 const parents=new Int16Array(N);parents.fill(-2);
 const openList=new Int16Array(N);let head=0,tail=0;
 openList[tail++]=start;parents[start]=-1;
 while(head<tail){
  const node=openList[head++];
  if(target.has(node)){const path=[node];let p=node;while(parents[p]>=0){p=parents[p];path.push(p)}return path.reverse()}
  for(const neighbor of neighbors(node)){if(parents[neighbor]!==-2||!pass(tiles[neighbor]))continue;openList[tail++]=neighbor;parents[neighbor]=node}
 }
 return [];
}
function makeMap(random){
 const tiles=Array.from({length:N},(_,i)=>{const [x,y]=xy(i);const rim=x===0||x===C-1||y===0||y===R-1;return {kind:rim?'rock':'earth',seen:rim,mark:false,progress:0,variant:Math.floor(random()*4)}});
 const set=(x,y,kind)=>Object.assign(tiles[cell(x,y)],{kind,seen:pass({kind})||kind==='rock'});
 for(let y=2;y<=6;y++)for(let x=2;x<=6;x++)set(x,y,'floor');
 for(let x=7;x<=15;x++)set(x,4,'floor');
 set(4,4,'heart');set(16,4,'portal');
 // Mine seams are hand-authored near the starting room and passage; further
 // rich seams are revealed procedurally by excavation, not visible by default.
 for(const [x,y] of [[2,1],[3,1],[5,1],[6,1],[1,3],[1,5],[2,7],[5,7],[7,2],[8,3],[10,3],[12,5],[14,3],[15,6],[9,1],[13,7],[15,1]])set(x,y,'ore');
 for(const [x,y] of [[9,2],[12,6],[13,2],[16,6]])if(random()<.7)set(x,y,'ore');
 for(const [x,y] of [[1,1],[8,1],[11,2],[9,6],[13,1],[16,2],[15,7]])set(x,y,'rock');
 for(let i=0;i<N;i++)if(pass(tiles[i]))for(const j of neighbors(i))tiles[j].seen=true;
 return tiles;
}
const actorCell=a=>cell(clamp(Math.round(a.x),0,C-1),clamp(Math.round(a.y),0,R-1));
const actorAt=(i,fields)=>{const [x,y]=xy(i);return {x,y,dir:0,path:[],moving:false,cd:0,flash:0,...fields}};
function direction(dx,dy,old=0){return Math.hypot(dx,dy)<.01?old:((Math.round(Math.atan2(-dx,dy)/(Math.PI/4))%8)+8)%8}
function putPath(a,p){a.path=p.length>1?p.slice(1):[];return p.length>0}
function moveActor(a,dt,speed){
 let remaining=dt*speed;a.moving=false;
 while(remaining>0&&a.path.length){
  const [x,y]=xy(a.path[0]),dx=x-a.x,dy=y-a.y,d=Math.hypot(dx,dy);
  if(d<.001){a.x=x;a.y=y;a.path.shift();continue}
  const m=Math.min(remaining,d);a.x+=dx/d*m;a.y+=dy/d*m;a.dir=direction(dx,dy,a.dir);a.moving=true;remaining-=m;
  if(m>=d-.001){a.x=x;a.y=y;a.path.shift()}
 }
}
const live=a=>a.hp>0;
const fmt=v=>String(Math.max(0,Math.floor(v))).padStart(2,'0');
export function createUnderholdGame({canvas=null,seed=0x24198b,highScore=0,onStateChange=null,assets=null}={}){
 let ctx=canvas?.getContext?.('2d')||null;
 if(canvas){canvas.width=UNDERHOLD_WIDTH;canvas.height=UNDERHOLD_HEIGHT;if(ctx)ctx.imageSmoothingEnabled=false}
 let atlas=assets?.atlas||assets?.sprites||null,terrain=assets?.terrain||null,disposed=false;
 const load=[];
 if(canvas&&!atlas)load.push(loadArcadeSpriteAtlas().then(a=>{if(!disposed)atlas=a}).catch(()=>{}));
 if(canvas&&!terrain)load.push(loadArcadeTerrainAtlas().then(a=>{if(!disposed)terrain=a}).catch(()=>{}));
 const assetsReady=Promise.allSettled(load);
 let mode='title',high=Math.max(0,Math.floor(Number(highScore)||0)),random=seeded(seed),tiles=makeMap(random),workers=[],guards=[],heroes=[],sparks=[],time=0,bank=205,food=0,heart=100,score=0,kills=0,wave=0,attract=0,payClock=0,foodClock=0,routeClock=0,uid=0,selected=0,cursor=CENTER,curX=4,curY=4,cursorHold=0,lastDir='',wasAction=false,wasSecondary=false,wasTap=false,acc=0,message='BUILD LAIR + FOOD',messageTime=6,atkBanner=0,stateSig='';
 let mapVersion=0;const roomIndex=new RoomIndex();
 const roomTiles=kind=>roomIndex.tilesOf(tiles,mapVersion,kind);
 const count=kind=>roomIndex.count(tiles,mapVersion,kind);
 const roomOutput=kind=>roomTiles(kind).reduce((n,i)=>n+underholdRoomOutput(tiles[i].level||1),0);
 const capacity=()=>Math.floor(300+roomOutput('gold')*170);
 const foodCap=()=>Math.floor(6+roomOutput('food')*19);
 const rosterCap=()=>Math.min(10,Math.floor(roomOutput('lair')*2));
 const note=(text,secs=2.8)=>{message=text;messageTime=secs};
 const gain=n=>{score+=Math.max(0,Math.floor(n));if(score>high)high=score};
 function state(){return {title:'UNDERHOLD',mode,score,highScore:high,time,wave,totalWaves:WAVE_TIMES.length,nextWave:Math.max(0,(WAVE_TIMES[wave]??time)-time),gold:bank,food,heart,hp:heart,maxHp:100,kills,creatures:guards.filter(live).length,workers:workers.length,tool:TOOL_DEFS[selected].id,cursor:[...xy(cursor)],message,roster:guards.filter(live).map(g=>({id:g.id,hp:g.hp,maxHp:g.maxHp,level:g.level,hunger:g.hunger,morale:g.morale})),rooms:Object.fromEntries(['lair','food','train','gold','trap'].map(k=>[k,count(k)])),tiles:tiles.map(t=>({...t})),imps:workers.map(a=>({x:a.x,y:a.y,cargo:a.cargo,task:a.task?.type||'idle',target:a.task?.target??-1})),invaders:heroes.filter(live).map(a=>({x:a.x,y:a.y,hp:a.hp,champion:a.champion})),choices:[]}}
 function notify(force=false){if(!onStateChange||disposed)return;const sig=[mode,score,wave,Math.floor(time),Math.floor(heart),Math.floor(bank),Math.floor(food),guards.filter(live).length,selected,cursor,message].join('|');if(force||sig!==stateSig){stateSig=sig;onStateChange(state())}}
 function reset(newSeed=seed){random=seeded(newSeed);tiles=makeMap(random);mapVersion++;workers=[actorAt(cell(3,3),{id:'imp',uid:++uid,task:null,cargo:0}),actorAt(cell(5,3),{id:'imp',uid:++uid,task:null,cargo:0}),actorAt(cell(3,5),{id:'imp',uid:++uid,task:null,cargo:0})];guards=[];heroes=[];sparks=[];time=food=score=kills=wave=attract=payClock=foodClock=routeClock=atkBanner=acc=0;bank=205;heart=100;selected=0;cursor=CENTER;[curX,curY]=xy(cursor);lastDir='';cursorHold=0;wasAction=wasSecondary=wasTap=false;note('BUILD LAIR + FOOD',9);mode='playing';notify(true)}
 function start(newSeed=seed){if(disposed)return false;reset(newSeed);return true}
 function setPaused(value=true){if(disposed)return false;if(value&&mode==='playing'){mode='paused';notify(true);return true}if(!value&&mode==='paused'){mode='playing';notify(true);return true}return false}
 function finish(won){if(mode!=='playing')return;mode=won?'won':'lost';if(won)gain(600+Math.floor(heart)*4+Math.floor(bank));note(won?'THE DEEP HOLDS':'THE HEART HAS FALLEN',99);notify(true)}
 function reveal(i){tiles[i].seen=true;for(const j of neighbors(i))tiles[j].seen=true}
 function emit(i,type){if(sparks.length>54)sparks.shift();const [x,y]=xy(i);sparks.push({x,y,type,age:0})}
 function apply(i){
  if(mode!=='playing'||i<0||i>=N)return false;const t=tiles[i],tool=TOOL_DEFS[selected];
  if(tool.id==='dig'){
   if(!t.seen||!['earth','ore'].includes(t.kind)){note(t.seen?'DIG EARTH / ORE':'EXPLORE ADJACENT STONE');return false}
   t.mark=!t.mark;if(!t.mark){t.progress=0;for(const worker of workers)if(worker.task?.target===i){worker.task=null;worker.path=[]}}
   note(t.mark?(t.kind==='ore'?'ORE MARKED':'DIG MARKED'):'MARK REMOVED');return true
  }
  if(tool.id==='repair'){
   if(i!==CENTER){note('SELECT THE HEART');return false}if(heart>=100){note('HEART IS STRONG');return false}if(bank<tool.cost){note('NOT ENOUGH GOLD');return false}
   bank-=tool.cost;heart=Math.min(100,heart+26);emit(i,'heal');note('HEART RESTORED');return true
  }
  if(t.kind===tool.id){
   if(tool.id==='trap'){if(t.charges<3&&bank>=12){bank-=12;t.charges=3;note('TRAP REARMED');return true}note('TRAP CHARGES '+(t.charges||0));return false}
   const level=t.level||1;if(level>=3){note('ROOM ALREADY MAX LEVEL');return false}
   const cost=underholdUpgradeCost(tool.cost,level);if(bank<cost){note('UPGRADE COST '+cost+' GOLD');return false}
   bank-=cost;t.level=level+1;mapVersion++;gain(18);emit(i,'build');note(tool.label+' UPGRADED LV '+t.level);return true
  }
  if(t.kind!=='floor'||!underholdPath(tiles,CENTER,i).length){note('DIG / CLAIM FLOOR FIRST');return false}
  if(bank<tool.cost){note('NOT ENOUGH GOLD');return false}
  bank-=tool.cost;t.kind=tool.id;t.level=1;mapVersion++;t.charges=tool.id==='trap'?3:0;t.mark=false;gain(12);emit(i,'build');
  note({lair:'LAIR READY',food:'MUSHROOM FARM READY',train:'TRAINING READY',gold:'TREASURY READY',trap:'SPIKES ARMED'}[tool.id]);return true
 }
 function chooseJob(a){
  const at=actorCell(a);
  if(a.cargo>0){if(bank>=capacity())return;const dep=[...roomTiles('gold')];if(!dep.length)dep.push(CENTER);let p=underholdPath(tiles,at,dep);if(p.length){a.task={type:'haul',target:p.at(-1)};putPath(a,p);return}}
  const taken=new Set(workers.filter(w=>w!==a&&w.task?.type==='dig').map(w=>w.task.target));
  let best=null;for(let i=0;i<N;i++)if(tiles[i].mark&&['ore','earth'].includes(tiles[i].kind)&&!taken.has(i)){
   const p=underholdPath(tiles,at,neighbors(i).filter(j=>pass(tiles[j])));
   if(p.length&&(!best||p.length<best.path.length)){best={target:i,path:p}}
  }
  if(best){a.task={type:'dig',target:best.target};putPath(a,best.path)}
 }
 function tickWorkers(dt){
  for(const a of workers){
   if(!a.task)chooseJob(a);
   if(!a.task)continue;
   moveActor(a,dt,2.75);
   if(a.path.length)continue;
   const i=a.task.target,t=tiles[i];
   if(a.task.type==='haul'){
    if(actorCell(a)===i){const amount=Math.min(a.cargo,Math.max(0,capacity()-bank));bank+=amount;a.cargo-=amount;gain(amount);emit(i,'coin');if(a.cargo){note('TREASURY FULL - SPEND / BUILD');}}
    a.task=null;continue
   }
   if(!t.mark||!['ore','earth'].includes(t.kind)||!neighbors(i).includes(actorCell(a))){a.task=null;continue}
   t.progress+=dt*(t.kind==='ore'?.83:1.35);
   if(t.progress>=1){const ore=t.kind==='ore';t.kind='floor';mapVersion++;t.mark=false;t.progress=0;reveal(i);emit(i,ore?'coin':'dust');gain(ore?15:6);if(ore)a.cargo=42+Math.floor(random()*19);a.task=null}
  }
 }
 function attractGuard(){
  const lairs=roomTiles('lair');
  if(!lairs.length||count('food')===0||food<2||guards.filter(live).length>=rosterCap())return false;
  const type=ROSTER[Math.min(ROSTER.length-1,guards.filter(live).length%ROSTER.length)],s=lairs[Math.floor(random()*lairs.length)];
  guards.push(actorAt(s,{id:type.id,name:type.name,hp:type.hp,maxHp:type.hp,dmg:type.dmg,speed:type.speed,level:1,training:0,hunger:0,morale:100,uid:++uid}));
  food-=2;gain(20);note(type.name+' JOINS');emit(s,'heal');return true
 }
 function routeTo(a,targets){if(!targets.length)return false;return putPath(a,underholdPath(tiles,actorCell(a),targets))}
 function nearest(a,list){let best=null,b=Infinity;for(const e of list)if(live(e)){const d=dist(a,e);if(d<b){b=d;best=e}}return best}
 function routeGuards(){
  const hostile=heroes.filter(e=>live(e)&&e.delay<=0),train=roomTiles('train'),lairs=roomTiles('lair');
  for(const g of guards)if(live(g)){
   const e=nearest(g,hostile);
   if(e){if(dist(g,e)>1.05)routeTo(g,[actorCell(e)]);else g.path=[]}
   else if(g.hp<g.maxHp*.72&&lairs.length)routeTo(g,lairs);
   else if(g.level<3&&train.length)routeTo(g,train);
   else if(lairs.length&&g.path.length===0&&tiles[actorCell(g)]?.kind!=='lair')routeTo(g,lairs)
  }
 }
 function spawnWave(){
  wave++;atkBanner=3.5;note('HERO RAID '+wave,3.5);gain(30);
  for(let n=0;n<wave+1;n++){const champion=wave===5&&n===wave;
   heroes.push(actorAt(ENTRY,{id:champion?'hero':(n%3===2?'skeleton_wizard':'hero'),hp:champion?172:22+wave*8,maxHp:champion?172:22+wave*8,dmg:champion?15:4+wave*1.05,speed:champion?1.5:1.65+wave*.045,champion,delay:n*.82,uid:++uid,lastTrap:-1}))
  }
 }
 function tickCombat(dt){
  const livingHeroes=heroes.filter(e=>live(e)&&e.delay<=0);
  for(const g of guards)if(live(g)){
   g.cd=Math.max(0,g.cd-dt);g.flash=Math.max(0,g.flash-dt);
   const target=nearest(g,livingHeroes);
   if(target&&dist(g,target)<1.1){g.path=[];g.moving=false;g.dir=direction(target.x-g.x,target.y-g.y,g.dir);if(g.cd<=0){g.cd=.75;target.hp-=g.dmg*(1+(g.level-1)*.28);target.flash=.16;g.flash=.18;emit(actorCell(target),'hit');if(target.hp<=0){gain(85+wave*15);kills++;bank=Math.min(capacity(),bank+12);emit(actorCell(target),'coin')}}}
   else {moveActor(g,dt,g.speed);const tile=tiles[actorCell(g)];
    if(!target&&tile?.kind==='train'&&g.level<3){g.training+=dt*underholdRoomOutput(tile.level||1);if(g.training>=7){g.training=0;g.level++;g.maxHp+=6;g.hp=Math.min(g.maxHp,g.hp+10);gain(30);emit(actorCell(g),'heal');note(g.name+' LV '+g.level)}}
    else if(!target&&tile?.kind==='lair'&&food>0&&g.hunger<2)g.hp=Math.min(g.maxHp,g.hp+dt*2.7)
   }
  }
  for(const e of heroes.filter(live)){
   if(e.delay>0){e.delay-=dt;continue}e.cd=Math.max(0,e.cd-dt);e.flash=Math.max(0,e.flash-dt);
   const target=nearest(e,guards.filter(live));
   if(target&&dist(e,target)<1.12){
    e.path=[];e.moving=false;e.dir=direction(target.x-e.x,target.y-e.y,e.dir);
    if(e.cd<=0){e.cd=.93;target.hp-=e.dmg;target.flash=.2;e.flash=.15;emit(actorCell(target),'hit')}
   }else if(dist(e,{x:4,y:4})<1.04){
    e.path=[];e.moving=false;if(e.cd<=0){e.cd=.9;heart=Math.max(0,heart-e.dmg);e.flash=.16;emit(CENTER,'hit');if(heart<=0)finish(false)}
   }else{
    if(!e.path.length)routeTo(e,[CENTER]);moveActor(e,dt,e.speed);
    const i=actorCell(e),t=tiles[i];if(t?.kind==='trap'&&t.charges>0&&e.lastTrap!==i){t.charges--;e.lastTrap=i;e.hp-=32;e.flash=.25;emit(i,'hit');if(e.hp<=0){gain(85+wave*15);kills++;bank=Math.min(capacity(),bank+10)}}
    else if(t?.kind!=='trap')e.lastTrap=-1;
   }
  }
  guards=guards.filter(live);heroes=heroes.filter(live);
 }
 function tick(dt){
  if(mode!=='playing')return;time+=dt;messageTime=Math.max(0,messageTime-dt);atkBanner=Math.max(0,atkBanner-dt);
  sparks=sparks.filter(s=>(s.age+=dt)<.65);
  food=Math.min(foodCap(),food+roomOutput('food')*dt*1.25);
  attract+=dt;if(attract>=4.4){attract=0;attractGuard()}
  foodClock+=dt;if(foodClock>=5){foodClock-=5;for(const g of guards){
   if(food>=1){food-=1;g.hunger=Math.max(0,g.hunger-1);g.morale=Math.min(100,g.morale+3)}
   else{g.hunger++;g.hp-=2+g.hunger;g.morale-=8}
  }}
  payClock+=dt;if(payClock>=12){payClock-=12;for(const g of guards){if(bank>=3){bank-=3;g.morale=Math.min(100,g.morale+4)}else{g.morale-=24;g.hp-=3}if(g.morale<=0){g.hp=0;note(g.name+' LEFT - NO PAY')}}}
  if(wave<WAVE_TIMES.length&&time>=WAVE_TIMES[wave]&&heroes.length===0)spawnWave();
  routeClock+=dt;if(routeClock>=.32){routeClock=0;routeGuards();for(const e of heroes)if(e.delay<=0&&dist(e,{x:4,y:4})>1.02&&(!e.path.length||e.path.at(-1)!==CENTER))routeTo(e,[CENTER])}
  tickWorkers(dt);tickCombat(dt);
  if(mode==='playing'&&wave===WAVE_TIMES.length&&heroes.length===0)finish(true);
 }
 function pointer(input){const x=Number(input.pointerX),y=Number(input.pointerY);if(!Number.isFinite(x)||!Number.isFinite(y))return false;
  if(y>=185&&y<214&&x>=3&&x<381){selected=clamp(Math.floor((x-3)/54),0,TOOL_DEFS.length-1);return true}
  if(x>=OX&&x<OX+C*T&&y>=OY&&y<OY+R*T){curX=Math.floor((x-OX)/T);curY=Math.floor((y-OY)/T);cursor=cell(curX,curY);return apply(cursor)}
  return false
 }
 function update(dt,input={}){
  if(disposed||mode!=='playing')return state();
  dt=clamp(Number(dt)||0,0,.25);
  const dx=Number(input.x)||0,dy=Number(input.y)||0,dir=Math.hypot(dx,dy)>.36?(Math.abs(dx)>Math.abs(dy)?(dx>0?'E':'W'):(dy>0?'S':'N')):'';
  if(dir&&dir!==lastDir){cursorHold=.28;stepCursor(dir)}else if(dir){cursorHold-=dt;if(cursorHold<=0){cursorHold=.105;stepCursor(dir)}}else cursorHold=0;lastDir=dir;
  const secondary=!!input.secondary,action=!!(input.action||input.fire),tap=!!input.pointerTap;
  if(secondary&&!wasSecondary)selected=(selected+1)%TOOL_DEFS.length;
  if(tap&&!wasTap)pointer(input);else if(action&&!wasAction)apply(cursor);
  wasAction=action;wasSecondary=secondary;wasTap=tap;
  acc+=dt;while(acc>=1/30&&mode==='playing'){tick(1/30);acc-=1/30}
  notify();return state()
 }
 function stepCursor(dir){if(dir==='E')curX++;if(dir==='W')curX--;if(dir==='N')curY--;if(dir==='S')curY++;curX=clamp(curX,0,C-1);curY=clamp(curY,0,R-1);cursor=cell(curX,curY)}
 function render(){
  if(!ctx||disposed)return false;ctx.imageSmoothingEnabled=false;
  if(mode==='title'){drawTitle();return true}
  if(mode==='paused'||mode==='won'||mode==='lost'){drawWorld();drawOverlay();return true}
  drawWorld();return true
 }
 function fill(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
 function line(x,y,w,h,c){fill(x,y,w,h,c)}
 function text(s,x,y,color='#ead6a4',size=8,align='left',bold=true){ctx.font=(bold?'bold ':'')+size+'px monospace';ctx.textBaseline='top';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(String(s),Math.round(x),Math.round(y))}
 function frame(x,y,w,h,edge='#776045',inside='#211d26'){fill(x,y,w,h,edge);fill(x+1,y+1,w-2,h-2,inside)}
 function shaded(x,y,w,h,a,b,c){fill(x,y,w,h,a);fill(x,y,w,2,b);fill(x,y,2,h,b);fill(x,y+h-2,w,2,c);fill(x+w-2,y,2,h,c)}
 function gem(x,y,c='#ffd36b'){fill(x+2,y,6,2,c);fill(x,y+2,10,3,c);fill(x+2,y+5,6,2,'#bd803c');fill(x+3,y+1,3,2,'#fff2ac')}
 function heartIcon(x,y,w=12){const pulse=Math.floor(time*3)%2;fill(x+1,y+2,4,5,'#be456a');fill(x+7,y+2,4,5,'#be456a');fill(x,y+4,12,4,'#d35b7e');fill(x+2,y+8,8,3,'#9d395b');fill(x+4,y+11,4,2,'#7d294b');fill(x+2,y+3,2,3,pulse?'#ffd2cb':'#ffa5b5')}
 function roomIcon(kind,x,y,small=false){
  if(kind==='lair'){shaded(x+2,y+6,14,9,'#64466d','#ab7ba4','#3e3046');fill(x+3,y+7,5,5,'#dcc5b2');fill(x+9,y+8,5,6,'#876482');fill(x+3,y+13,12,2,'#2f263b')}
  else if(kind==='food'){fill(x+2,y+11,14,3,'#523a37');for(const [a,b] of [[3,5],[10,3],[8,10]]){fill(x+a+2,y+b+3,2,5,'#f1ce9e');fill(x+a,y+b+1,6,3,'#b54161');fill(x+a+2,y+b,2,1,'#ff9979')}}
  else if(kind==='train'){shaded(x+7,y+2,4,13,'#ae7652','#d5ac73','#624430');fill(x+2,y+5,14,3,'#8a5e45');fill(x+3,y+4,3,6,'#e5aa6c');fill(x+12,y+4,3,6,'#e5aa6c');fill(x+4,y+14,10,2,'#5c4740')}
  else if(kind==='gold'){shaded(x+2,y+5,14,10,'#7d5838','#bd9955','#47372d');fill(x+3,y+5,12,3,'#bc9256');fill(x+7,y+8,4,4,'#f1c961');gem(x+4,y+1)}
  else if(kind==='trap'){fill(x+2,y+3,14,12,'#4a3238');for(const a of [3,7,11]){fill(x+a,y+7,3,7,'#8d8c8e');fill(x+a+1,y+4,1,4,'#edcfc5')}}
  else if(kind==='dig'){fill(x+5,y+2,2,4,'#cfdbd2');fill(x+3,y+4,10,2,'#aabdc0');fill(x+9,y+6,2,10,'#b38559')}
  else if(kind==='repair'){heartIcon(x+3,y+2)}
 }
 function drawTile(i,t){
  const [cx,cy]=xy(i),x=OX+cx*T,y=OY+cy*T,v=t.variant;
  if(!t.seen){fill(x,y,T,T,'#11141c');fill(x+2,y+2,1,1,'#1f2430');fill(x+15,y+14,1,1,'#1b2029');return}
  if(t.kind==='rock'){shaded(x,y,T,T,'#34323f','#4b4758','#1f202b');fill(x+2,y+7,7,2,'#272631');fill(x+11,y+4,3,3,'#575060');fill(x+2+v,y+3,4,1,'#665d6c');fill(x+8,y+10+v,5,1,'#25232e');fill(x+13,y+15,2,1,'#675b69');return}
  if(t.kind==='earth'||t.kind==='ore'){
   const bg=['#6a4c3d','#745441','#644739','#715043'][v];shaded(x,y,T,T,bg,'#926d4c','#382b2e');
   fill(x+3,y+4,6,3,'#886248');fill(x+10,y+8,5,4,'#493537');fill(x+6,y+13,7,2,'#593c34');fill(x+4+v,y+8,2,2,'#aa7954');fill(x+12,y+4+v,2,1,'#4b3934');fill(x+2,y+12,3,1,'#977050');
   if(t.kind==='ore'){gem(x+1,y+2);gem(x+7,y+9);fill(x+13,y+2,2,2,'#f0ce74')}
   if(t.mark){fill(x+1,y+1,T-2,1,'#f7c56e');fill(x+1,y+T-2,T-2,1,'#f7c56e');fill(x+1,y+1,1,T-2,'#f7c56e');fill(x+T-2,y+1,1,T-2,'#f7c56e');fill(x+2,y+T-4,Math.round((T-4)*t.progress),2,'#ffe0ab')}
   return
  }
  const floor=['#474650','#44434c','#4c4951','#413f49'][v];fill(x,y,T,T,floor);
  if(terrain)drawArcadeTile(ctx,terrain,{id:v%2?'paving':'paving2',x,y,scale:T/16});
  ctx.save();ctx.globalAlpha=.63;fill(x,y,T,T,'#3e3043');ctx.restore();
  fill(x,y,T,1,'#272630');fill(x,y,1,T,'#292830');fill(x+2,y+3,3,1,'#6c5d66');fill(x+13,y+13,2,1,'#71606a');if(v===0){fill(x+5,y+8,3,1,'#655d63');fill(x+7,y+9,1,2,'#292830')}else if(v===2){fill(x+13,y+4,2,3,'#6e5c60');fill(x+3,y+14,2,1,'#777064')}
  if(t.kind==='heart'){fill(x+1,y+1,16,16,'#553444');fill(x+3,y+3,12,12,'#321f30');fill(x+2,y+2,3,1,'#b37486');fill(x+13,y+2,3,1,'#b37486');fill(x+2,y+15,3,1,'#b37486');fill(x+13,y+15,3,1,'#b37486');heartIcon(x+3,y+2)}
  else if(t.kind==='portal'){fill(x+2,y+3,14,14,'#261c30');fill(x+4,y+2,10,2,'#c29ccd');fill(x+3,y+4,2,11,'#9a68b6');fill(x+13,y+4,2,11,'#9a68b6');fill(x+6,y+6,6,9,'#643b8b');fill(x+8,y+7,2,7,'#e8b5ef')}
  else if(t.kind!=='floor'){const color=TOOL_DEFS.find(a=>a.id===t.kind)?.color||'#bbb';fill(x+1,y+1,16,16,'#392f39');fill(x+1,y+1,16,1,color);roomIcon(t.kind,x,y);if(t.level>1){for(let l=1;l<t.level;l++)fill(x+T-3-l*2,y+T-4,2,2,'#ffe2a0')}if(t.kind==='trap'&&t.charges===0){fill(x+2,y+7,14,2,'#a47062');fill(x+2,y+9,14,1,'#6d534d')}}
 }
 function drawActor(a,enemy=false,offsetX=0,offsetY=0){
  const x=OX+a.x*T+T/2+offsetX,y=OY+a.y*T+T-2+offsetY,scale=a.champion?1.02:a.id==='imp'?.64:.82;
  fill(x-5,y-2,10,3,'#252331');
  const exists=drawArcadeSprite(ctx,atlas,{id:a.id,x,y,direction:a.dir,action:a.flash>0?'attack':a.moving?'walk':'idle',frame:time*7,scale,flash:a.flash>0});
  if(!exists){fill(x-4,y-12,8,10,enemy?'#e7a176':a.id==='imp'?'#b08267':'#b7c0d1');fill(x-3,y-15,6,5,enemy?'#d7ad83':'#637c9e')}
  if(enemy){fill(x-5,y-18,10,2,'#39222b');fill(x-5,y-18,Math.max(0,Math.round(10*a.hp/a.maxHp)),2,'#f37e73')}
  else if(a.hp!=null&&a.hp<a.maxHp){fill(x-5,y-18,10,2,'#302a35');fill(x-5,y-18,Math.max(0,Math.round(10*a.hp/a.maxHp)),2,'#9be4a3')}
  if(a.cargo)gem(x-5,y-21);
  if(a.task?.type==='dig'&&!a.path.length&&Math.floor(time*7)%2===0)fill(x+4,y-10,4,2,'#e0c486');
 }
 function drawWorld(){
  fill(0,0,384,216,'#15121c');
  // Gold/ruby frame and concise readable status at native 384x216.
  fill(0,0,384,18,'#25202d');fill(0,17,384,1,'#8e6d53');
  text('UNDERHOLD',4,4,'#edd6a4',10);gem(83,4);text(fmt(bank),96,5,'#ffe18b',9);text('FOOD '+fmt(food),139,5,'#b0d99b',9);heartIcon(211,2);fill(226,6,53,6,'#482d42');fill(226,6,Math.round(53*heart/100),6,'#de7393');text(Math.floor(heart),281,4,'#f8c4d4',9);text('W'+wave+'/5',378,5,'#dcb68e',9,'right');
  frame(OX-1,OY-1,C*T+2,R*T+2,'#806647','#17151f');for(let i=0;i<N;i++)drawTile(i,tiles[i]);
  const list=[...workers,...guards.filter(live),...heroes.filter(a=>live(a)&&a.delay<=0)].sort((a,b)=>a.y-b.y);
  const groups=new Map();for(const a of list){const i=actorCell(a);if(!groups.has(i))groups.set(i,[]);groups.get(i).push(a)}
  for(const group of groups.values())for(let j=0;j<group.length;j++){const offset=group.length>1?Math.min(5,8/(group.length-1)):0;drawActor(group[j],heroes.includes(group[j]),(j-(group.length-1)/2)*offset,j%2?-2:0)}
  for(const s of sparks){const x=OX+s.x*T+9,y=OY+s.y*T+9,r=Math.floor(s.age*14),c=s.type==='coin'?'#ffdf74':s.type==='heal'?'#8ae3a6':s.type==='hit'?'#ffa49a':'#cbb6a0';for(const [dx,dy]of [[r,-r],[-r,-r],[r,r],[-r,r]])fill(x+dx,y+dy,2,2,c)}
  const [cx,cy]=xy(cursor),x=OX+cx*T,y=OY+cy*T;
  const cur=TOOL_DEFS[selected].color;for(const [dx,dy] of [[0,0],[T-5,0],[0,T-2],[T-5,T-2]])fill(x+dx,y+dy,5,2,'#fff1b3');for(const [dx,dy]of [[0,0],[T-2,0],[0,T-5],[T-2,T-5]])fill(x+dx,y+dy,2,5,cur);
  frame(329,20,52,162,'#6b5447','#27212d');text('RAID',355,24,'#e7c995',8,'center');text(wave<5?fmt(Math.ceil(Math.max(0,WAVE_TIMES[wave]-time)))+'s':'FINAL',355,35,'#f2c27d',11,'center');
  fill(335,49,40,1,'#6e5450');text('IMPS',355,53,'#c6ad9b',8,'center');text(workers.length,355,63,'#e6d2b2',11,'center');
  text('GUARDS',355,78,'#c6ad9b',8,'center');text(guards.length+'/'+rosterCap(),355,88,'#cce4b4',10,'center');
  const shown=guards.slice(0,6);shown.forEach((g,j)=>{const xx=340+(j%3)*13,yy=116+Math.floor(j/3)*16;drawArcadeSprite(ctx,atlas,{id:g.id,x:xx,y:yy,scale:.42,direction:0,frame:time*4});fill(xx-4,yy+2,8,1,'#463b49');fill(xx-4,yy+2,Math.round(8*g.hp/g.maxHp),1,'#8fbc88')});
  fill(335,140,40,1,'#6e5450');text('SCORE',355,145,'#c3a992',8,'center');text(score,355,155,'#ffd79a',9,'center');text('BEST',355,166,'#b6a5a3',7,'center');text(high,355,174,'#c8b5b5',7,'center');
  if(messageTime>0||atkBanner>0){const msg=messageTime>0?message:'HERO RAID '+wave;const wide=Math.min(318,Math.max(80,msg.length*6+12));const mx=OX+(C*T-wide)/2;fill(mx,OY+3,wide,13,'#181522');fill(mx,OY+3,wide,1,atkBanner>0?'#dc8273':'#a77b55');text(msg,OX+C*T/2,OY+5,atkBanner>0?'#ffaea2':'#f8dfaa',8,'center')}
  fill(0,184,384,32,'#211d2a');fill(0,184,384,1,'#98764f');
  for(let i=0;i<TOOL_DEFS.length;i++){const t=TOOL_DEFS[i],xx=3+i*54,on=i===selected;frame(xx,187,51,26,on?t.color:'#544653',on?'#4a3c42':'#2b2631');roomIcon(t.id,xx+1,191);text(t.label,xx+20,190,on?'#fff2cf':'#d7c6b1',8);const focus=tiles[cursor],same=focus.kind===t.id,level=focus.level||1,up=same&&['lair','food','train','gold'].includes(t.id),cost=up&&level<3?underholdUpgradeCost(t.cost,level):same&&t.id==='trap'?12:t.cost;const label=up&&level>=3?'MAX':cost===0?'FREE':cost+'g';text(label,xx+20,202,bank>=cost?t.color:'#ed8f82',8);if(on)fill(xx+2,211,47,1,'#e9c38d')}
 }
 function drawTitle(){
  fill(0,0,384,216,'#17121f');
  for(let y=8;y<206;y+=18)for(let x=4;x<384;x+=18){shaded(x,y,17,17,(x+y)%3===0?'#3a3542':'#2a2835','#514453','#1d1927');if((x*7+y*3)%59<5)gem(x+3,y+3,'#8f6a52')}
  fill(12,14,360,188,'#201a29');frame(16,18,352,180,'#88694c','#211b2c');fill(21,23,342,170,'#2a2432');
  text('FELIX’S ARCADE',192,31,'#d6b789',10,'center');
  heartIcon(185,44);text('UNDERHOLD',192,65,'#ffe1a0',28,'center');
  text('BUILD A LAIR. MINE THE DEEP.',192,103,'#f2d7af',10,'center');text('FEED + TRAIN GUARDS. HOLD FIVE RAIDS.',192,119,'#b8d8b7',9,'center');
  for(let i=0;i<7;i++)roomIcon(TOOL_DEFS[i].id,105+i*25,137);
  text('STICK CURSOR  •  A PLACE  •  X TOOL',192,163,'#dbbda4',9,'center');text('TOUCH TILES / RESELECT ROOM TO UPGRADE',192,177,'#ddbc9f',9,'center');
 }
 function drawOverlay(){
  ctx.save();ctx.globalAlpha=.82;fill(0,0,384,216,'#17121d');ctx.restore();frame(46,55,292,108,'#ac8458','#292232');
  text(mode==='paused'?'PAUSED':mode==='won'?'UNDERHOLD SAVED':'HEART SHATTERED',192,66,mode==='lost'?'#f3a4a4':'#f5d9a5',18,'center');
  text('RAIDS '+wave+'/5  •  SCORE '+score,192,99,'#f5d6a4',10,'center');text('BEST '+high,192,115,'#cabdc0',10,'center');
  text(mode==='paused'?'RESUME OR EXIT':'PRESS START TO REBUILD',192,138,'#bde1bd',10,'center')
 }
 function dispose(){disposed=true;workers=[];guards=[];heroes=[];sparks=[];ctx=null}
 return {start,restart:start,setPaused,dispose,draw:render,update,getState:state,assetsReady};
}
