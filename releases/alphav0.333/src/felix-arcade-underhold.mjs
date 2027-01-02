import {drawArcadeTitleArt} from './felix-arcade-title-art.mjs';
import {underholdCampaignMapState,underholdCampaignMapInput,underholdCampaignMapAt,drawUnderholdCampaignMap} from './felix-arcade-underhold-map.mjs';
import {drawUnderholdGeology,drawUnderholdFloor,drawUnderholdSconce,chooseUnderholdDigJob,underholdObjective} from './felix-arcade-underhold-polish.mjs';
import {drawUnderholdRoomCell,underholdRoomTopology,drawUnderholdHeartBase,drawUnderholdHeartCrystal,drawUnderholdSelection} from './felix-arcade-underhold-room-art.mjs';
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
const LEGACY_TOOL_IDS=['dig','lair','food','train','gold','trap','repair','interact'];
const TOOL_DEFS=Object.freeze([
 {id:'interact',label:'USE',cost:0,color:'#ffe3a0',hint:'FREE - Pick up, drop or order friendly units; inspect rooms'},
 {id:'dig',label:'DIG',cost:0,color:'#e7bb67',hint:'FREE - Mark seen earth or ore; tap again to unmark'},
 {id:'lair',label:'LAIR',cost:32,color:'#c68dca',hint:'32G - Beds attract 2 guards; build on claimed floor'},
 {id:'food',label:'FOOD',cost:40,color:'#a6de78',hint:'40G - Grow mushrooms to feed and recruit guards'},
 {id:'train',label:'TRAIN',cost:46,color:'#efa26c',hint:'46G - Train guards; select again to open academy'},
 {id:'gold',label:'BANK',cost:38,color:'#f2d47c',hint:'38G - Build treasury to store more mined gold'},
 {id:'trap',label:'TRAP',cost:30,color:'#f47c71',hint:'30G - Three spike strikes; rearm for 12G'},
 {id:'repair',label:'MEND',cost:22,color:'#d8a1e4',hint:'22G - Heal heart; rally guards free on claimed floor'}
]);
export const UNDERHOLD_TOOLS=TOOL_DEFS;
const DEFAULT_TOOL=TOOL_DEFS.findIndex(t=>t.id==='dig');
const LEGACY_WAVE_TIMES=[28,59,90,121,152];
// New depths have their own actual schedule; an already-active v1 save retains its five raids.
const RAID_SCHEDULE_VERSION=3;
const IMP_CAPACITY=3;
export const UNDERHOLD_RAIDS=Object.freeze([
 {name:'SCOUTS',subtitle:'FAST OUTRIDERS',tone:'#6bd3bb'},
 {name:'SHIELDS',subtitle:'ARMORED VANGUARD',tone:'#e0b576'},
 {name:'HEXERS',subtitle:'RANGED CURSES',tone:'#c1a3df'},
 {name:'SIEGE',subtitle:'HEART BREAKERS',tone:'#e18b76'},
 {name:'CHAMPION',subtitle:'FINAL OATH',tone:'#ee7b78'}
]);
const DEPTHS=Object.freeze([
 {name:'GATEKEEP',room:'#29202e',bonus:0,raids:[0,4]},
 {name:'BONE WARRENS',room:'#28343a',bonus:18,raids:[0,1,4]},
 {name:'ASH VAULT',room:'#38252e',bonus:36,raids:[0,1,2,4]},
 {name:'IRON CATACOMBS',room:'#2d3538',bonus:65,cols:24,rows:13,raids:[0,1,2,3,4]},
 {name:'ABYSSAL KEEP',room:'#34233d',bonus:100,cols:30,rows:17,raids:[0,1,2,3,1,2,4]}
]);
export function underholdRaidSchedule(depth=1,version=RAID_SCHEDULE_VERSION){
 const d=clamp(Math.floor(Number(depth)||1),1,DEPTHS.length);
 const types=version===1?[0,1,2,3,4]:DEPTHS[d-1].raids;
 if(version>=3&&d===1)return [{type:0,time:60,name:'MINER',subtitle:'DIGS TOWARD HEART',tone:'#e0b576',miner:true},{type:4,time:95,...UNDERHOLD_RAIDS[4]}];
 return types.map((type,i)=>({type,time:(LEGACY_WAVE_TIMES[i]??(28+i*31))-(d-1)*(2+i*2),...UNDERHOLD_RAIDS[type]}));
}
function waveUnit(wave,n,depth=1,type=wave-1,total=5){
 const baseHP=22+wave*8+(depth-1)*5,baseDmg=4+wave*1.05+(depth-1)*.5,baseSpeed=1.65+wave*.045;
 if(type===4&&n===wave)return {role:'champion',id:'hero',hp:172+(depth-1)*32-Math.max(0,5-total)*20,dmg:15+(depth-1)*2-Math.max(0,5-total)*1.5,speed:1.5,champion:true,reach:1.12};
 if(type===0)return {role:'scout',id:'hero',hp:baseHP-3,dmg:baseDmg,speed:baseSpeed+.4,reach:1.12};
 if(type===1&&n===0)return {role:'shield',id:'hero',hp:baseHP+10,dmg:baseDmg-1,speed:baseSpeed-.27,reach:1.12};
 if((type===2||type===4)&&n%3===2)return {role:'hexer',id:'skeleton_wizard',hp:baseHP-10,dmg:baseDmg-2,speed:baseSpeed-.12,reach:1.8};
 if(type===3&&n%2===0)return {role:'siege',id:'hero',hp:baseHP+6,dmg:baseDmg,speed:baseSpeed-.24,reach:1.12};
 return {role:'soldier',id:'hero',hp:baseHP,dmg:baseDmg,speed:baseSpeed,reach:1.12};
}
const ROSTER=[
 {id:'skeleton',name:'Bone Guard',hp:32,dmg:8,speed:2.2},
 {id:'spider',name:'Silk Guard',hp:28,dmg:7,speed:2.7},
 {id:'wolf',name:'Dire Hound',hp:35,dmg:9,speed:2.6},
 {id:'werewolf',name:'Moon Guard',hp:44,dmg:11,speed:2.2},
 {id:'ghost',name:'Wisp Guard',hp:32,dmg:10,speed:2.4},
 {id:'golem',name:'Stone Guard',hp:60,dmg:12,speed:1.5}
];
function seeded(seed){let a=Number.isFinite(Number(seed))?Number(seed)>>>0:0x24198b;const next=()=>{a=(a+0x6d2b79f5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296};next.state=()=>a;return next}
// MIT upstream BFS queue/parent/backtrace; flat local arrays replace mutating
// Grid nodes so simultaneous workers/guards can route without leaking state.
// Avoid shift() churn and permit a target set for shortest adjacent dig jobs.
export function underholdPath(tiles,start,goals,allowed=()=>true){
 const C=tiles.length===24*13?24:tiles.length===30*17?30:UNDERHOLD_COLS,R=tiles.length/C,N=tiles.length;const neighbors=i=>{const x=i%C,y=Math.floor(i/C),a=[];if(y>0)a.push(i-C);if(x<C-1)a.push(i+1);if(y<R-1)a.push(i+C);if(x>0)a.push(i-1);return a};
 const target=new Set(Array.isArray(goals)?goals:[goals]);
 if(!Number.isInteger(start)||start<0||start>=N||!pass(tiles[start]))return [];
 const parents=new Int16Array(N);parents.fill(-2);
 const openList=new Int16Array(N);let head=0,tail=0;
 openList[tail++]=start;parents[start]=-1;
 while(head<tail){
  const node=openList[head++];
  if(target.has(node)){const path=[node];let p=node;while(parents[p]>=0){p=parents[p];path.push(p)}return path.reverse()}
  for(const neighbor of neighbors(node)){if(parents[neighbor]!==-2||!pass(tiles[neighbor])||!allowed(neighbor))continue;openList[tail++]=neighbor;parents[neighbor]=node}
 }
 return [];
}
function makeMap(random,depth=1,version=RAID_SCHEDULE_VERSION){
 const C=DEPTHS[depth-1].cols||UNDERHOLD_COLS,R=DEPTHS[depth-1].rows||UNDERHOLD_ROWS,N=C*R,cell=(x,y)=>y*C+x,xy=i=>[i%C,Math.floor(i/C)],neighbors=i=>{const [x,y]=xy(i),a=[];if(y>0)a.push(i-C);if(x<C-1)a.push(i+1);if(y<R-1)a.push(i+C);if(x>0)a.push(i-1);return a};
 const tiles=Array.from({length:N},(_,i)=>{const [x,y]=xy(i);const rim=x===0||x===C-1||y===0||y===R-1;return {kind:rim?'rock':'earth',seen:rim,mark:false,progress:0,variant:Math.floor(random()*4)}});
 const set=(x,y,kind)=>Object.assign(tiles[cell(x,y)],{kind,seen:pass({kind})||kind==='rock'});
 const teaching=depth===1&&version>=3;
 for(let y=teaching?3:2;y<=(teaching?5:6);y++)for(let x=teaching?3:2;x<=(teaching?5:6);x++)set(x,y,'floor');
 if(depth===1){for(let x=teaching?10:7;x<=15;x++)set(x,4,'floor');}
 else if(depth===2){
  // An S-bend with a junction and broader ore pockets. Walls create choke points.
  for(let x=7;x<=9;x++)set(x,4,'floor');
  for(let y=2;y<=4;y++)set(9,y,'floor');
  for(let x=10;x<=14;x++)set(x,2,'floor');
  for(let y=2;y<=4;y++)set(14,y,'floor');
  set(15,4,'floor');set(10,3,'floor');set(10,4,'floor');
 }else{
  // Two approach lanes; place defenses for both routes or consolidate at core.
  for(let x=7;x<=15;x++){set(x,3,'floor');set(x,5,'floor');}
  set(15,4,'floor');set(7,4,'floor');set(10,4,'floor');set(13,4,'floor');
 }
 set(4,4,'heart');if(depth<=3)set(16,4,'portal');else{
  for(let x=15;x<=C-2;x++)set(x,4,'floor');for(let y=4;y<=R-3;y++){set(15,y,'floor');set(C-2,y,'floor');}for(let x=7;x<=C-2;x++)set(x,R-3,'floor');for(let y=5;y<=R-3;y++)set(7,y,'floor');
  for(let x=9;x<=13;x++)for(let y=R-5;y<=R-3;y++)set(x,y,'floor');set(C-2,4,'portal');for(let x=17;x<C-2;x+=2)for(const y of [3,5,R-4])set(x,y,'ore');
 }
 // Mine seams are hand-authored near the starting room and passage; further
 // rich seams are revealed procedurally by excavation, not visible by default.
 for(const [x,y] of [[2,1],[3,1],[5,1],[6,1],[1,3],[1,5],[2,7],[5,7],[7,2],[8,3],[10,3],[12,5],[14,3],[15,6],[9,1],[13,7],[15,1]])if(!pass(tiles[cell(x,y)]))set(x,y,'ore');
 if(teaching)for(const [x,y] of [[4,2],[2,4],[4,6]])if(!pass(tiles[cell(x,y)]))set(x,y,'ore');
 for(const [x,y] of [[9,2],[12,6],[13,2],[16,6]])if(random()<.7&&!pass(tiles[cell(x,y)]))set(x,y,'ore');
 for(const [x,y] of [[1,1],[8,1],[11,2],[9,6],[13,1],[16,2],[15,7]])if(!pass(tiles[cell(x,y)]))set(x,y,'rock');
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
export function createUnderholdGame({canvas=null,seed=0x24198b,highScore=0,onStateChange=null,onSound=null,assets=null}={}){
 let ctx=canvas?.getContext?.('2d')||null;
 let C=UNDERHOLD_COLS,R=UNDERHOLD_ROWS,N=C*R,OY=12,viewX=0,viewY=0,viewRows=9,viewCols=18,zoomed=false,zoom=1;
 const cell=(x,y)=>y*C+x,xy=i=>[i%C,Math.floor(i/C)];let center=4*C+4,entry=4*C+16;
 const neighbors=i=>{const [x,y]=xy(i),a=[];if(y>0)a.push(i-C);if(x<C-1)a.push(i+1);if(y<R-1)a.push(i+C);if(x>0)a.push(i-1);return a};
 const actorCell=a=>cell(clamp(Math.round(a.x),0,C-1),clamp(Math.round(a.y),0,R-1)),actorAt=(i,fields)=>{const [x,y]=xy(i);return {x,y,dir:0,path:[],moving:false,cd:0,flash:0,...fields}};
 const manhattan=(i,j)=>{const [x,y]=xy(i),[u,v]=xy(j);return Math.abs(x-u)+Math.abs(y-v)};
 function moveActor(a,dt,speed){let remaining=dt*speed;a.moving=false;while(remaining>0&&a.path.length){const [x,y]=xy(a.path[0]),dx=x-a.x,dy=y-a.y,d=Math.hypot(dx,dy);if(d<.001){a.x=x;a.y=y;a.path.shift();continue}const m=Math.min(remaining,d);a.x+=dx/d*m;a.y+=dy/d*m;a.dir=direction(dx,dy,a.dir);a.moving=true;remaining-=m;if(m>=d-.001){a.x=x;a.y=y;a.path.shift()}}}
 const sound=id=>{try{onSound?.(id)}catch{}};
 function sizeFor(d){C=DEPTHS[d-1].cols||UNDERHOLD_COLS;R=DEPTHS[d-1].rows||UNDERHOLD_ROWS;N=C*R;center=cell(4,4);entry=cell(d<=3?16:C-2,4);viewRows=9;viewCols=18;zoomed=false;zoom=1;OY=12;viewX=viewY=0}
 if(canvas){canvas.width=UNDERHOLD_WIDTH;canvas.height=UNDERHOLD_HEIGHT;if(ctx)ctx.imageSmoothingEnabled=false}
 let atlas=assets?.atlas||assets?.sprites||null,terrain=assets?.terrain||null,disposed=false,hoveredTool=-1,hoveredTile=-1;
 const hoverTool=e=>{const r=canvas?.getBoundingClientRect?.();if(!r||!r.width||!r.height||e.pointerType==='touch')return;const x=(e.clientX-r.left)*384/r.width,y=(e.clientY-r.top)*216/r.height;hoveredTool=x>=3&&x<379&&y>=185&&y<205?Math.floor((x-3)/47):-1;hoveredTile=x>=OX&&x<OX+viewCols*T*zoom&&y>=OY&&y<OY+viewRows*T*zoom?cell(viewX+Math.floor((x-OX)/(T*zoom)),viewY+Math.floor((y-OY)/(T*zoom))):-1;};const clearHover=()=>{hoveredTool=-1;hoveredTile=-1};canvas?.addEventListener?.('pointermove',hoverTool);canvas?.addEventListener?.('pointerleave',clearHover);
 const load=[];
 if(canvas&&!atlas)load.push(loadArcadeSpriteAtlas().then(a=>{if(!disposed)atlas=a}).catch(()=>{}));
 if(canvas&&!terrain)load.push(loadArcadeTerrainAtlas().then(a=>{if(!disposed)terrain=a}).catch(()=>{}));
 const assetsReady=Promise.allSettled(load);
 let mode='title',high=Math.max(0,Math.floor(Number(highScore)||0)),random=seeded(seed),tiles=makeMap(random),workers=[],guards=[],heroes=[],sparks=[],time=0,bank=205,food=0,heart=100,score=0,kills=0,wave=0,attract=0,payClock=0,foodClock=0,routeClock=0,uid=0,selected=DEFAULT_TOOL,cursor=center,curX=4,curY=4,cursorHold=0,lastDir='',wasAction=false,wasSecondary=false,wasTap=false,acc=0,message='BUILD LAIR + FOOD',messageTime=6,atkBanner=0,stateSig='';
 let mapVersion=0,rally=-1,depth=1,campaignSeed=Number(seed)>>>0,recruitType='skeleton',unitMenu=null,carryId=null,scheduleVersion=RAID_SCHEDULE_VERSION,raidSchedule=underholdRaidSchedule(depth,scheduleVersion);
 let tutorialFlags={dug:false,haul:false,linked:false},lastTutorialStage='',groupVersion=-1,groupsByTile=new Map();
 let mapSelected=1,campaignComplete=false,mapResuming=false,mapLastDir='';
 const campaignMapState=()=>underholdCampaignMapState(depth,mapSelected,campaignComplete);
 const depthDef=()=>DEPTHS[depth-1];
 const academyLevel=()=>Math.max(0,...roomTiles('train').map(i=>tiles[i].level||1));
 const recruitCost=id=>({skeleton:0,spider:5,wolf:10,werewolf:18,ghost:16,golem:28})[id]??99;
 const unlockLevel=id=>({skeleton:0,spider:1,wolf:1,werewolf:2,ghost:2,golem:3})[id]??99;
 const IMP_HP=27,IMP_DMG=3.8,IMP_DELAY=.78,IMP_RECOVERY=9;
 const friendly=()=>[...workers.filter(live),...guards.filter(live)];
 function heartInfo(){return {name:'DUNGEON HEART',level:1,impCount:workers.length,impCapacity:IMP_CAPACITY,canCreateImp:workers.length<IMP_CAPACITY,selected:cursor===center||hoveredTile===center};}
 function createImp(){if(workers.length>=IMP_CAPACITY){note('HEART IMP LIMIT 3 / 3');return false;}
  const choices=[...neighbors(center),...neighbors(center).flatMap(neighbors)].filter((i,k,a)=>i!==center&&a.indexOf(i)===k&&pass(tiles[i])&&tiles[i].kind!=='portal'&&underholdPath(tiles,center,i).length);
  const at=choices.find(i=>!workers.some(a=>actorCell(a)===i)&&!guards.some(a=>live(a)&&actorCell(a)===i)&&!heroes.some(a=>live(a)&&a.delay<=0&&actorCell(a)===i));
  if(at==null){note('CLEAR SPACE BY THE HEART');return false;}
  workers.push(actorAt(at,{id:'imp',uid:++uid,task:null,cargo:0,hp:IMP_HP,maxHp:IMP_HP,downed:0}));emit(at,'heal');note('THE HEART CREATES AN IMP',2.5);return true;
 }
 function heartMenu(){const occupant=friendly().find(a=>actorCell(a)===center);return openMenu('DUNGEON HEART',center,[{label:workers.length<IMP_CAPACITY?'CREATE IMP ('+workers.length+' / '+IMP_CAPACITY+')':'IMPS '+workers.length+' / '+IMP_CAPACITY+' - FULL',run:createImp},...(occupant?[{label:occupant.id==='imp'?'SELECT IMP':'SELECT GUARD',run:()=>orders(occupant)}]:[]),{label:'CANCEL',run:()=>{}}]);}
 function keepCursorVisible(){viewX=clamp(curX<viewX?curX:curX>=viewX+viewCols?curX-viewCols+1:viewX,0,Math.max(0,C-viewCols));viewY=clamp(curY<viewY?curY:curY>=viewY+viewRows?curY-viewRows+1:viewY,0,Math.max(0,R-viewRows));}
 function toggleZoom(){zoomed=!zoomed;zoom=zoomed?1.25:1;viewCols=zoomed?14:18;viewRows=zoomed?7:9;keepCursorVisible();note(zoomed?'ZOOM IN / PAN WITH CURSOR':'MAP NORMAL VIEW');}
 function openMenu(kind,target,options){sound('menu');unitMenu={kind,target,options,selection:0};notify(true);return true;}
 function academyMenu(i){const l=tiles[i].level||1;return openMenu('ACADEMY',i,[...ROSTER.map(t=>({label:t.name+(unlockLevel(t.id)>academyLevel()?' [LV '+unlockLevel(t.id)+']':' '+recruitCost(t.id)+'G'),run:()=>{if(unlockLevel(t.id)>academyLevel()){note('UPGRADE ACADEMY FIRST');return;}recruitType=t.id;note('RECRUIT '+t.name);}})),{label:l<3?'UPGRADE '+underholdUpgradeCost(46,l)+'G':'MAX LEVEL',run:()=>{const cost=underholdUpgradeCost(46,l);if(l>=3||bank<cost){note(l>=3?'MAX LEVEL':'NOT ENOUGH GOLD');return;}bank-=cost;tiles[i].level=l+1;mapVersion++;gain(18);emit(i,'build');note('ACADEMY LV '+(l+1));}}]);}
 function orders(a){const isWorker=a.id==='imp';const command=(type)=>()=>{a.order=type;a.task=null;a.path=[];a.moving=false;if(type==='defend')a.orderCell=actorCell(a);else delete a.orderCell;note(type.toUpperCase()+' ORDER');};return openMenu((isWorker?'IMP':'GUARD')+(posted(a)?' POSTED':' ORDERS'),a.uid,[{label:'PICK UP',run:()=>{carryId=a.uid;a.path=[];a.task=null;a.moving=false;note('MOVE CURSOR / A DROP');}},...(isWorker?[{label:'WORK / DIG',run:command('work')}]:[{label:'DEFEND HERE',run:command('defend')},{label:'TRAIN',run:command('train')},{label:'REST',run:command('rest')},{label:'AUTO / RALLY',run:command('auto')}]),...(['lair','food','train','gold','trap'].includes(tiles[actorCell(a)]?.kind)?[{label:'INSPECT ROOM',run:()=>{const i=actorCell(a);if(tiles[i].kind==='train')academyMenu(i);else roomMenu(i);}}]:[]),{label:'CANCEL',run:()=>{}}]);}
 function chooseMenu(){const m=unitMenu;if(!m)return false;unitMenu=null;sound('menu');m.options[m.selection]?.run();notify(true);return true;}
 const waveAt=i=>raidSchedule[i]?.time??Infinity,raidAt=n=>raidSchedule[clamp(n-1,0,raidSchedule.length-1)];
 const raidCurrent=()=>Math.min(raidSchedule.length,wave+(heroes.length?0:1));
 const raidLabel=n=>'RAID '+n+' OF '+raidSchedule.length;
 const POST_RADIUS=3,posted=a=>['defend','post'].includes(a.order)&&Number.isInteger(a.orderCell)&&a.orderCell>=0&&a.orderCell<N&&pass(tiles[a.orderCell]);
 const nearPost=(a,i)=>!posted(a)||manhattan(i,a.orderCell)<=POST_RADIUS;
 const localPath=(a,goals)=>underholdPath(tiles,actorCell(a),goals.filter(i=>nearPost(a,i)),i=>nearPost(a,i));
 const localThreats=(a,list)=>posted(a)?list.filter(e=>nearPost(a,actorCell(e))||dist(a,e)<1.13):list;
 function returnToPost(a){a.task=null;if(actorCell(a)===a.orderCell){const [x,y]=xy(a.orderCell);if(dist(a,{x,y})>.02){a.path=[a.orderCell];return true;}a.path=[];a.moving=false;return false;}return putPath(a,nearPost(a,actorCell(a))?localPath(a,[a.orderCell]):underholdPath(tiles,actorCell(a),a.orderCell));}
const roomIndex=new RoomIndex();
 const roomTiles=kind=>roomIndex.tilesOf(tiles,mapVersion,kind);
 const count=kind=>roomIndex.count(tiles,mapVersion,kind);
 function refreshGroups(){if(groupVersion===mapVersion)return;groupVersion=mapVersion;groupsByTile=new Map();
  for(const kind of ['lair','food','train','gold','trap'])for(const start of roomTiles(kind)){if(groupsByTile.has(start))continue;const group=[start],seen=new Set(group);for(let j=0;j<group.length;j++)for(const i of neighbors(group[j]))if(!seen.has(i)&&tiles[i].kind===kind){seen.add(i);group.push(i);}
   const bonus=scheduleVersion>=3&&kind!=='trap'?Math.min(.30,(group.length-1)*.10):0;for(const i of group)groupsByTile.set(i,{size:group.length,bonus,kind});}
 }
 function roomGroupInfo(i){refreshGroups();const group=groupsByTile.get(i);return group?{...group,level:tiles[i].level||1}:{size:1,bonus:0,kind:tiles[i]?.kind,level:tiles[i]?.level||1};}
 const tileRoomOutput=i=>underholdRoomOutput(tiles[i].level||1)*(1+roomGroupInfo(i).bonus);
 const roomOutput=kind=>roomTiles(kind).reduce((n,i)=>n+tileRoomOutput(i),0);
 const capacity=()=>Math.floor(300+roomOutput('gold')*170+joinedRooms('gold')*20);
 const joinedRooms=kind=>roomTiles(kind).filter(i=>neighbors(i).some(j=>tiles[j].kind===kind)).length;
 const foodCap=()=>Math.floor(6+roomOutput('food')*19+joinedRooms('food')*5);
 const rosterCap=()=>Math.min(10,Math.floor(roomOutput('lair')*2+joinedRooms('lair')*.5));
 const jobSummary=()=>({marks:tiles.reduce((n,t)=>n+(t.mark?1:0),0),digging:workers.filter(a=>a.task?.type==='dig'&&a.hp>0).length,hauling:workers.filter(a=>a.task?.type==='haul'&&a.hp>0).length,available:workers.filter(a=>a.hp>0).length,cargo:workers.reduce((n,a)=>n+(a.cargo||0),0)});
 function tutorialGuide(){if(depth!==1||scheduleVersion<3||!['playing','paused'].includes(mode))return null;
  if(heroes.some(a=>live(a)&&a.role==='miner'))return {stage:'miner',text:'THE MINER APPROACHES',hint:'A HUMAN MINES TOWARD YOUR HEART'};
  if(heroes.some(live))return {stage:'raid',text:'DEFEND THE HEART',hint:'POST GUARDS IN THE TUNNELS'};
  if(workers.length<IMP_CAPACITY)return {stage:'imp',text:'USE HEART: CREATE IMP '+workers.length+'/3',hint:'SELECT USE, THEN THE DUNGEON HEART'};
  if(!tutorialFlags.dug)return {stage:'dig',text:'MARK EARTH OR GOLD ORE',hint:'SELECT DIG ON A WALL BY THE HEART'};
  if(!tutorialFlags.haul)return {stage:'haul',text:'MINE GOLD FOR THE HEART',hint:'MARK GOLD ORE; IMPS HAUL IT HOME'};
  if(!count('lair'))return {stage:'lair',text:'BUILD A LAIR',hint:'BUILD A LAIR ON THE DUG FLOOR'};
  if(!count('food'))return {stage:'food',text:'PLANT A MUSHROOM FARM',hint:'FOOD ATTRACTS AND FEEDS GUARDS'};
  if(!count('train'))return {stage:'train',text:'BUILD TRAINING',hint:'TRAIN GUARDS TO DEFEND THE HEART'};
  if(!tutorialFlags.linked)return {stage:'link',text:'LINK MATCHING ROOMS',hint:'SIDE-BY-SIDE ROOMS BOOST OUTPUT'};
  return {stage:'ready',text:'PREPARE YOUR DEFENSE',hint:'POST GUARDS WHERE THE MINER WILL DIG'};
 }
 const currentGoal=(jobs=jobSummary())=>heart<62?'MEND THE HEART':tutorialGuide()?.text||underholdObjective({lair:count('lair'),food:count('food'),train:count('train'),gold:count('gold'),workers:jobs.available,marks:jobs.marks,guards:guards.filter(live).length,raid:heroes.some(live),heart,bank,capacity:capacity()});
 const note=(text,secs=2.8)=>{message=text;messageTime=secs};
 const gain=n=>{score+=Math.max(0,Math.floor(n));if(score>high)high=score};
 function state(){return {title:'UNDERHOLD',mode,mapAvailable:mode==='won',campaignWon:mode==='won'&&depth===DEPTHS.length||campaignComplete,mapSelected,mapResuming,...(mode==='map'?campaignMapState():{}),score,highScore:high,time,depth,cols:C,rows:R,view:[viewX,viewY],zoomed,recruitType,academy:academyLevel(),carried:carryId,unitMenu:unitMenu?{kind:unitMenu.kind,selection:unitMenu.selection,options:unitMenu.options.map(o=>o.label)}:null,depthName:depthDef().name,wave,totalWaves:raidSchedule.length,totalDepths:DEPTHS.length,raidCurrent:raidCurrent(),raidLabel:raidLabel(raidCurrent()),nextWave:Math.max(0,(wave<raidSchedule.length?waveAt(wave):time)-time),gold:bank,bankCapacity:capacity(),food,foodCapacity:foodCap(),guardCapacity:rosterCap(),jobs:jobSummary(),objective:currentGoal(),heart,heartInfo:heartInfo(),tutorial:tutorialGuide(),roomGroup:roomGroupInfo(cursor),hp:heart,maxHp:100,kills,rally:rally<0?null:xy(rally),raidName:raidAt(raidCurrent()).name,creatures:guards.filter(live).length,workers:workers.length,tool:TOOL_DEFS[selected].id,toolHint:TOOL_DEFS[selected].hint,cursor:[...xy(cursor)],message,roster:guards.filter(live).map(g=>({id:g.id,hp:g.hp,maxHp:g.maxHp,level:g.level,hunger:g.hunger,morale:g.morale,order:g.order||'auto',post:posted(g)?xy(g.orderCell):null,x:g.x,y:g.y,training:g.training})),rooms:Object.fromEntries(['lair','food','train','gold','trap'].map(k=>[k,count(k)])),tiles:tiles.map(t=>({...t})),imps:workers.map(a=>({x:a.x,y:a.y,cargo:a.cargo,order:a.order||'work',post:posted(a)?xy(a.orderCell):null,task:a.downed>0?'recovering':a.fighting?'defend':a.task?.type||(posted(a)?'posted':'idle'),target:a.task?.target??-1,hp:a.hp,maxHp:a.maxHp,deposit:a.task?.deposit??0})),invaders:heroes.filter(live).map(a=>({x:a.x,y:a.y,hp:a.hp,champion:a.champion,role:a.role,mining:!!a.mining,minerTarget:a.minerTarget??null,minerProgress:a.minerProgress??0})),choices:[]}}
 function notify(force=false){if(!onStateChange||disposed)return;const sig=[mode,mapSelected,score,wave,Math.floor(time),Math.floor(heart),Math.floor(bank),Math.floor(food),guards.filter(live).length,selected,cursor,rally,message].join('|');if(force||sig!==stateSig){stateSig=sig;onStateChange(state())}}
 function reset(newSeed=seed,playing=true){sizeFor(depth);scheduleVersion=RAID_SCHEDULE_VERSION;raidSchedule=underholdRaidSchedule(depth,scheduleVersion);recruitType='skeleton';unitMenu=null;carryId=null;random=seeded(newSeed);tiles=makeMap(random,depth,scheduleVersion);mapVersion++;workers=[];tutorialFlags={dug:false,haul:false,linked:false};lastTutorialStage='';guards=[];heroes=[];sparks=[];time=food=score=kills=wave=attract=payClock=foodClock=routeClock=atkBanner=acc=0;bank=205+depthDef().bonus;heart=100;rally=-1;selected=DEFAULT_TOOL;cursor=center;[curX,curY]=xy(cursor);lastDir='';cursorHold=0;wasAction=wasSecondary=wasTap=false;note(depth===1?'THE HEART AWAITS ITS IMPS':depthDef().name+' - CREATE YOUR IMPS',9);mode=playing?'playing':'map';if(playing)sound('start');notify(true)}
 function showCampaignMap(next,completed=false,resuming=false,priorScore=0){depth=next;mapSelected=next;campaignComplete=completed;mapResuming=resuming;mapLastDir='';reset((campaignSeed+(depth-1)*0x4b97)>>>0,false);score=priorScore;notify(true);return true;}
 function start(newSeed=seed){if(disposed)return false;campaignSeed=Number(newSeed)>>>0;return showCampaignMap(1);}
 function restart(){if(disposed)return false;if(mode==='won')return returnToMap();return showCampaignMap(depth);}
 function returnToMap(){if(disposed||mode!=='won')return false;const done=depth===DEPTHS.length;return showCampaignMap(done?depth:depth+1,done,false,score);}
 function confirmMap(){if(disposed||mode!=='map')return false;const map=campaignMapState();if(!map.mapCanEnter){sound('deny');return false;}if(campaignComplete){mode='title';mapResuming=false;campaignComplete=false;sound('menu');notify(true);return true;}mapResuming=false;mapLastDir='';reset((campaignSeed+(depth-1)*0x4b97)>>>0,true);return true;}
 function applyMapResult(result){if(!result?.handled)return false;const changed=result.selected!==mapSelected;mapSelected=result.selected;if(result.enter)return confirmMap();if(result.denied)sound('deny');else if(changed)sound('menu');if(changed||result.denied)notify(true);return true;}
 function mapAt(x,y){return mode==='map'&&applyMapResult(underholdCampaignMapAt(x,y,campaignMapState()));}
 function setPaused(value=true){if(disposed)return false;if(value&&mode==='playing'){mode='paused';sound('stop');notify(true);return true}if(!value&&mode==='paused'){mode='playing';notify(true);return true}return false}
 function finish(won){if(mode!=='playing')return;mode=won?'won':'lost';sound(won?'win':'lose');if(won)gain(600+Math.floor(heart)*4+Math.floor(bank));note(won?'THE DEEP HOLDS':'THE HEART HAS FALLEN',99);notify(true)}
 function reveal(i){tiles[i].seen=true;for(const j of neighbors(i))tiles[j].seen=true}
 function emit(i,type){sound(type);if(sparks.length>54)sparks.shift();const [x,y]=xy(i);sparks.push({x,y,type,age:0})}
 function apply(i){
  if(mode!=='playing'||i<0||i>=N)return false;const t=tiles[i],tool=TOOL_DEFS[selected];
  if(carryId!=null){const a=friendly().find(a=>a.uid===carryId);if(!a){carryId=null;return false;}if(!pass(t)||t.kind==='portal'||heroes.some(h=>live(h)&&h.delay<=0&&actorCell(h)===i)||friendly().some(h=>h.uid!==a.uid&&actorCell(h)===i)){note('DROP ON CLEAR FLOOR');return false;}[a.x,a.y]=xy(i);a.path=[];a.task=null;a.moving=false;a.fighting=false;a.order=a.id==='imp'?'post':'defend';a.orderCell=i;carryId=null;sound('place');note('UNIT POSTED HERE');return true;}
  if(tool.id==='interact'){if(i===center)return heartMenu();const a=friendly().find(a=>actorCell(a)===i);if(a)return orders(a);if(t.kind==='train')return academyMenu(i);if(['lair','food','gold','trap'].includes(t.kind))return roomMenu(i);return openMenu('MAP VIEW',i,[{label:zoomed?'ZOOM OUT':'ZOOM IN / PAN',run:toggleZoom},{label:'CANCEL',run:()=>{}}]);}
  if(t.kind==='train'&&(tool.id==='train'||tool.id==='dig'))return academyMenu(i);
  if(tool.id==='dig'){
   if(!t.seen||!['earth','ore'].includes(t.kind)){note(t.seen?'DIG EARTH / ORE':'EXPLORE ADJACENT STONE');return false}
   t.mark=!t.mark;if(!t.mark){t.progress=0;for(const worker of workers)if(worker.task?.target===i){worker.task=null;worker.path=[]}}
   sound('mark');note(t.mark?(t.kind==='ore'?'ORE MARKED':'DIG MARKED'):'MARK REMOVED');return true
  }
  if(tool.id==='repair'){
   if(i!==center){
    if(pass(t)&&t.kind!=='portal'&&underholdPath(tiles,center,i).length){
     rally=rally===i?-1:i;for(const g of guards)g.path=[];
     note(rally<0?'RALLY DISMISSED':'GUARDS RALLY HERE',3.5);
     if(rally>=0)emit(i,'rally');return true;
    }note('HEART HEALS; FLOOR RALLIES');return false;
   }if(heart>=100){note('HEART IS STRONG');return false}if(bank<tool.cost){note('NOT ENOUGH GOLD');return false}
   bank-=tool.cost;heart=Math.min(100,heart+26);emit(i,'heal');note('HEART RESTORED');return true
  }
  if(t.kind===tool.id){
   if(tool.id==='trap'){if(t.charges<3&&bank>=12){bank-=12;t.charges=3;note('TRAP REARMED');return true}note('TRAP CHARGES '+(t.charges||0));return false}
   const level=t.level||1;if(level>=3){note('ROOM ALREADY MAX LEVEL');return false}
   const cost=underholdUpgradeCost(tool.cost,level);if(bank<cost){note('UPGRADE COST '+cost+' GOLD');return false}
   bank-=cost;t.level=level+1;mapVersion++;gain(18);emit(i,'build');const group=roomGroupInfo(i);note(tool.label+' LV '+t.level+(group.bonus?' / +'+Math.round(group.bonus*100)+'% LINK':' UPGRADED'));return true
  }
  if(t.kind!=='floor'||!underholdPath(tiles,center,i).length){note('DIG / CLAIM FLOOR FIRST');return false}
  if(bank<tool.cost){note('NOT ENOUGH GOLD');return false}
  bank-=tool.cost;t.kind=tool.id;t.level=1;mapVersion++;t.charges=tool.id==='trap'?3:0;t.mark=false;gain(12);emit(i,'build');
  const group=roomGroupInfo(i);if(group.size>1&&group.bonus){tutorialFlags.linked=true;note(tool.label+' LINKED / +'+Math.round(group.bonus*100)+'% OUTPUT');}else note({lair:'LAIR READY',food:'MUSHROOM FARM READY',train:'TRAINING READY',gold:'TREASURY READY',trap:'SPIKES ARMED'}[tool.id]);return true
 }
 function roomMenu(i){
   const t=tiles[i],tool=TOOL_DEFS.find(x=>x.id===t.kind),level=t.level||1;
   if(!tool)return false;
   const summary={lair:'BEDS '+rosterCap()+' / GUARDS '+guards.length,food:'FOOD '+Math.floor(food)+' / '+foodCap(),gold:'GOLD '+Math.floor(bank)+' / '+capacity(),trap:'STRIKES '+(t.charges||0)+' / 3'}[t.kind];
   const cost=t.kind==='trap'?12:underholdUpgradeCost(tool.cost,level);
   return openMenu(tool.label+' '+(t.kind==='trap'?'SPIKES':'LV '+level),i,[{label:summary||tool.hint,run:()=>note(summary||tool.hint,3)},{label:t.kind==='trap'?'REARM 12G':level<3?'UPGRADE '+cost+'G':'MAX LEVEL',run:()=>{const prior=selected;selected=TOOL_DEFS.indexOf(tool);apply(i);selected=prior;}},{label:zoomed?'ZOOM OUT':'ZOOM IN / PAN',run:toggleZoom},{label:'CANCEL',run:()=>{}}]);
 }
 function chooseJob(a){
  const at=actorCell(a),local=posted(a);
  if(local&&!nearPost(a,at)){returnToPost(a);return;}
  const route=(map,start,goals)=>local?localPath(a,Array.isArray(goals)?goals:[goals]):underholdPath(map,start,goals);
  if(a.cargo>0&&bank<capacity()){const dep=[...roomTiles('gold')];if(!dep.length)dep.push(center);let p=route(tiles,at,dep);if(p.length){a.task={type:'haul',target:p.at(-1),deposit:0};putPath(a,p);return}}
  const taken=new Set(workers.filter(w=>w!==a&&w.task?.type==='dig').map(w=>w.task.target));
  if(local)for(let i=0;i<N;i++)if(!nearPost(a,i))taken.add(i);
  const best=chooseUnderholdDigJob(tiles,at,neighbors,route,taken,a.cargo,bank>=capacity(),pass);
  if(best){a.task={type:'dig',target:best.target};putPath(a,best.path)}
  else if(local)returnToPost(a);
 }
 function tickWorkers(dt){
  for(const a of workers){if(a.uid===carryId)continue;
   a.cd=Math.max(0,a.cd-dt);a.flash=Math.max(0,a.flash-dt);
   if(a.hp<=0){a.downed=(a.downed||IMP_RECOVERY)-dt;if(a.downed<=0){a.downed=0;a.hp=IMP_HP;a.task=null;a.path=[];a.fighting=false;[a.x,a.y]=xy(center);emit(center,'heal');}continue;}
   const threat=nearest(a,localThreats(a,heroes.filter(e=>live(e)&&e.delay<=0)));
   if(threat&&dist(a,threat)<=2.45){
    if(!a.fighting){a.task=null;a.path=[];a.fighting=true;}
    const distance=dist(a,threat);
    if(distance<1.13){a.path=[];a.moving=false;a.dir=direction(threat.x-a.x,threat.y-a.y,a.dir);
      if(a.cd<=0){a.cd=IMP_DELAY;a.flash=.18;threat.hp-=IMP_DMG;threat.flash=.16;emit(actorCell(threat),'hit');if(threat.hp<=0){gain(85+wave*15);kills++;bank=Math.min(capacity(),bank+12);emit(actorCell(threat),'coin');}}
    }else{if(!a.path.length||posted(a))routeTo(a,[actorCell(threat)]);moveActor(a,dt,2.1);}
    continue;
   }
   if(a.fighting){a.fighting=false;a.path=[];a.task=null;}
   if(!threat||dist(a,threat)>3)a.hp=Math.min(a.maxHp,a.hp+dt*.48);
   if(!a.task)chooseJob(a);
   if(!a.task){if(posted(a)&&a.path.length)moveActor(a,dt,2.75);continue;}
   moveActor(a,dt,2.75);
   if(a.path.length)continue;
   const i=a.task.target,t=tiles[i];
   if(a.task.type==='haul'){
    if(actorCell(a)===i){
     a.moving=false;a.task.deposit=(a.task.deposit||0)+dt;
     if(a.task.deposit<.32)continue;
     const amount=Math.min(a.cargo,Math.max(0,capacity()-bank));bank+=amount;a.cargo-=amount;gain(amount);
     if(amount>0){tutorialFlags.haul=true;emit(i,'deposit');note('+'+amount+' GOLD DEPOSITED',1.5);}
     if(a.cargo){note('TREASURY FULL - SPEND / BUILD');}
    }
    a.task=null;continue
   }
   if(!t.mark||!['ore','earth'].includes(t.kind)||!neighbors(i).includes(actorCell(a))){a.task=null;continue}
   const [tx,ty]=xy(i);a.moving=false;a.dir=direction(tx-a.x,ty-a.y,a.dir);const before=t.progress;t.progress+=dt*(t.kind==='ore'?.83:1.35);if(Math.floor(before*4)<Math.floor(t.progress*4)&&t.progress<1)emit(i,'dust');
   if(t.progress>=1){tutorialFlags.dug=true;const ore=t.kind==='ore';t.kind='floor';mapVersion++;t.mark=false;t.progress=0;reveal(i);emit(i,ore?'coin':'dust');gain(ore?15:6);if(ore)a.cargo+=42+Math.floor(random()*19);a.task=null}
  }
 }
 function attractGuard(){
  const lairs=roomTiles('lair');
  if(!lairs.length||count('food')===0||food<2||guards.filter(live).length>=rosterCap())return false;
  const type=ROSTER.find(t=>t.id===recruitType&&unlockLevel(t.id)<=academyLevel())||ROSTER[0];const cost=recruitCost(type.id);if(bank<cost){note('RECRUIT NEEDS '+cost+' GOLD');return false;}bank-=cost;const s=lairs[Math.floor(random()*lairs.length)];
  guards.push(actorAt(s,{id:type.id,name:type.name,hp:type.hp,maxHp:type.hp,dmg:type.dmg,speed:type.speed,level:1,training:0,hunger:0,morale:100,uid:++uid}));
  food-=2;gain(20);note(type.name+' JOINS');sound('recruit');emit(s,'heal');return true
 }
 function routeTo(a,targets){if(!targets.length)return false;const p=posted(a)?localPath(a,targets):underholdPath(tiles,actorCell(a),targets);if(posted(a)&&!p.length){a.path=[];return false;}return putPath(a,p)}
 function nearest(a,list){let best=null,b=Infinity;for(const e of list)if(live(e)){const d=dist(a,e);if(d<b){b=d;best=e}}return best}
 function routeGuards(){
  const hostile=heroes.filter(e=>live(e)&&e.delay<=0),train=roomTiles('train'),lairs=roomTiles('lair');
  for(const g of guards)if(live(g)&&g.uid!==carryId){
   const e=nearest(g,localThreats(g,hostile));
   // Explicit posted guards protect a local perimeter instead of abandoning a
   // choke point; training/rest orders yield only to immediately local threats.
   const closeThreat=e&&dist(g,e)<2.8,postedThreat=e&&posted(g)&&nearPost(g,actorCell(e));
   const engage=e&&(posted(g)?postedThreat||dist(g,e)<1.13:g.order==='rest'||g.order==='train'?closeThreat:!(rally>=0&&manhattan(actorCell(e),rally)>4&&dist(g,e)>3.2));
   if(engage){if(dist(g,e)>1.05){if(!routeTo(g,[actorCell(e)])&&posted(g))returnToPost(g);}else g.path=[]}
   else if(posted(g))returnToPost(g);
   else if(g.order==='rest'&&lairs.length)routeTo(g,lairs);
   else if(g.order==='train'&&train.length&&g.level<3)routeTo(g,train);
   else if(g.hp<g.maxHp*.72&&lairs.length)routeTo(g,lairs);
   else if(rally>=0){if(actorCell(g)!==rally)routeTo(g,[rally]);else{g.path=[];g.moving=false;}}
   else if(g.level<3&&train.length)routeTo(g,train);
   else if(lairs.length&&g.path.length===0&&tiles[actorCell(g)]?.kind!=='lair')routeTo(g,lairs)
  }
 }
 function spawnWave(){
  wave++;sound('raid');atkBanner=3.5;note(raidLabel(wave)+': '+raidAt(wave).name,3.5);gain(30);
  const needsMiner=raidAt(wave).miner||scheduleVersion>=3&&depth===1&&!underholdPath(tiles,entry,center).length;
  for(let n=0;n<(raidAt(wave).miner?1:wave+1);n++){
   const unit=needsMiner&&n===0?{role:'miner',id:'hero',hp:34,dmg:4.5,speed:1.45,reach:1.12,minerTarget:null,minerProgress:0,mining:false}:waveUnit(wave,n,depth,raidAt(wave).type,raidSchedule.length),invader=actorAt(entry,{...unit,maxHp:unit.hp,champion:!!unit.champion,delay:n*.82,uid:++uid,lastTrap:-1});
   if(depth===3){const waypoint=cell(12,n%2?5:3),a=underholdPath(tiles,entry,waypoint),b=underholdPath(tiles,waypoint,center);if(a.length&&b.length)putPath(invader,a.concat(b.slice(1)));}
   heroes.push(invader);
  }

 }
 // The first human follows the actual disconnected corridor, mines a reachable
 // soft wall toward the Heart, and only attacks once a route is open.
 const minerRoutes=new WeakMap();
 function tickMiner(e,dt){
  if(e.role!=='miner')return false;const at=actorCell(e);let status=minerRoutes.get(e);if(!status||status.version!==mapVersion){status={version:mapVersion,open:underholdPath(tiles,at,center).length>0};minerRoutes.set(e,status);}
  if(status.open){e.mining=false;e.minerTarget=null;e.minerProgress=0;if(!e.path.length)routeTo(e,[center]);return false;}
  let target=e.minerTarget;const soft=i=>Number.isInteger(i)&&i>=0&&i<N&&['earth','ore'].includes(tiles[i].kind);
  if(!soft(target)){// One reachable flood, not a separate BFS per candidate wall.
   e.minerProgress=0;target=null;let best=Infinity;const distance=new Int16Array(N);distance.fill(-1);distance[at]=0;const queue=[at];
   for(let j=0;j<queue.length;j++){const node=queue[j];for(const i of neighbors(node)){if(soft(i)){const cost=manhattan(i,center)*4+distance[node]+1;if(cost<best||cost===best&&i<target){best=cost;target=i;}}else if(pass(tiles[i])&&distance[i]<0){distance[i]=distance[node]+1;queue.push(i);}}}
   e.minerTarget=target;e.path=[];}
  if(target==null){e.mining=false;e.moving=false;return true;}
  if(!neighbors(target).includes(actorCell(e))){e.mining=false;if(!e.path.length)routeTo(e,neighbors(target).filter(i=>pass(tiles[i])));moveActor(e,dt,e.speed);return true;}
  e.path=[];e.moving=false;e.mining=true;const [x,y]=xy(target);e.dir=direction(x-e.x,y-e.y,e.dir);const old=e.minerProgress||0;e.minerProgress=Math.min(1,old+dt*.42);
  if(Math.floor(old*4)<Math.floor(e.minerProgress*4))emit(target,'dust');
  if(e.minerProgress>=1){const t=tiles[target];t.kind='floor';t.mark=false;t.progress=0;mapVersion++;reveal(target);for(const a of workers)if(a.task?.target===target){a.task=null;a.path=[];}emit(target,'dust');e.mining=false;e.minerTarget=null;e.minerProgress=0;}
  return true;
 }
 function tickCombat(dt){
  const livingHeroes=heroes.filter(e=>live(e)&&e.delay<=0);
  for(const g of guards)if(live(g)&&g.uid!==carryId){
   g.cd=Math.max(0,g.cd-dt);g.flash=Math.max(0,g.flash-dt);
   const target=nearest(g,localThreats(g,livingHeroes));
   if(target&&dist(g,target)<1.1){g.path=[];g.moving=false;g.dir=direction(target.x-g.x,target.y-g.y,g.dir);if(g.cd<=0){g.cd=.75;target.hp-=g.dmg*(1+(g.level-1)*.28);target.flash=.16;g.flash=.18;emit(actorCell(target),'hit');if(target.hp<=0){gain(85+wave*15);kills++;bank=Math.min(capacity(),bank+12);emit(actorCell(target),'coin')}}}
   else {moveActor(g,dt,g.speed);const tile=tiles[actorCell(g)];
    if(!target&&tile?.kind==='train'&&g.level<3){g.training+=dt*tileRoomOutput(actorCell(g));if(g.training>=7){g.training=0;g.level++;g.maxHp+=6;g.hp=Math.min(g.maxHp,g.hp+10);gain(30);emit(actorCell(g),'heal');note(g.name+' LV '+g.level)}}
    else if(!target&&tile?.kind==='lair'&&food>0&&g.hunger<2)g.hp=Math.min(g.maxHp,g.hp+dt*2.7)
   }
  }
  for(const e of heroes.filter(live)){
   if(e.delay>0){e.delay-=dt;continue}e.cd=Math.max(0,e.cd-dt);e.flash=Math.max(0,e.flash-dt);
   const target=nearest(e,[...guards,...workers].filter(g=>live(g)&&g.uid!==carryId));
   if(target&&dist(e,target)<(e.reach||1.12)){
    e.mining=false;e.path=[];e.moving=false;e.dir=direction(target.x-e.x,target.y-e.y,e.dir);
    if(e.cd<=0){e.cd=.93;target.hp-=e.dmg;target.flash=.2;e.flash=.15;emit(actorCell(target),e.role==='hexer'?'hex':'hit');if(target.id==='imp'&&target.hp<=0){target.hp=0;target.downed=IMP_RECOVERY;target.task=null;target.path=[];target.fighting=false;target.moving=false;note('IMP DOWN - RECOVERING',2);}}
   }else if(tickMiner(e,dt)){continue;}else if(dist(e,{x:4,y:4})<1.04){
    e.path=[];e.moving=false;if(e.cd<=0){e.cd=.9;heart=Math.max(0,heart-e.dmg*(e.role==='siege'?1.5:1));e.flash=.16;sound('heart');emit(center,'hit');if(heart<=0)finish(false)}
   }else{
    if(!e.path.length)routeTo(e,[center]);moveActor(e,dt,e.speed);
    const i=actorCell(e),t=tiles[i];if(t?.kind==='trap'&&t.charges>0&&e.lastTrap!==i){t.charges--;sound('trap');e.lastTrap=i;e.hp-=32;e.flash=.25;emit(i,'hit');if(e.hp<=0){gain(85+wave*15);kills++;bank=Math.min(capacity(),bank+10)}}
    else if(t?.kind!=='trap')e.lastTrap=-1;
   }
  }
  guards=guards.filter(live);heroes=heroes.filter(live);
 }
 function tick(dt){
  if(mode!=='playing')return;time+=dt;messageTime=Math.max(0,messageTime-dt);atkBanner=Math.max(0,atkBanner-dt);
  sparks=sparks.filter(s=>(s.age+=dt)<.65);
  food=Math.min(foodCap(),food+(roomOutput('food')+joinedRooms('food')*.25)*dt*1.25);
  attract+=dt;if(attract>=4.4){attract=0;attractGuard()}
  foodClock+=dt;if(foodClock>=5){foodClock-=5;for(const g of guards){
   if(food>=1){food-=1;g.hunger=Math.max(0,g.hunger-1);g.morale=Math.min(100,g.morale+3)}
   else{g.hunger++;g.hp-=2+g.hunger;g.morale-=8}
  }}
  payClock+=dt;if(payClock>=12){payClock-=12;for(const g of guards){if(bank>=3){bank-=3;g.morale=Math.min(100,g.morale+4)}else{g.morale-=24;g.hp-=3}if(g.morale<=0){g.hp=0;note(g.name+' LEFT - NO PAY')}}}
  if(wave<raidSchedule.length&&time>=waveAt(wave)&&heroes.length===0)spawnWave();
  routeClock+=dt;if(routeClock>=.32){routeClock=0;routeGuards();for(const e of heroes)if(e.role!=='miner'&&e.delay<=0&&dist(e,{x:4,y:4})>1.02&&(!e.path.length||e.path.at(-1)!==center))routeTo(e,[center])}
  tickWorkers(dt);tickCombat(dt);
  const guide=tutorialGuide();if(guide&&guide.stage!==lastTutorialStage){lastTutorialStage=guide.stage;if(atkBanner<=0)note(guide.hint,4);}
  if(mode==='playing'&&wave===raidSchedule.length&&heroes.length===0)finish(true);
 }
 function pointer(input){const x=Number(input.pointerX),y=Number(input.pointerY);if(!Number.isFinite(x)||!Number.isFinite(y))return false;
  if(unitMenu){if(x>=78&&x<306&&y>=35&&y<35+unitMenu.options.length*19){unitMenu.selection=clamp(Math.floor((y-35)/19),0,unitMenu.options.length-1);return chooseMenu();}return false;}
  if(x>=329&&y>=153&&y<175){selected=0;return true;}
  if(x>=329&&y>=126&&y<139){toggleZoom();return true;}
  if(x>=329&&y<20){const dir=x<342?'W':x<355?'N':x<368?'S':'E';for(let k=0;k<4;k++)stepCursor(dir);return true;}
  if(y>=185&&y<205&&x>=3&&x<379){hoveredTool=-1;selected=clamp(Math.floor((x-3)/47),0,7);return true}
  if(x>=OX&&x<OX+viewCols*T*zoom&&y>=OY&&y<OY+viewRows*T*zoom){curX=viewX+Math.floor((x-OX)/(T*zoom));curY=viewY+Math.floor((y-OY)/(T*zoom));cursor=cell(curX,curY);return apply(cursor)}
  return false
 }
 function update(dt,input={}){
  if(mode==='title'){attract=(attract+Math.max(0,Math.min(.05,Number(dt)||0)))%600;return state();}if(disposed)return state();
  if(mode==='map'){attract=(attract+Math.max(0,Math.min(.05,Number(dt)||0)))%600;const dx=Number(input.x)||0,dy=Number(input.y)||0,dir=Math.hypot(dx,dy)>.36?(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up')):'';const action=!!(input.action||input.fire||input.confirm),tap=!!input.pointerTap;
   if(tap&&!wasTap)mapAt(input.pointerX,input.pointerY);else if(action&&!wasAction)confirmMap();else if(dir&&dir!==mapLastDir)applyMapResult(underholdCampaignMapInput({direction:dir},campaignMapState()));
   mapLastDir=dir;wasAction=action;wasTap=tap;return state();}
  if(mode!=='playing')return state();
  dt=clamp(Number(dt)||0,0,.25);
  const dx=Number(input.x)||0,dy=Number(input.y)||0,dir=Math.hypot(dx,dy)>.36?(Math.abs(dx)>Math.abs(dy)?(dx>0?'E':'W'):(dy>0?'S':'N')):'';
  if(dir&&dir!==lastDir){cursorHold=.28;stepCursor(dir)}else if(dir){cursorHold-=dt;if(cursorHold<=0){cursorHold=.105;stepCursor(dir)}}else cursorHold=0;lastDir=dir;
  const secondary=!!input.secondary,action=!!(input.action||input.fire),tap=!!input.pointerTap;
  if(unitMenu){if(secondary&&!wasSecondary){unitMenu=null;notify(true);}else if(tap&&!wasTap)pointer(input);else if(action&&!wasAction)chooseMenu();wasAction=action;wasSecondary=secondary;wasTap=tap;return state();}
  if(secondary&&!wasSecondary){sound('menu');hoveredTool=-1;if(carryId!=null){carryId=null;note('CARRY CANCELLED');}else selected=(selected+1)%TOOL_DEFS.length;}
  if(tap&&!wasTap)pointer(input);else if(action&&!wasAction&&!apply(cursor))sound('deny');
  wasAction=action;wasSecondary=secondary;wasTap=tap;
  acc+=dt;while(acc>=1/30&&mode==='playing'){tick(1/30);acc-=1/30}
  notify();return state()
 }
 function stepCursor(dir){if(unitMenu){sound('menu');unitMenu.selection=(unitMenu.selection+(dir==='E'||dir==='S'?1:-1)+unitMenu.options.length)%unitMenu.options.length;return;}if(dir==='E')curX++;if(dir==='W')curX--;if(dir==='N')curY--;if(dir==='S')curY++;curX=clamp(curX,0,C-1);curY=clamp(curY,0,R-1);cursor=cell(curX,curY);keepCursorVisible()}
 function render(){
  if(!ctx||disposed)return false;ctx.imageSmoothingEnabled=false;
  if(mode==='map'){drawUnderholdCampaignMap(ctx,{depth,selected:mapSelected,completed:campaignComplete,resuming:mapResuming,raidCount:raidSchedule.length,time:attract});return true;}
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
  if(kind==='interact'){fill(x+3,y+7,5,6,'#553f47');fill(x+4,y+6,3,6,'#c8a77a');fill(x+7,y+4,2,8,'#f1d4a1');fill(x+9,y+6,3,5,'#dab788');fill(x+12,y+8,2,3,'#b78d66');fill(x+5,y+12,8,2,'#c79a6e');}
  else if(kind==='lair'){shaded(x+2,y+6,14,9,'#64466d','#ab7ba4','#3e3046');fill(x+3,y+7,5,5,'#dcc5b2');fill(x+9,y+8,5,6,'#876482');fill(x+3,y+13,12,2,'#2f263b')}
  else if(kind==='food'){fill(x+2,y+11,14,3,'#523a37');for(const [a,b] of [[3,5],[10,3],[8,10]]){fill(x+a+2,y+b+3,2,5,'#f1ce9e');fill(x+a,y+b+1,6,3,'#b54161');fill(x+a+2,y+b,2,1,'#ff9979')}}
  else if(kind==='train'){shaded(x+7,y+2,4,13,'#ae7652','#d5ac73','#624430');fill(x+2,y+5,14,3,'#8a5e45');fill(x+3,y+4,3,6,'#e5aa6c');fill(x+12,y+4,3,6,'#e5aa6c');fill(x+4,y+14,10,2,'#5c4740')}
  else if(kind==='gold'){shaded(x+2,y+5,14,10,'#7d5838','#bd9955','#47372d');fill(x+3,y+5,12,3,'#bc9256');fill(x+7,y+8,4,4,'#f1c961');gem(x+4,y+1)}
  else if(kind==='trap'){fill(x+2,y+3,14,12,'#4a3238');for(const a of [3,7,11]){fill(x+a,y+7,3,7,'#8d8c8e');fill(x+a+1,y+4,1,4,'#edcfc5')}}
  else if(kind==='dig'){fill(x+5,y+2,2,4,'#cfdbd2');fill(x+3,y+4,10,2,'#aabdc0');fill(x+9,y+6,2,10,'#b38559')}
  else if(kind==='repair'){heartIcon(x+3,y+2);const pulse=(Math.floor(time*4)%4);fill(x+1,y+8,2,2,pulse===0?'#ec8c9e':'#9e516d');fill(x+15,y+8,2,2,pulse===2?'#ec8c9e':'#9e516d');}
 }
 function tileLip(x,y,c,edge){
  // Front bevel and recessed corners, keeping all 18x18 interaction cells exact.
  fill(x+1,y+13,16,4,c);fill(x+2,y+13,14,1,edge);fill(x+1,y+17,16,1,'#1a1823');
 }
 function drawTile(i,t){
  const [cx,cy]=xy(i),x=OX+cx*T,y=OY+cy*T,v=t.variant;
  const rockAt=(dx,dy)=>cx+dx>=0&&cx+dx<C&&cy+dy>=0&&cy+dy<R&&tiles[cell(cx+dx,cy+dy)]?.kind==='rock';if(drawUnderholdGeology(fill,x,y,t,cx,cy,{n:rockAt(0,-1),s:rockAt(0,1),w:rockAt(-1,0),e:rockAt(1,0)},depth))return;
  const wallNorth=!pass(tiles[i-C])&&cy>0;drawUnderholdFloor(fill,x,y,v,wallNorth,cx>0&&!pass(tiles[i-1]),depth);if(t.kind==='floor'&&wallNorth&&(cx+cy*3)%7===0)drawUnderholdSconce(fill,x,y,time,cx);
  if(t.kind==='heart'){drawUnderholdHeartBase(fill,x,y,time);}
  else if(t.kind==='portal'){fill(x+2,y+3,14,14,'#261c30');fill(x+4,y+2,10,2,'#c29ccd');fill(x+3,y+4,2,11,'#9a68b6');fill(x+13,y+4,2,11,'#9a68b6');fill(x+6,y+6,6,9,'#643b8b');fill(x+8,y+7,2,7,'#e8b5ef')}
  else if(t.kind!=='floor')drawUnderholdRoomCell(fill,x,y,t,underholdRoomTopology(tiles,i,C,R),time);

 }
 function drawActor(a,enemy=false,offsetX=0,offsetY=0){
  const x=OX+a.x*T+T/2+offsetX,y=OY+a.y*T+T-2+offsetY,scale=a.champion?1.18:a.id==='imp'?.78:.96;
  fill(x-6,y-2,12,3,'#201e29');
  if(a.id==='imp'&&a.downed>0){ctx.save();ctx.globalAlpha=.72;const drawn=drawArcadeSprite(ctx,atlas,{id:'imp',x,y,direction:a.dir,action:'death',frame:3,scale});if(!drawn)fill(x-5,y-4,10,3,'#ad795e');ctx.restore();fill(x-4,y-14,8,1,'#583c46');fill(x-4,y-14,Math.round(8*(1-a.downed/IMP_RECOVERY)),1,'#e8c891');return;}
  const mining=a.id==='imp'&&a.task?.type==='dig'&&!a.path.length&&!a.fighting;const exists=drawArcadeSprite(ctx,atlas,{id:a.id,x,y,direction:a.dir,action:a.flash>0||mining||a.role==='miner'&&a.mining?'attack':a.moving?'walk':'idle',frame:time*(mining?6:7),scale,flash:a.flash>0});
  if(!exists){fill(x-4,y-12,8,10,enemy?'#e7a176':a.id==='imp'?'#b08267':'#b7c0d1');fill(x-3,y-15,6,5,enemy?'#d7ad83':'#637c9e')}
  if(enemy&&a.role==='miner'){
   const side=a.dir>=1&&a.dir<=3?-1:1,hx=x+side*6,hy=y-9-(a.mining&&Math.floor(time*6)%4===0?4:0);
   fill(x-4,y-17,8,2,'#ab8454');fill(x-3,y-19,6,3,'#d3a85e');fill(x-2,y-18,4,1,'#f0d093');fill(x-1,y-17,2,2,'#ffe3a1');
   fill(hx,hy,1,7,'#987651');fill(hx-2,hy,5,1,'#d8d3c5');fill(hx+side*2,hy+1,1,2,'#acb2af');
   if(a.mining){const phase=Math.floor(time*7)%4;for(let k=0;k<3;k++)fill(hx+side*(3+k),hy+3-((k+phase)%3),1,1,k===0?'#d1b094':'#907765');}
   if(a.mining&&Number.isFinite(a.minerTarget)){const [mx,my]=xy(a.minerTarget),tx=OX+mx*T,ty=OY+my*T;fill(tx+1,ty+14,16,2,'#382e37');fill(tx+1,ty+14,Math.max(1,Math.round(16*(a.minerProgress||0))),2,'#e7b876');}
  }else if(enemy){const handX=x+(a.dir>=1&&a.dir<=3?-6:5),hy=y-9;fill(handX,hy,2,2,'#c29b6b');if(a.role==='scout'){fill(handX,hy-4,1,5,'#b19162');fill(handX,hy-5,1,2,'#d9ba83');}else{fill(handX,hy-6,1,6,'#ced0d6');fill(handX-1,hy,3,1,'#e5bc70');if(wave>=4){fill(x-3,y-14,6,2,'#a6b3c5');fill(x-3,y-11,6,1,'#8593a7');}}}
  if(enemy&&a.role==='shield'){fill(x-6,y-10,3,7,'#ddc087');fill(x-5,y-9,1,5,'#f9e0a0');}
  if(enemy&&a.role==='hexer'&&a.flash>0){fill(x+4,y-15,3,3,'#c7a4ed');fill(x+5,y-14,1,1,'#fff2fc');}
  if(enemy&&a.champion){fill(x-5,y-20,10,1,'#e3b277');fill(x-2,y-22,4,2,'#f1d89e');}
  if(enemy){fill(x-5,y-18,10,2,'#39222b');fill(x-5,y-18,Math.max(0,Math.round(10*a.hp/a.maxHp)),2,'#f37e73')}
  else if(a.hp!=null&&a.hp<a.maxHp){fill(x-5,y-18,10,2,'#302a35');fill(x-5,y-18,Math.max(0,Math.round(10*a.hp/a.maxHp)),2,'#9be4a3')}
  if(a.cargo){const dropping=a.task?.type==='haul'&&a.task.deposit>0,dy=dropping?Math.floor(18*a.task.deposit/.32):0;gem(x-5,y-21+dy);if(dropping)fill(x-6,y-1,4,2,'#d79b46');}
  if(a.id==='imp'&&!a.task&&!a.fighting&&!a.downed&&Math.floor(time*3)%3===0){fill(x-3,y-20,6,1,'#8e7d76');fill(x-1,y-21,2,1,'#c3b1a0');}
  if(!enemy&&a.training>0&&tiles[actorCell(a)]?.kind==='train'){fill(x-5,y-23,10,1,'#5b413b');fill(x-5,y-23,Math.round(a.training/7*10),1,'#d5b27e');}
  if(mining){const side=a.dir>=1&&a.dir<=3?-1:1,phase=Math.floor(time*6)%4,hx=x+side*(3+Math.min(phase,2)),hy=y-10-(phase===0?4:0);fill(hx,hy,1,6,'#a88861');fill(hx-2,hy,5,1,'#d7d0bd');fill(hx-side*2,hy+1,1,2,'#a5a8a2');}
 }
 function drawWorld(){
  fill(0,0,384,216,'#15121c');
  // Gold/ruby frame and concise readable status at native 384x216.
  fill(0,0,384,18,depthDef().room);fill(0,0,384,2,'#584151');fill(0,16,384,2,'#8e6d53');
  text(depthDef().name+'  D'+depth+'/5',5,2,'#cbb99e',7);text('CURSOR '+(curX+1)+','+(curY+1),276,2,'#a48d82',7,'right');text('PAN 4',324,7,'#f0d098',7,'right');
  {for(let i=0;i<4;i++){frame(329+i*13,3,12,15,'#6b5447','#27212d');text(['<','^','v','>'][i],335+i*13,7,'#f2d79a',8,'center');}}
  frame(OX-1,OY-1,18*T+2,9*T+2,'#806647','#17151f');ctx.save();ctx.beginPath();ctx.rect(OX,OY,18*T,9*T);ctx.clip();ctx.translate(OX,OY);ctx.scale(zoom,zoom);ctx.translate(-OX-viewX*T,-OY-viewY*T);for(let yy=viewY;yy<Math.min(R,viewY+viewRows);yy++)for(let xx=viewX;xx<Math.min(C,viewX+viewCols);xx++){const i=cell(xx,yy);drawTile(i,tiles[i]);}
  const list=[...workers,...guards.filter(live),...heroes.filter(a=>live(a)&&a.delay<=0)].filter(a=>a.uid!==carryId).sort((a,b)=>a.y-b.y);
  const groups=new Map();for(const a of list){const i=actorCell(a);if(!groups.has(i))groups.set(i,[]);groups.get(i).push(a)}
  const heartPos=xy(center),heartX=OX+heartPos[0]*T,heartY=OY+heartPos[1]*T;
  let heartPainted=false;const paintHeart=()=>{if(!heartPainted&&tiles[center]?.seen){drawUnderholdHeartCrystal(fill,heartX,heartY,time,heart);heartPainted=true;}};
  for(const group of groups.values()){if(group[0].y>=heartPos[1])paintHeart();for(let j=0;j<group.length;j++){const offset=group.length>1?Math.min(5,8/(group.length-1)):0;drawActor(group[j],heroes.includes(group[j]),(j-(group.length-1)/2)*offset,j%2?-2:0)}}paintHeart();
  for(const s of sparks){const x=OX+s.x*T+9,y=OY+s.y*T+9,r=Math.floor(s.age*14),c=s.type==='coin'||s.type==='deposit'?'#ffdf74':s.type==='heal'?'#8ae3a6':s.type==='hit'?'#ffa49a':s.type==='hex'?'#d6a8ee':s.type==='rally'?'#f0d68e':'#cbb6a0';for(const [dx,dy]of [[r,-r],[-r,-r],[r,r],[-r,r]])fill(x+dx,y+dy,2,2,c);if(s.type==='deposit'){fill(x-4,y+5,8,2,'#ac7939');fill(x-2,y+3,4,2,'#ffe29c');}}
  if(rally>=0){const [rx,ry]=xy(rally),rxp=OX+rx*T,ryp=OY+ry*T;fill(rxp+2,ryp+4,1,11,'#e6c675');fill(rxp+3,ryp+4,9,4,'#a87842');fill(rxp+3,ryp+4,9,1,'#ffe3a1');fill(rxp+3,ryp+7,6,1,'#c69650');}
  const [cx,cy]=xy(cursor),x=OX+cx*T,y=OY+cy*T;
  const pickedUnit=friendly().find(a=>a.uid!==carryId&&actorCell(a)===cursor),validDrop=carryId==null||pass(tiles[cursor])&&tiles[cursor]?.kind!=='portal'&&!heroes.some(h=>live(h)&&h.delay<=0&&actorCell(h)===cursor)&&!friendly().some(h=>h.uid!==carryId&&actorCell(h)===cursor);
  drawUnderholdSelection(fill,x,y,{carry:carryId!=null,valid:validDrop,unit:!!pickedUnit,time});
  const selectedUnit=pickedUnit&&posted(pickedUnit)?pickedUnit:null;
  if(selectedUnit){const [ax,ay]=xy(selectedUnit.orderCell),px=OX+ax*T,py=OY+ay*T;fill(px+2,py+2,1,9,'#e6c675');fill(px+3,py+2,5,3,'#e6c675');}
  if(carryId!=null){const a=friendly().find(a=>a.uid===carryId);if(a){ctx.save();ctx.globalAlpha=validDrop?.84:.55;drawActor({...a,x:curX,y:curY},false,0,-3);ctx.restore();}}
  ctx.restore();
  frame(329,20,52,162,'#6b5447','#27212d');const raid=raidAt(raidCurrent());text(raidLabel(raidCurrent()),355,22,'#e7c995',7,'center');text(raid.name,355,31,raid.tone,7,'center');text(heroes.length?'ACTIVE':wave<raidSchedule.length?fmt(Math.ceil(Math.max(0,waveAt(wave)-time)))+'s':'FINAL',355,39,'#f2c27d',8,'center');
  fill(335,49,40,1,'#6e5450');if(heroes.length&&wave){fill(336,47,38,1,'#4e3c46');fill(336,47,Math.round(38*Math.min(1,heroes.length/(raid.miner?1:wave+1))),1,raid.tone);}text('FOOD '+fmt(food)+'/'+foodCap(),355,53,'#b0d99b',7,'center');heartIcon(332,63);fill(347,68,29,4,'#482d42');fill(347,68,Math.round(29*heart/100),4,'#de7393');text(Math.round(heart)+'%',361,73,'#e5b2c2',6,'center');
  text('GUARDS',355,78,'#c6ad9b',8,'center');text(guards.length+'/'+rosterCap(),355,88,'#cce4b4',10,'center');
  const jobs=jobSummary();text('IMPS '+workers.length+'/'+(typeof heartInfo==='function'?heartInfo().impCapacity:3),355,99,'#e5c6a0',7,'center');
  text('DIG '+jobs.digging+'/'+jobs.marks,355,107,'#e6be79',7,'center');
  text(jobs.cargo?'HAUL '+jobs.cargo+'G':'HAUL '+jobs.hauling,355,115,jobs.cargo?'#f8d68a':'#9f948a',7,'center');
  frame(331,126,48,12,'#6e5450','#392d37');text(zoomed?'ZOOM OUT':'ZOOM IN',355,128,'#e8d4ae',7,'center');text('TECH '+academyLevel(),355,140,'#d7bc9c',7,'center');text(recruitType.toUpperCase(),355,147,'#b1cbb0',6,'center');frame(331,153,48,21,selected===0?'#ffe3a0':'#6e5450','#392d37');text(cursor===center?'HEART':carryId!=null?'PLACE':pickedUnit?'GRAB UNIT':'USE/GRAB',355,156,'#f5d9a5',7,'center');text(cursor===center?(typeof heartInfo==='function'&&!heartInfo().canCreateImp?'IMPS FULL':'CREATE IMP'):carryId!=null?(validDrop?'DROP':'BLOCKED'):pickedUnit?'ORDERS':'SELECT',355,164,'#d3b99e',6,'center');
  if(messageTime>0||atkBanner>0){const msg=messageTime>0?message:raidLabel(wave);const wide=Math.min(318,Math.max(80,msg.length*6+12));const mx=OX+(18*T-wide)/2;fill(mx,OY+3,wide,13,'#181522');fill(mx,OY+3,wide,1,atkBanner>0?'#dc8273':'#a77b55');text(msg,OX+18*T/2,OY+5,atkBanner>0?'#ffaea2':'#f8dfaa',8,'center')}
  fill(0,184,384,32,'#211d2a');fill(0,184,384,1,'#98764f');
  gem(5,176);text('G '+fmt(bank)+'/'+capacity(),19,176,'#ffe18b',8);text(currentGoal(jobs),155,176,heart<62?'#f59e94':'#dbca9b',7,'center');text('SCORE '+score+'  BEST '+high,318,176,'#cbb99e',7,'right');
  for(let i=0;i<8;i++){const t=TOOL_DEFS[i],xx=3+i*47,on=i===selected;frame(xx,185,45,20,on?t.color:((hoveredTool===i)?'#8c735f':'#544653'),on?'#4a3c42':'#2b2631');roomIcon(t.id,xx+1,186);text(t.label,xx+16,186,on?'#fff2cf':'#d7c6b1',8);const focus=tiles[cursor],same=focus.kind===t.id,level=focus.level||1,up=same&&['lair','food','train','gold'].includes(t.id),cost=up&&level<3?underholdUpgradeCost(t.cost,level):same&&t.id==='trap'?12:t.cost;const label=t.id==='repair'&&cursor!==center?'RALLY':t.id==='train'&&same?'OPEN':up&&level>=3?'MAX':cost===0?'FREE':cost+'g';text(t.id==='interact'?(cursor===center?'IMP':carryId!=null?'DROP':'GRAB'):label,xx+16,195,bank>=cost?t.color:'#ed8f82',7);if(on)fill(xx+2,203,41,1,'#e9c38d')}
  const focusTool=TOOL_DEFS[hoveredTool>=0?hoveredTool:selected],hoverIdx=typeof hoveredTile==='number'&&hoveredTile>=0?hoveredTile:cursor,hover=tiles[hoverIdx],hoverUnit=friendly().find(a=>a.uid!==carryId&&actorCell(a)===hoverIdx);
  const group=typeof roomGroupInfo==='function'?roomGroupInfo(hoverIdx):null,guide=typeof tutorialGuide==='function'?tutorialGuide():null,hi=typeof heartInfo==='function'?heartInfo():null;
  let hint=focusTool.hint;
  if(hoveredTool<0){if(carryId!=null)hint=validDrop?'A / Click: PLACE UNIT HERE · X: cancel':'BLOCKED · Move to clear floor';
   else if(hoverIdx===center)hint='DUNGEON HEART · '+(hi&&!hi.canCreateImp?'IMPS FULL':'Use: CREATE IMP')+(hi?'  '+hi.impCount+'/'+hi.impCapacity:'');
   else if(hoverUnit)hint=(hoverUnit.id==='imp'?'IMP':'GUARD')+(posted(hoverUnit)?' · POSTED':'')+' · Use: PICK UP / ORDERS';
   else if(group?.size>1)hint=hover.kind.toUpperCase()+' ROOM · '+group.size+' linked tiles'+(group.bonus?' · +'+Math.round(group.bonus*100)+'% output':'');
   else if(guide?.hint)hint=guide.hint;}
  frame(3,205,374,11,focusTool.color,'#1d1926');let hintSize=9;while(hintSize>6){ctx.font='bold '+hintSize+'px monospace';if(ctx.measureText(hint).width<=366)break;hintSize--;}text(hint,192,206,'#f8e4be',hintSize,'center');
  if(hoveredTool<0&&hoverIdx===center&&!unitMenu){const hx=OX+(heartPos[0]-viewX)*T*zoom+T*zoom/2,hy=OY+(heartPos[1]-viewY)*T*zoom-14;if(hx>=OX+20&&hx<=OX+18*T-20&&hy>=OY+4&&hy<=OY+9*T-14){const tx=clamp(hx-43,OX+1,OX+18*T-87);frame(tx,hy,86,11,'#c893a4','#302438');text('DUNGEON HEART',tx+43,hy+2,'#ffe0d7',7,'center');}}
  if(unitMenu){frame(75,17,234,24+unitMenu.options.length*19,'#d8aa70','#292230');text(unitMenu.kind,192,23,'#ffe0a1',10,'center');unitMenu.options.forEach((o,i)=>{const yy=35+i*19;frame(78,yy,228,17,i===unitMenu.selection?'#f6d68f':'#635047',i===unitMenu.selection?'#5a4247':'#342b37');const locked=o.label.includes('[LV');text(o.label,192,yy+4,locked?'#9b8b9a':i===unitMenu.selection?'#fff3cd':'#d7c3ab',9,'center');});}
 }
 function drawTitle(){drawArcadeTitleArt(ctx,'underhold',attract,atlas)}
 function drawOverlay(){
  ctx.save();ctx.globalAlpha=.82;fill(0,0,384,216,'#17121d');ctx.restore();frame(46,55,292,108,'#ac8458','#292232');
  text(mode==='paused'?'PAUSED':mode==='won'?(depth<DEPTHS.length?'DEPTH CLEARED':'UNDERHOLD SAVED'):'HEART SHATTERED',192,66,mode==='lost'?'#f3a4a4':'#f5d9a5',18,'center');
  text('RAIDS '+wave+' OF '+raidSchedule.length+'  •  SCORE '+score,192,99,'#f5d6a4',10,'center');text('BEST '+high,192,115,'#cabdc0',10,'center');
  text(mode==='paused'?'RESUME OR EXIT':mode==='won'&&depth<DEPTHS.length?'START: '+DEPTHS[depth].name:'PRESS START TO REBUILD',192,138,'#bde1bd',10,'center')
 }
 function exportSave(){
  if(disposed)return null;
  // A cleared depth is a legitimate campaign checkpoint too. Reopening at
  // the next depth is equivalent to pressing Start on the victory card.
  if(mode==='map'||mode==='won'){const done=campaignComplete||mode==='won'&&depth===DEPTHS.length,nextDepth=mode==='won'&&!done?depth+1:depth;return {v:1,kind:'underhold',campaignSeed,nextDepth,high,score,mapCheckpoint:true,campaignCompleted:done,mapSelected:mode==='won'?nextDepth:mapSelected};}
  if(!['playing','paused'].includes(mode))return null;
  return JSON.parse(JSON.stringify({v:1,kind:'underhold',depth,campaignSeed,scheduleVersion,tutorialFlags,recruitType,zoomed,rng:random.state(),tiles,workers,guards,heroes,time,bank,food,heart,score,high,kills,wave,attract,payClock,foodClock,routeClock,uid,selected,cursor,rally,acc,message,messageTime,atkBanner,toolId:TOOL_DEFS[selected].id}));
 }
 function importSave(s){
  const num=(v,max=1e9,min=0)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
  const int=(v,max,min=0)=>Number.isInteger(v)&&num(v,max,min);
  if(disposed||!s||s.v!==1||s.kind!=='underhold'||!int(s.campaignSeed,0xffffffff))return false;
  if(s.nextDepth!=null){
   if(!int(s.nextDepth,DEPTHS.length,s.mapCheckpoint===true?1:2)||!int(s.high,1e9)||!int(s.score,1e9)||s.campaignCompleted===true&&s.nextDepth!==DEPTHS.length)return false;
   campaignSeed=s.campaignSeed;high=Math.max(high,s.high,s.score);showCampaignMap(s.nextDepth,s.campaignCompleted===true,true,s.score);if(int(s.mapSelected,DEPTHS.length,1))mapSelected=s.mapSelected;notify(true);return true;
  }
  if(!int(s.depth,DEPTHS.length,1)||!int(s.rng,0xffffffff)||!Array.isArray(s.tiles))return false;
  const version=s.scheduleVersion??1;if(![1,2,RAID_SCHEDULE_VERSION].includes(version))return false;
  const schedule=underholdRaidSchedule(s.depth,version),total=schedule.length;
  const C=DEPTHS[s.depth-1].cols||UNDERHOLD_COLS,R=DEPTHS[s.depth-1].rows||UNDERHOLD_ROWS,N=C*R,center=4*C+4,entry=4*C+(s.depth<=3?16:C-2);if(s.tiles.length!==N||s.recruitType!=null&&!ROSTER.some(r=>r.id===s.recruitType))return false;
  const kinds=new Set(['rock','earth','ore',...OPEN]);
  for(const t of s.tiles){if(!t||!kinds.has(t.kind)||typeof t.seen!=='boolean'||typeof t.mark!=='boolean'||!num(t.progress,1)||!int(t.variant,3)||t.level!=null&&!int(t.level,3,1)||t.charges!=null&&!int(t.charges,3))return false;}
  if(s.tiles[center].kind!=='heart'||s.tiles[entry].kind!=='portal'||(version<3||s.depth!==1)&&!underholdPath(s.tiles,center,entry).length)return false;
  const actorValid=(a,worker)=>a&&typeof a.id==='string'&&int(a.uid,1e9,1)&&num(a.x,C-1)&&num(a.y,R-1)&&int(a.dir,7)&&typeof a.moving==='boolean'&&num(a.cd,10)&&num(a.flash,10)&&Array.isArray(a.path)&&a.path.length<=N&&a.path.every(i=>int(i,N-1)&&pass(s.tiles[i]))&&(worker?(a.id==='imp'&&num(a.cargo,10000)&&(a.hp==null||num(a.hp,IMP_HP))&&(a.maxHp==null||a.maxHp===IMP_HP)&&(a.downed==null||num(a.downed,IMP_RECOVERY))&&(!a.task||['dig','haul'].includes(a.task.type)&&int(a.task.target,N-1)&&(a.task.deposit==null||num(a.task.deposit,.4)))):(num(a.hp,1e5,0)&&num(a.maxHp,1e5,1)&&a.hp<=a.maxHp&&num(a.dmg,1e4)&&num(a.speed,20)));
  if(!Array.isArray(s.workers)||(version<3?s.workers.length!==IMP_CAPACITY:s.workers.length>IMP_CAPACITY)||!s.workers.every(a=>actorValid(a,true))||!Array.isArray(s.guards)||s.guards.length>10||!s.guards.every(a=>actorValid(a,false)&&ROSTER.some(g=>g.id===a.id)&&int(a.level,3,1)&&num(a.training,100)&&num(a.hunger,10000,0)&&num(a.morale,100,0))||!Array.isArray(s.heroes)||s.heroes.length>total+1||!s.heroes.every(a=>actorValid(a,false)&&['hero','skeleton_wizard'].includes(a.id)&&['scout','shield','hexer','siege','soldier','champion','miner'].includes(a.role)&&(a.role!=='miner'||version>=3&&s.depth===1&&(a.minerTarget==null||int(a.minerTarget,N-1))&&num(a.minerProgress??0,1)&&typeof(a.mining??false)==='boolean')&&num(a.delay,10,-1)&&num(a.reach,2,1)&&int(a.lastTrap,N-1,-1)))return false;
  if(!int(s.wave,total)||!int(s.kills,total*(total+3)/2)||!int(s.uid,1e9,version>=3?0:1)||!int(s.selected,TOOL_DEFS.length-1)||s.toolId!=null&&!TOOL_DEFS.some(t=>t.id===s.toolId)||!int(s.cursor,N-1)||!int(s.rally,N-1,-1)||s.rally>=0&&!pass(s.tiles[s.rally])||!num(s.heart,100,0.001)||!num(s.food,10000)||!num(s.bank,10000)||!int(s.score,1e9)||!int(s.high,1e9)||['time','attract','payClock','foodClock','routeClock','acc','messageTime','atkBanner'].some(k=>!num(s[k]))||typeof s.message!=='string'||s.message.length>100)return false;
  sizeFor(s.depth);mapSelected=s.depth;campaignComplete=false;mapResuming=false;mapLastDir='';scheduleVersion=version;raidSchedule=schedule;tutorialFlags={dug:s.tutorialFlags?.dug===true,haul:s.tutorialFlags?.haul===true,linked:s.tutorialFlags?.linked===true};lastTutorialStage='';if(s.zoomed===true){zoomed=true;zoom=1.25;viewCols=14;viewRows=7;}recruitType=s.recruitType||'skeleton';unitMenu=null;carryId=null;const copy=JSON.parse(JSON.stringify(s));tiles=copy.tiles;workers=copy.workers.map(a=>({...a,hp:a.hp??IMP_HP,maxHp:IMP_HP,downed:a.downed??0}));guards=copy.guards;heroes=copy.heroes;
  // A legacy malformed/obsolete post cannot trap a unit. Valid positions persist.
  for(const a of [...workers,...guards])if(['defend','post'].includes(a.order)&&!posted(a)){a.order=a.id==='imp'?'work':'auto';delete a.orderCell;a.path=[];a.task=null;}else if(posted(a)){a.path=[];a.task=null;a.moving=false;}
  ({depth,campaignSeed,time,bank,food,heart,score,kills,wave,attract,payClock,foodClock,routeClock,uid,selected,cursor,rally,acc,message,messageTime,atkBanner}=copy);
  selected=Math.max(0,TOOL_DEFS.findIndex(t=>t.id===(s.toolId??LEGACY_TOOL_IDS[s.selected])));random=seeded(s.rng);mapVersion++;high=Math.max(high,s.high,score);[curX,curY]=xy(cursor);keepCursorVisible();lastDir='';cursorHold=0;wasAction=wasSecondary=wasTap=false;sparks=[];mode='paused';sound('stop');notify(true);return true;
 }
 function dispose(){sound('stop');canvas?.removeEventListener?.('pointermove',hoverTool);canvas?.removeEventListener?.('pointerleave',clearHover);disposed=true;workers=[];guards=[];heroes=[];sparks=[];ctx=null}
 return {start,restart,confirmMap,mapAt,returnToMap,setPaused,dispose,draw:render,update,getState:state,exportSave,importSave,assetsReady};
}
