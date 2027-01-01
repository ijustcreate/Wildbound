import {buildBurrowDens,buildBurrowRockfalls,burrowTimeBonus,BURROW_MAX_FOES,BURROW_MAX_ROCKS,BURROW_GROUNDED,burrowGolemWall,validBurrowBreach,burrowSlimeContact} from './felix-arcade-burrow-rules.mjs';
import {drawBurrowTitleScene} from './felix-arcade-title-art.mjs';
import {createBurrowArt,drawBurrowLadder} from './felix-arcade-burrow-art.mjs';
/*! @license Portions adapted from IanSmith89/digdug Grid.js, 749f993bc6a882acf317c499e7007ec6c4a296c4.
MIT License
Copyright (c) 2026 Ian Smith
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
// MIT declarations at pinned README and package.json; conventional notice
// supplied with author/year from package/commit metadata. No upstream art/audio.
import {drawArcadeSprite, loadArcadeSpriteAtlas} from './felix-arcade-sprite-art.mjs';
import {updateBurrowSpiderPose,burrowSpiderRappelTarget,drawBurrowSpider,drawBurrowWallSilk} from './felix-arcade-burrow-spider.mjs';
import {BURROW_DOWN_SECONDS,makeBurrowHose,resetBurrowHose,updateBurrowHose,drawBurrowHose,burrowDownOffset,burrowFallPose,validBurrowDown} from './felix-arcade-burrow-hose.mjs';
export const BURROW_WIDTH=384,BURROW_HEIGHT=216;
export const BURROW_RULES=Object.freeze({cols:24,rows:11,tile:16,fieldY:22,waves:5,lives:3,pumpRange:52,pumpSeconds:.64,ghostStuckSeconds:7,entranceSeconds:.46,miningSeconds:1,ladderBuildSeconds:.23,turnBuffer:.10,clearSeconds:5,streakSeconds:5.5});
const W=BURROW_WIDTH,H=BURROW_HEIGHT,T=BURROW_RULES.tile,ROWS=BURROW_RULES.rows,COLS=BURROW_RULES.cols,FY=BURROW_RULES.fieldY;
const AIR=0,DIRT=1,ROCK=2;
const INTRO_SECONDS=1.65,MAX_EMBEDDED=3;
export const BURROW_EMBEDDED_LOOT=Object.freeze({pick:{label:'PICK UPGRADE',color:'#d6e9ec',value:350},hose:{label:'HOSE UPGRADE',color:'#9ce9d0',value:350},ruby:{label:'RUBY',color:'#f38b89',value:450},sapphire:{label:'SAPPHIRE',color:'#86b9f6',value:550},emerald:{label:'EMERALD',color:'#8be3a0',value:600},amethyst:{label:'AMETHYST',color:'#d2a1f6',value:700}});
export const burrowMiningHits=(y,pickLevel=0)=>Math.max(2,(y>=6?4:3)-(pickLevel>0?1:0));
export const burrowMiningDuration=(y,pickLevel=0)=>burrowMiningHits(y,pickLevel)*(pickLevel>0?.27:1/3);
export const burrowPumpRange=level=>BURROW_RULES.pumpRange+16*clamp(Math.floor(Number(level)||0),0,2);const DIRS=[{x:0,y:1,face:0},{x:-1,y:0,face:2},{x:0,y:-1,face:4},{x:1,y:0,face:6}];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),rnd=x=>Math.round(x),valid=(x,y)=>x>=0&&x<COLS&&y>=0&&y<ROWS;
const center=(x,y)=>({x:(x+.5)*T,y:(y+.5)*T});
const tileAt=(x,y)=>({x:Math.floor(x/T),y:Math.floor(y/T)});
function rng(seed){let n=(Number(seed)||1)>>>0;const f=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);f.state=()=>n;return f;}
function direction(x,y,prev=0){
 x=Number(x)||0;y=Number(y)||0;const ax=Math.abs(x),ay=Math.abs(y);
 if(Math.max(ax,ay)<.16)return null;
 // A near-diagonal stick follows its current axis until the intended new
 // axis is clearly stronger; d-pad/cardinal input remains instantaneous.
 if(ax>=.16&&ay>=.16&&Math.abs(ax-ay)<.10)return prev%2?x<0?1:3:y<0?2:0;
 return ax>ay?x<0?1:3:y<0?2:0;
}
export class BurrowGrid{
 // Adapted Grid.js init/getTile/setTile/dig, horizontal/vertical tunnel clearing,
 // rock support and state-version cache. Dimensions and bottom HUD are external.
 constructor(){this.width=COLS;this.height=ROWS;this.stateVersion=0;this.init();}
 init(){this.tiles=Array.from({length:this.height},(_,y)=>Array.from({length:this.width},()=>y===0?AIR:DIRT));this.stateVersion++;}
 getTile(x,y){return valid(x,y)?this.tiles[y][x]:DIRT;}
 setTile(x,y,type){if(valid(x,y)&&this.tiles[y][x]!==type){this.tiles[y][x]=type;this.stateVersion++;}}
 isEmpty(x,y){return valid(x,y)&&this.getTile(x,y)===AIR;}
 isDirt(x,y){return valid(x,y)&&this.getTile(x,y)===DIRT;}
 isRock(x,y){return valid(x,y)&&this.getTile(x,y)===ROCK;}
 dig(x,y){if(this.isDirt(x,y)){this.setTile(x,y,AIR);return true;}return false;}
 clearHorizontalTunnel(x1,x2,y){for(let x=Math.min(x1,x2);x<=Math.max(x1,x2);x++)this.setTile(x,y,AIR);}
 clearVerticalTunnel(x,y1,y2){for(let y=Math.min(y1,y2);y<=Math.max(y1,y2);y++)this.setTile(x,y,AIR);}
 placeRock(x,y){this.setTile(x,y,ROCK);}
 removeRock(x,y){if(this.isRock(x,y))this.setTile(x,y,AIR);}
 hasDirtBelow(x,y){return this.isDirt(x,y+1);}
 getStateHash(){return this.stateVersion;}
}
function node(x,y,dir=0){return {gx:x,gy:y,x:(x+.5)*T,y:(y+.5)*T,tx:x,ty:y,remaining:0,dir,moveDir:dir,moving:false};}
function nextTile(a,d){return {x:a.gx+DIRS[d].x,y:a.gy+DIRS[d].y};}
function move(a,d,grid,allowed){if(a.remaining>0)return false;const q=nextTile(a,d);a.dir=d;a.moveDir=d;if(!valid(q.x,q.y)||!allowed(q.x,q.y))return false;
 a.tx=q.x;a.ty=q.y;a.remaining=T;a.moving=true;return true;
}
function advance(a,speed,dt){const d=DIRS[a.moveDir??a.dir];if(a.remaining<=0){a.moving=false;return false;}
 a.dir=a.moveDir??a.dir;const delta=Math.min(a.remaining,speed*dt);a.x+=d.x*delta;a.y+=d.y*delta;a.remaining-=delta;a.moving=true;
 if(a.remaining<=.001){a.gx=a.tx;a.gy=a.ty;Object.assign(a,center(a.gx,a.gy));a.remaining=0;return true;}return false;
}
function tunnelLine(grid,a,b){const ax=tileAt(a.x,a.y),bx=tileAt(b.x,b.y);if(ax.x!==bx.x&&ax.y!==bx.y)return false;
 if(ax.x===bx.x){for(let y=Math.min(ax.y,bx.y);y<=Math.max(ax.y,bx.y);y++)if(!grid.isEmpty(ax.x,y))return false;}
 else for(let x=Math.min(ax.x,bx.x);x<=Math.max(ax.x,bx.x);x++)if(!grid.isEmpty(x,ax.y))return false;
 return true;
}
function toward(a,b){const dx=b.x-a.x,dy=b.y-a.y;return Math.abs(dx)>Math.abs(dy)?dx<0?1:3:dy<0?2:0;}
function tunnelPath(grid,a,b,allow=(x,y)=>grid.isEmpty(x,y)){
 if(!allow(a.gx,a.gy))return null;const target=tileAt(b.x,b.y);if(!allow(target.x,target.y))return null;
 const queue=[{x:a.gx,y:a.gy,first:null}],seen=new Uint8Array(COLS*ROWS);seen[a.gx+a.gy*COLS]=1;
 for(let i=0;i<queue.length;i++){const q=queue[i];if(q.x===target.x&&q.y===target.y)return q.first;
  for(let d=0;d<4;d++){const x=q.x+DIRS[d].x,y=q.y+DIRS[d].y;if(!valid(x,y)||!allow(x,y)||seen[x+y*COLS])continue;seen[x+y*COLS]=1;queue.push({x,y,first:q.first??d});}
 }return null;
}
function sameCell(a,b){const q=tileAt(b.x,b.y);return a.gx===q.x&&a.gy===q.y;}
function wallAt(grid,x,y,preferred=0){const blocked=d=>{const z=DIRS[d];return !grid.isEmpty(x+z.x,y+z.y);};return [preferred,(preferred+1)%4,(preferred+3)%4,(preferred+2)%4].find(blocked)??null;}
function spiderWall(grid,e){
 const blocked=d=>{const z=DIRS[d];return !grid.isEmpty(e.gx+z.x,e.gy+z.y);};
 const a=(e.dir+1)%4,b=(e.dir+3)%4,preferred=e.wall??0;
 const d=[preferred===a||preferred===b?preferred:null,a,b].find(v=>v!=null&&blocked(v))??wallAt(grid,e.gx,e.gy,preferred);e.wall=d;return d;
}
function rollSpiderWall(e,dt){if(e.id==='spider')updateBurrowSpiderPose(e,dt);}
function patrol(grid,e,random){const options=DIRS.map((_,i)=>i).filter(i=>{const q=nextTile(e,i);return grid.isEmpty(q.x,q.y);});if(!options.length)return null;const back=(e.dir+2)%4;let forward=options.filter(d=>d!==back);if(!forward.length){forward=options;if(e.id==='spider'){const opposite=((e.wall??0)+2)%4,q=nextTile(e,opposite);if(!grid.isEmpty(q.x,q.y)){e.wallSweep=((e.dir-(e.wall??0)+4)%4===1)?1:-1;e.wall=opposite;}}}if(e.id==='spider'){const side=e.wall??0;const boundary=forward.filter(d=>{const q=nextTile(e,d);return wallAt(grid,q.x,q.y,side)!=null;});if(boundary.length)forward=boundary;const favored=[(side+3)%4,e.dir,(side+1)%4,(side+2)%4];return favored.find(d=>forward.includes(d))??forward[0];}return forward.includes(e.dir)?e.dir:forward[Math.floor(random()*forward.length)];}
function pxText(ctx,str,x,y,color='#f9e0a2',size=10,align='left'){
 ctx.textAlign=align;ctx.textBaseline='top';ctx.font='bold '+size+'px monospace';ctx.fillStyle='#101923';ctx.fillText(String(str),rnd(x)+1,rnd(y)+1);ctx.fillStyle=color;ctx.fillText(String(str),rnd(x),rnd(y));
}
function rect(ctx,x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(rnd(x),rnd(y),rnd(w),rnd(h));}
function polygon(ctx,p,color){ctx.fillStyle=color;ctx.beginPath();for(let i=0;i<p.length;i++){const [x,y]=p[i];i?ctx.lineTo(rnd(x),rnd(y)):ctx.moveTo(rnd(x),rnd(y));}ctx.closePath();ctx.fill();}
const COLORS=[['#967353','#ba8a5b','#6b4a3d','#d39c66'],['#a05e43','#be7748','#73463b','#d38d51'],['#804c48','#a6634e','#593947','#bb7954'],['#5b4960','#766071','#41384d','#94717c']];
const STRATA=[
 {name:'ROOTWORK',rim:'#a88157',mineral:'#f3d692',rock:'#9c8b76',shade:'#60513f'},
 {name:'RED CLAY',rim:'#ca7950',mineral:'#f5b786',rock:'#af8268',shade:'#704637'},
 {name:'AMETHYST',rim:'#8f719d',mineral:'#e3b9ef',rock:'#a193b3',shade:'#594662'},
 {name:'FROST STONE',rim:'#7794a3',mineral:'#bce5eb',rock:'#9ab9c2',shade:'#456270'},
 {name:'EMBER CORE',rim:'#bc8552',mineral:'#f6db8a',rock:'#b08e68',shade:'#755342'}
];
const SOILS=[
 COLORS,
 [['#976447','#c18053','#684235','#e0a064'],['#92523d','#b36945','#653e38','#c58556'],['#79434a','#9e6150','#533744','#c07859'],['#583e50','#775065','#422d45','#967485']],
 [['#79705c','#a48f71','#554639','#beaa7c'],['#725564','#977588','#4d3f4d','#b28da8'],['#654d70','#84688e','#493b54','#be94d1'],['#483e64','#6d5e81','#362e4c','#977aaf']],
 [['#687873','#8e9990','#435b5e','#aac1ad'],['#526f7a','#7796a0','#38535f','#a0c4c8'],['#4b6075','#6c859a','#324450','#95b4bf'],['#38465d','#586c82','#2f3d50','#7c9fae']],
 [['#94684a','#c99053','#674a37','#e4b573'],['#985741','#bc7146','#683c36','#cf9a5b'],['#754544','#9d5a46','#513441','#ce8b5c'],['#503b49','#805449','#412e3b','#ac7057']]
];
const ROCK_COLORS=['#30323d','#6e6c70','#b7a59b','#9d9089'];
function rockDraw(ctx,x,y,pulse=false){const a=rnd(x),b=rnd(y),c=pulse?['#6b3d38','#ce9452','#f6d77e','#b47c55']:ROCK_COLORS;
 polygon(ctx,[[a-8,b+5],[a-8,b-2],[a-4,b-7],[a+3,b-8],[a+7,b-3],[a+8,b+5],[a+3,b+8],[a-5,b+7]],c[0]);
 polygon(ctx,[[a-6,b+4],[a-6,b-2],[a-3,b-6],[a+3,b-6],[a+6,b-2],[a+6,b+4],[a+2,b+6],[a-4,b+5]],c[1]);
 polygon(ctx,[[a-5,b-2],[a-3,b-5],[a+2,b-5],[a+4,b-3],[a,b],[a-4,b+1]],c[2]);rect(ctx,a+2,b+2,3,2,c[3]);}
function fallbackActor(ctx,id,x,y,dir=0,frame=0,scale=1){
 const a=rnd(x),b=rnd(y),r=Math.max(4,rnd(6*scale));
 if(id==='hero'){rect(ctx,a-5,b-6,10,11,'#302337');rect(ctx,a-4,b-5,8,4,'#b88662');rect(ctx,a-4,b,8,4,'#638c50');rect(ctx,a-6,b-7,12,3,'#e0b658');rect(ctx,a-3,b+5,2,3,'#76533f');rect(ctx,a+1,b+5,2,3,'#76533f');rect(ctx,a+2,b-3,2,2,'#2b2432');}
 else{const c=id==='slime'?'#63b57b':id==='spider'?'#bf7787':'#9c9abb';rect(ctx,a-r,b-r/2,r*2,r*1.5,'#293039');rect(ctx,a-r+1,b-r/2+1,2*r-2,r*1.2,c);rect(ctx,a-3,b,2,2,'#fff1ce');rect(ctx,a+2,b,2,2,'#fff1ce');}
}
export function createBurrowBlitzGame({canvas,seed=0x1979,highScore=0,onStateChange,onSound,assets}={}){
 const ctx=canvas?.getContext?.('2d')||null;
 const art=createBurrowArt({canvas,rules:BURROW_RULES,dirs:DIRS,soils:SOILS,strata:STRATA});
 if(canvas){canvas.width=W;canvas.height=H;if(ctx)ctx.imageSmoothingEnabled=false;}
 let atlas=assets?.atlas||null,disposed=false;const assetsReady=atlas||!canvas?Promise.resolve(atlas):loadArcadeSpriteAtlas().then(a=>{if(!disposed)atlas=a;return a;}).catch(()=>null);
 let best=Math.max(0,Math.floor(Number(highScore)||0)),random=rng(seed),grid=new BurrowGrid(),s,p,foes=[],rocks=[],ore=[],ladders=new Set(),dens=[],treasure=null,embeddedLoot=[],trails=[],particles=[],attract=0,cache=null,cacheVersion=-1;
 const hose=makeBurrowHose();
 function emit(id){try{onSound?.(id)}catch{}}
 function notify(){onStateChange?.(getState());}
 const mark=(mode)=>{s.mode=mode;notify();};
 function createState(){return {pumpHeld:false,messageTime:0,streak:0,streakTime:0,stageClear:null,webRelease:0,levelBonus:0,timeBonus:0,totalTimeBonus:0,clearTime:null,oreChain:0,oreTimer:0,mode:'title',score:0,highScore:best,lives:BURROW_RULES.lives,wave:1,totalWaves:BURROW_RULES.waves,time:0,levelTime:0,pressure:0,latched:null,beam:null,down:null,charges:2,shockTime:0,inv:1.2,roundDelay:0,message:'',kills:0,rockKills:0,digs:0,toolHeld:false,bonus:null,rockDrops:0,oreCount:0,treasures:0,ladderCount:0,miningTaps:0,pickLevel:0,hoseLevel:0,lootCount:0,lootSeed:(Number(seed)||1)>>>0,intro:null,campfire:null,buildClock:0,pausedFrom:'playing'};}
 s=createState();p=node(10,0);
 function points(n){s.score+=n;best=Math.max(best,s.score);s.highScore=best;}
 function announce(message,time=1.35){s.message=message;s.messageTime=time;}
 function resetStreak(){s.streak=0;s.streakTime=0;}
 function addStreak(){s.streak=s.streakTime>0?Math.min(3,s.streak+1):1;s.streakTime=BURROW_RULES.streakSeconds;return s.streak;}

 function particle(x,y,color,n=8){for(let i=0;i<n;i++){let a=random()*Math.PI*2,m=12+random()*35;particles.push({x,y,vx:Math.cos(a)*m,vy:Math.sin(a)*m,t:.35+random()*.25,c:color});}if(particles.length>64)particles.splice(0,particles.length-64);}
 function claimEmbedded(o){if(!o||o.claimed)return false;o.claimed=true;s.lootCount++;s.treasures++;const def=BURROW_EMBEDDED_LOOT[o.kind];let label=def.label,gain=def.value;
  if(o.kind==='pick'){if(s.pickLevel<1){s.pickLevel=1;label='PICK UPGRADE - FEWER HITS';}else{label='SPARE PICK GEM';gain=700;}}
  if(o.kind==='hose'){if(s.hoseLevel<2){s.hoseLevel++;label='HOSE UPGRADE - LONGER REACH';}else{label='SPARE HOSE GEM';gain=700;}}
  points(gain);s.lootReveal={x:o.x,y:o.y,kind:o.kind,t:.9};announce(label+'  +'+gain,2);emit('burrow-treasure');particle((o.x+.5)*T,(o.y+.5)*T,def.color,12);return true;
 }
 function dig(x,y){if(grid.dig(x,y)){s.digs++;points(10);particle((x+.5)*T,(y+.5)*T,SOILS[s.wave-1][Math.min(3,Math.floor(y/3))][1],7);emit('burrow-break');pruneSlimeTrails();const o=embeddedLoot.find(v=>v.x===x&&v.y===y&&!v.claimed);if(o)claimEmbedded(o);return true;}return false;}
 function makeEmbeddedLoot(wave){
  // Each wave has two rare finds (three at the final stratum); independent
  // deterministic ranking keeps treasure locations from consuming AI RNG.
  // Shuffle the mystery chest results with a separate seeded stream,
  // retaining guaranteed progression: a pick in wave one, hose upgrades
  // in waves two/four. Their exact chest positions and the gem contents
  // vary by run, but essential upgrades are never luck gated.
  const gems=['ruby','sapphire','emerald','amethyst','ruby','emerald','sapphire','amethyst'];
  const chestRng=rng((s.lootSeed^0x5a43c1d3)>>>0);
  for(let i=gems.length-1;i>0;i--){const j=Math.floor(chestRng()*(i+1));[gems[i],gems[j]]=[gems[j],gems[i]];}
  const waves=[['pick',gems[0]],['hose',gems[1]],[gems[2],gems[3]],['hose',gems[4]],[gems[5],gems[6],gems[7]]];
  for(const row of waves)for(let i=row.length-1;i>0;i--){const j=Math.floor(chestRng()*(i+1));[row[i],row[j]]=[row[j],row[i]];}
  const kinds=waves[wave-1];
  const occupied=(x,y)=>ore.some(o=>o.x===x&&o.y===y)||treasure&&treasure.x===x&&treasure.y===y||rocks.some(r=>r.x===x&&(r.y===y||r.y+1===y));
  const candidates=[];for(let y=1;y<ROWS;y++)for(let x=1;x<COLS-1;x++)if(grid.isDirt(x,y)&&!occupied(x,y)){const open=DIRS.some(d=>grid.isEmpty(x+d.x,y+d.y));if(open){const rank=(Math.imul(s.lootSeed^wave*911,1664525)^Math.imul(x+13,374761393)^Math.imul(y+17,668265263))>>>0;candidates.push({x,y,rank});}}
  candidates.sort((a,b)=>a.rank-b.rank||a.y-b.y||a.x-b.x);const result=[];
  for(const [i,kind] of kinds.entries()){const target=candidates.find(q=>!result.some(v=>Math.abs(v.x-q.x)+Math.abs(v.y-q.y)<4))||candidates.find(q=>!result.some(v=>v.x===q.x&&v.y===q.y));if(!target)break;const {x,y}=target;result.push({id:'embedded-'+wave+'-'+i,x,y,kind,claimed:false,...BURROW_EMBEDDED_LOOT[kind]});}
  return result;
 }
 function makeTreasure(wave){
  const treasures=[['ROOT RELIC',13,2],['CLAY CROWN',8,6],['AMETHYST IDOL',17,7],['FROST HEART',19,4],['EMBER COFFER',12,9]],spec=treasures[wave-1];
  let tx=spec[1],ty=spec[2];if(!grid.isDirt(tx,ty)||ore.some(o=>o.x===tx&&o.y===ty)){outer:for(let y=2;y<ROWS;y++)for(let x=8;x<18;x++)if(grid.isDirt(x,y)&&!ore.some(o=>o.x===x&&o.y===y)){tx=x;ty=y;break outer;}}
  return {id:'treasure-'+wave,name:spec[0],x:tx,y:ty,value:750+wave*250,claimed:false};
 }
 function buildWave(){
  grid=new BurrowGrid();cacheVersion=-1;foes=[];rocks=[];ore=[];ladders=new Set();treasure=null;embeddedLoot=[];trails=[];particles=[];s.ladderCount=0;s.lootReveal=null;s.buildClock=0;s.levelTime=0;s.latched=null;s.beam=null;s.down=null;resetBurrowHose(hose);s.pressure=0;s.charges=2;s.shockTime=0;s.inv=1.25;s.roundDelay=.8;s.message=STRATA[s.wave-1].name;s.rockDrops=0;s.bonus=null;s.stageClear=null;s.pumpHeld=false;s.webRelease=0;s.oreChain=0;s.oreTimer=0;s.levelBonus=0;s.timeBonus=0;s.clearTime=null;resetStreak();announce(STRATA[s.wave-1].name,.85);emit('burrow-wave');
  p={...node(4,0,3),entering:0};s.intro={age:0,duration:INTRO_SECONDS,phase:'arrive'};s.campfire={x:3,y:0,lit:false};s.roundDelay=0;
  // The surface is unbroken: the miner chooses any column to dig. The
  // authored central passage remains underground, not a compulsory ladder.
  grid.clearVerticalTunnel(11,3,5);grid.clearHorizontalTunnel(8,15,5);
  // Keep the surface escape; later strata feature additional side pockets.
  if(s.wave===3)grid.clearHorizontalTunnel(20,22,10);
  if(s.wave===4)grid.clearHorizontalTunnel(1,3,10);
  if(s.wave===5)grid.clearVerticalTunnel(23,7,9);
  // Authored branching routes retain a different silhouette per stratum.
  if(s.wave===2){grid.clearHorizontalTunnel(14,17,5);grid.clearVerticalTunnel(17,4,5);}
  if(s.wave===3){grid.clearVerticalTunnel(6,5,7);grid.clearHorizontalTunnel(6,8,5);}
  if(s.wave===4){grid.clearHorizontalTunnel(15,18,7);grid.clearVerticalTunnel(15,6,7);}
  if(s.wave===5){grid.clearHorizontalTunnel(8,10,7);grid.clearVerticalTunnel(8,6,7);grid.clearHorizontalTunnel(17,19,4);}
  // Den layouts precede buried rocks/ore, so spawn cells and floors agree
  // with collision; no prefab foliage or deco alters navigation.
  const layout=buildBurrowDens(grid,s.wave);dens=layout.dens;
  for(const [i,a] of layout.spawns.entries()){
    const {id}=a;
    foes.push({...node(a.x,a.y,i%2?1:3),uid:i,id,den:a.den,large:a.large,attackWindup:0,attackMax:0,attackCooldown:0,pressure:0,phase:false,phaseClock:BURROW_RULES.ghostStuckSeconds,phaseUntil:0,stuckTime:0,phaseEnteredDirt:false,entering:0,slimeContact:0,wall:0,wallVisual:0,wallSweep:0,stun:0,dead:false,aiTimer:0,speed:(16+s.wave*2.2+(i%3)*1.4)*(id==='zombie'?.52:id==='golem'?.86:1)});
  }
  for(const a of buildBurrowRockfalls(grid,dens,s.wave))rocks.push({...a,px:(a.x+.5)*T,py:(a.y+.5)*T,mode:'fixed',timer:0,vy:0});
  // Optional buried gems visible through ore seams. One charge-bearing
  // mineral per wave offers a tactical reason to detour.
  const veins=[[9,1],[13,2],[6,7],[18,6],[12,9],[3,9],[20,4],[8,10],[15,10]];
  for(let i=0;i<veins.length&&ore.length<3+s.wave%2;i++){
   const [x,y]=veins[(i+(s.wave-1)*2)%veins.length];
   if(grid.isDirt(x,y))ore.push({x,y,charge:ore.length===0,claimed:false});
  }
  treasure=makeTreasure(s.wave);embeddedLoot=makeEmbeddedLoot(s.wave);
 }
 function start(){if(disposed)return false;random=rng(seed);s=createState();s.mode='playing';buildWave();notify();return true;}
 function restart(){return start();}
 function continueRun(){if(disposed||s.mode!=='lost')return false;s.lives=3;s.down=null;s.inv=2.5;s.roundDelay=.50;s.pumpHeld=false;s.latched=null;s.beam=null;s.pressure=0;resetBurrowHose(hose);p={...node(s.campfire?4:10,0,3),entering:BURROW_RULES.entranceSeconds};s.intro=null;for(const e of foes)if(!e.dead)e.stun=Math.max(.7,e.stun);announce('BACK TO THE SURFACE',1.1);emit('burrow-respawn');mark('playing');return true;}
 function setPaused(value){if(disposed||!['playing','paused'].includes(s.mode))return false;if(value&&s.mode==='playing'){s.pausedFrom=s.mode;s.beam=null;s.latched=null;resetBurrowHose(hose);mark('paused');return true;}if(!value&&s.mode==='paused'){mark('playing');return true;}return false;}
 function actorTarget(e){const q=DIRS[p.dir],dx=e.x-p.x,dy=e.y-p.y,front=dx*q.x+dy*q.y,cross=Math.abs(dx*q.y-dy*q.x);
   return front>=-3&&front<=burrowPumpRange(s.hoseLevel)&&cross<9&&!e.phase&&e.entering<=.15&&tunnelLine(grid,p,e);
 }
 function dropFoe(e,rock=false){
  if(e.dead)return;e.dead=true;s.kills++;const combo=addStreak();
  if(e.id==='slime')fadeDeadSlimeTrails(e.uid);
  const value=rock?1000+Math.floor(e.y/T)*20:200+Math.floor(e.y/T)*42+s.wave*25;
  if(rock)s.rockKills++;const bonus=(combo-1)*100;points(value+bonus);
  if(combo>1)announce((rock?'ROCK ':'')+'CHAIN ×'+combo+'  +'+bonus);
  else announce(rock?'ROCK CRUSH!  +'+value:'FOE CLEARED  +'+value,.8);
  particle(e.x,e.y,rock?'#dac49c':'#77e3b0',12);emit(rock?'burrow-crush':'burrow-pop');
  if(s.latched===e.uid)s.latched=null;
 }
 function takeHit(attacker=null){
  if(s.inv>0||s.roundDelay>0||s.down)return;
  s.lives--;resetStreak();s.pumpHeld=false;s.webRelease=0;s.latched=null;s.beam=null;resetBurrowHose(hose);s.pressure=0;p.mine=null;p.moving=false;
  s.down={x:p.x,y:p.y,age:0,attacker:attacker?.uid??null,fatal:s.lives<=0,...burrowDownOffset(grid,p,attacker,DIRS,T)};
  announce('OOF!',1.1);s.inv=2.1;particle(p.x,p.y,'#ffb18a',7);emit('burrow-oof');
 }
 function tickDown(dt){
  const d=s.down;if(!d)return;
  d.age=Math.min(BURROW_DOWN_SECONDS,d.age+dt);
  if(d.age<BURROW_DOWN_SECONDS)return;
  if(d.fatal){s.message='THE BURROW WINS';mark('lost');return;}
  s.down=null;s.inv=2.1;s.roundDelay=.50;announce('BACK TO THE SURFACE',1.1);emit('burrow-respawn');p={...node(s.campfire?4:10,0,3),entering:BURROW_RULES.entranceSeconds};s.intro=null;
  for(const e of foes)if(!e.dead)e.stun=Math.max(.7,e.stun);
 }
 function pump(dt,input,requested){
  const holding=!!(input.action||input.fire||input.pump);
  if(!holding){s.pumpHeld=false;s.latched=null;s.beam=null;s.webRelease=0;return false;}
  if(!s.pumpHeld){s.pumpHeld=true;emit('burrow-pump');}
  if(requested!=null&&s.latched==null)p.dir=requested;
  let e=foes.find(e=>!e.dead&&e.uid===s.latched&&actorTarget(e));
  if(!e)e=foes.filter(e=>!e.dead&&actorTarget(e)).sort((a,b)=>dist(p,a)-dist(p,b))[0];
  // The pump can catch a creature mid-stride in a completed open tunnel;
  // never freeze movement on an empty shot or when the miner is still in soil.
  if(p.remaining>0&&!e){s.beam=null;s.latched=null;return false;}
  const d=DIRS[p.dir],length=e?dist(p,e):Math.min(18,burrowPumpRange(s.hoseLevel));
  s.beam={x:p.x+d.x*length,y:p.y+d.y*length,latch:!!e};
  if(e){
    if(s.latched!==e.uid)emit('burrow-latch');s.webRelease=0;
    s.latched=e.uid;e.attackWindup=0;e.breach=null;e.mageCast=null;const priorBand=Math.floor(e.pressure*3);e.pressure=Math.min(1,e.pressure+dt/(BURROW_RULES.pumpSeconds*(e.id==='golem'?1.20:e.id==='zombie'?1.08:1)));e.stun=.10;s.pressure=e.pressure;
    if(e.pressure<1&&Math.floor(e.pressure*3)>priorBand)emit('burrow-pressure');
    if(e.pressure>=1){dropFoe(e);s.beam=null;s.pressure=0;}
  }else{
   s.latched=null;
   // Holding the normal pump against sticky silk frees the miner, instead of
   // helplessly waiting while its owner hunts. No new action button.
   if(p.webbed){s.webRelease+=dt;if(s.webRelease>=.42){
    const q=tileAt(p.x,p.y);trails=trails.filter(t=>t.kind!=='web'||t.x!==q.x||t.y!==q.y);
    p.webbed=false;s.webRelease=0;announce('SILK CLEARED',.85);particle(p.x,p.y,'#c4e3df',6);emit('burrow-silk');
   }}else s.webRelease=0;
  }
  return true;
 }
 function slimeEdges(t){let mask=0;for(const [dx,bit] of [[-1,1],[1,2]])if(grid.isEmpty(t.x+dx,t.y)&&grid.isEmpty(t.x+dx,t.y+1))mask|=bit;return mask;}
 function slimeSupported(t){return grid.isEmpty(t.x,t.y)&&(t.y>=ROWS-1||!grid.isEmpty(t.x,t.y+1));}
 function slimeFizzle(t,fast=false){const at=center(t.x,t.y);for(let i=0;i<5;i++){const max=(fast?.16:.24)+i*.025;particles.push({kind:'slime-fizzle',x:at.x+(i-2)*3,y:at.y+6,vx:(i-2)*11,vy:-18-(i%3)*6,t:max,max,c:i%2?'#9ed486':'#477b57'});}if(particles.length>64)particles.splice(0,particles.length-64);}
 function pruneSlimeTrails(){trails=trails.filter(t=>{if(t.kind==='slime'){if(!slimeSupported(t)){slimeFizzle(t,true);return false;}t.supportX=t.x;t.supportY=Math.min(ROWS,t.y+1);t.edgeMask=slimeEdges(t);}return true;});}
 function fadeDeadSlimeTrails(owner){for(const t of trails)if(t.kind==='slime'&&t.owner===owner)t.t=Math.min(t.t,1.2+((t.x*7+t.y*3)%5)*.16);}
 function tickTrails(dt){for(const t of trails)t.t-=dt;pruneSlimeTrails();trails=trails.filter(t=>{if(t.t>0&&grid.isEmpty(t.x,t.y))return true;if(t.kind==='slime')slimeFizzle(t,false);return false;});}
 function leaveTrail(e){
  if(e.dead||!['spider','slime'].includes(e.id)||!grid.isEmpty(e.gx,e.gy))return;
  if(e.id==='slime'&&!solidBelow(e))return;
  const kind=e.id==='spider'?'web':'slime',wall=kind==='web'?(e.wall??0):0;
  if(kind==='web'&&grid.isEmpty(e.gx+DIRS[wall].x,e.gy+DIRS[wall].y))return;
  const existing=trails.find(t=>t.x===e.gx&&t.y===e.gy&&t.kind===kind&&t.owner===e.uid&&(kind!=='web'||(t.wall??0)===wall));
  if(existing){existing.t=5.5;if(kind==='slime')existing.edgeMask=slimeEdges(existing);}else{if(trails.length>=72){const old=trails.shift();if(old.kind==='slime')slimeFizzle(old,true);}const tr={x:e.gx,y:e.gy,kind,owner:e.uid,t:5.5,...(kind==='web'?{wall}:{supportX:e.gx,supportY:Math.min(ROWS,e.gy+1)})};if(kind==='slime')tr.edgeMask=slimeEdges(tr);trails.push(tr);}
 }
 const ladderKey=(x,y)=>x+','+y,hasLadder=(x,y)=>ladders.has(ladderKey(x,y));
 const solidBelow=a=>a.gy>=ROWS-1||!grid.isEmpty(a.gx,a.gy+1);
 // The tile above one freestanding ladder is a valid top standing surface.
 const supported=a=>a===p&&a.gy===0||solidBelow(a)||hasLadder(a.gx,a.gy)||hasLadder(a.gx,a.gy+1);
 function addLadder(x,y){if(!valid(x,y)||!grid.isEmpty(x,y)||hasLadder(x,y))return false;ladders.add(ladderKey(x,y));s.ladderCount=ladders.size;announce('LADDER BUILT',.85);emit('burrow-ladder');particle((x+.5)*T,(y+.5)*T,'#dfb77a',4);return true;}
 function tool(input,requested,dt){
  const held=!!input.secondary;s.buildClock=Math.max(0,(s.buildClock||0)-dt);
  if(held&&(!s.toolHeld||s.buildClock<=0)&&p.remaining<=.001&&!p.mine){
    let built=false;
    if(hasLadder(p.gx,p.gy)){
     if(requested===0&&grid.isEmpty(p.gx,p.gy+1))built=addLadder(p.gx,p.gy+1);
     else if(grid.isEmpty(p.gx,p.gy-1))built=addLadder(p.gx,p.gy-1);
    }else if(supported(p))built=addLadder(p.gx,p.gy);
    // A failed request is never placed on cooldown as if wood was spent.
    if(built)s.buildClock=BURROW_RULES.ladderBuildSeconds;
  }s.toolHeld=held;
 }
 function minerMove(requested,dt,input){
  if(p.remaining>0){
   if(!p.falling&&requested===(p.moveDir+2)%4&&grid.isEmpty(p.tx,p.ty)&&(p.moveDir%2===1||hasLadder(p.gx,p.gy)||hasLadder(p.tx,p.ty))){const gx=p.gx,gy=p.gy;p.gx=p.tx;p.gy=p.ty;p.tx=gx;p.ty=gy;p.remaining=T-p.remaining;p.moveDir=requested;p.dir=requested;}
   const landed=advance(p,p.falling?Math.min(180,(p.fallSpeed||110)+dt*280):p.webbed?.55*94:p.slick?116:94,dt);if(p.falling)p.fallSpeed=Math.min(180,(p.fallSpeed||110)+dt*280);
   if(!landed){
    if(requested!=null&&requested%2!==p.moveDir%2){p.bufferedDirection=requested;p.bufferedTime=BURROW_RULES.turnBuffer;}
    else p.bufferedTime=Math.max(0,(p.bufferedTime||0)-dt);
    return;
   }
   if(requested==null&&p.bufferedTime>0&&p.bufferedDirection!=null){
    const q=nextTile(p,p.bufferedDirection);if(grid.isEmpty(q.x,q.y))requested=p.bufferedDirection;
   }
   p.bufferedTime=0;p.bufferedDirection=null;
   if(grid.isDirt(p.gx,p.gy))dig(p.gx,p.gy);p.falling=false;
  }
  if(!supported(p)){
    p.mine=null;p.falling=true;p.fallSpeed=Math.max(105,p.fallSpeed||0);move(p,0,grid,(x,y)=>grid.isEmpty(x,y));return;
  }
  p.falling=false;p.fallSpeed=0;
  if(p.mine){
   if(requested!==p.mine.dir||input.action||input.fire||input.pump){p.mine=null;return;}
   p.mine.t=Math.max(0,p.mine.t-dt);p.dir=p.mine.dir;p.moving=false;
   const hits=p.mine.hits||3,count=Math.min(hits,Math.floor((1-p.mine.t/p.mine.max)*hits+1e-8));
   while((p.mine.taps||0)<count){p.mine.taps=(p.mine.taps||0)+1;s.miningTaps=(s.miningTaps||0)+1;emit('burrow-tap');
    const d=DIRS[p.mine.dir],cx=p.x+d.x*8,cy=p.y+d.y*8,col=SOILS[s.wave-1][Math.min(3,Math.floor(p.mine.y/3))][1];
    // Deterministic contact chips: no changes to AI random state or excavation.
    for(let n=0;n<3;n++)particles.push({x:cx,y:cy,vx:-d.x*(9+n*4)+d.y*(n-1)*12,vy:-d.y*(9+n*4)-d.x*(n-1)*12,t:.20+n*.04,c:col});
    if(particles.length>64)particles.splice(0,particles.length-64);
   }
   if(p.mine.t>1e-8)return;
   const target=p.mine;p.mine=null;dig(target.x,target.y);
   if(target.dir===2&&!hasLadder(target.x,target.y)&&!hasLadder(p.gx,p.gy))return;
   move(p,target.dir,grid,(x,y)=>grid.isEmpty(x,y));return;
  }
  if(requested==null&&p.slide>0&&[1,3].includes(p.slideDir)&&grid.isEmpty(nextTile(p,p.slideDir).x,nextTile(p,p.slideDir).y)){move(p,p.slideDir,grid,(x,y)=>grid.isEmpty(x,y));return;}
  if(requested==null||input.action||input.fire||input.pump)return;
  if(p.slick&&requested%2===1){p.slide=.24;p.slideDir=requested;}
  p.dir=requested;const q=nextTile(p,requested);if(!valid(q.x,q.y)||grid.isRock(q.x,q.y))return;
  if(grid.isDirt(q.x,q.y)){const hits=burrowMiningHits(q.y,s.pickLevel),max=burrowMiningDuration(q.y,s.pickLevel);p.mine={x:q.x,y:q.y,dir:requested,t:Math.max(0,max-dt),max,hits,taps:0};p.moving=false;return;}
  if(requested===2&&!hasLadder(q.x,q.y)&&!hasLadder(p.gx,p.gy))return; // climb onto ladder top, never jump
  move(p,requested,grid,(x,y)=>grid.isEmpty(x,y));
 }
 function spiderChoice(e){
  const open=d=>{const q=nextTile(e,d);return grid.isEmpty(q.x,q.y);},heading=e.dir;
  // Follow a consistent hand on the boundary; at a blind end rotate around
  // the earthy cap before returning along the opposing surface.
  const hand=e.wallHand||1,side=(heading+hand+4)%4,back=(heading+2)%4;
  if(e.wallTurn>0)return null;
  const choices=[side,heading,(heading-hand+4)%4,back].filter(open);
  if(!choices.length)return null;
  let d=choices.find(i=>{const q=nextTile(e,i);return wallAt(grid,q.x,q.y,(i+hand+4)%4)!=null;})??choices[0];
  if(d===back&&choices.length===1){e.wall=heading;e.wallSweep=hand;e.wallTurn=.18;e.turnDir=back;e.nextWall=(back+hand+4)%4;return null;}
  if(e.webHunt>0){const target=toward(e,p);if(choices.includes(target)){const q=nextTile(e,target);if(wallAt(grid,q.x,q.y,(target+hand+4)%4)!=null&&target!==back)d=target;}}
  e.wall=wallAt(grid,e.gx,e.gy,(d+hand+4)%4)??e.wall;
  return d;
 }
 // Directed grounded navigation. Up needs an actual ladder; gravity
 // is compulsory over unsupported air. Large golems require headroom.
 function enemyAir(e,x,y){return grid.isEmpty(x,y)&&(!e.large||grid.isEmpty(x,y-1));}
 function enemySupport(x,y){return y===0||y>=ROWS-1||!grid.isEmpty(x,y+1)||hasLadder(x,y)||hasLadder(x,y+1);}
 function slimeStep(e,x,y,d){
  const q={x:x+DIRS[d].x,y:y+DIRS[d].y};
  if(!grid.isEmpty(q.x,q.y))return false;
  const here=burrowSlimeContact(grid,x,y,e.slimeContact),there=burrowSlimeContact(grid,q.x,q.y,here);
  if(here==null)return d===0; // only gravity when supporting terrain is removed
  if(there==null)return false;
  // Up/down on the same actual vertical wall, never on a ladder/background.
  if(d===2||d===0)return [1,3].some(side=>{const dx=side===1?-1:1;return !grid.isEmpty(x+dx,y)&&!grid.isEmpty(q.x+dx,q.y);})||d===0&&here!==0&&there===0;
  return here===0&&there===0||here!==there;
 }
 function slimeChoice(e){
  const contact=burrowSlimeContact(grid,e.gx,e.gy,e.slimeContact);e.slimeContact=contact;
  if(contact==null)return slimeStep(e,e.gx,e.gy,0)?0:null;
  const target=tileAt(p.x,p.y),queue=[{x:e.gx,y:e.gy,d:null}],seen=new Set([ladderKey(e.gx,e.gy)]);
  let best=queue[0],near=Math.abs(best.x-target.x)+Math.abs(best.y-target.y);
  for(let i=0;i<queue.length;i++){const at=queue[i],dist=Math.abs(at.x-target.x)+Math.abs(at.y-target.y);if(dist<near){near=dist;best=at;}if(dist===0)return at.d;
   for(const d of [1,3,2,0]){const x=at.x+DIRS[d].x,y=at.y+DIRS[d].y,key=ladderKey(x,y);if(!seen.has(key)&&slimeStep(e,at.x,at.y,d)){seen.add(key);queue.push({x,y,d:at.d??d});}}}
  if(best.d!=null)return best.d;
  const dirs=[e.dir,1,3,2,0].filter(d=>slimeStep(e,e.gx,e.gy,d));return dirs[0]??null;
 }
 function enemyStep(e,x,y,d){
  const q={x:x+DIRS[d].x,y:y+DIRS[d].y};
  if(!enemyAir(e,q.x,q.y))return false;
  if(!enemySupport(x,y))return d===0;
  if(d===2)return hasLadder(x,y)||hasLadder(q.x,q.y);
  if(d===0)return hasLadder(x,y)||hasLadder(q.x,q.y);
  return enemySupport(q.x,q.y);
 }
 function groundedPath(e,target){
  const q=[{x:e.gx,y:e.gy,d:null}],seen=new Set([ladderKey(e.gx,e.gy)]);
  for(let i=0;i<q.length;i++){const at=q[i];if(at.x===target.x&&at.y===target.y)return at.d;
   for(const d of [1,3,2,0]){const x=at.x+DIRS[d].x,y=at.y+DIRS[d].y,key=ladderKey(x,y);
    if(!seen.has(key)&&enemyStep(e,at.x,at.y,d)){seen.add(key);q.push({x,y,d:at.d??d});}}
  }return null;
 }
 function groundedChoice(e){
  if(!enemySupport(e.gx,e.gy))return enemyStep(e,e.gx,e.gy,0)?0:null;
  const target=tileAt(p.x,p.y);
  if(e.id!=='golem'||dist(e,p)<=3*T){const path=groundedPath(e,target);if(path!=null)return path;}
  const options=[1,3].filter(d=>enemyStep(e,e.gx,e.gy,d));
  if(options.length)return options.includes(e.dir)?e.dir:options[0];
  return null;
 }
 function tickGolemBreach(e,dt){
  if(e.id!=='golem'||e.remaining>0)return false;
  if(e.breach){
   if(!validBurrowBreach(grid,e,e.breach)){e.breach=null;return false;}
   e.breach.t=Math.max(0,e.breach.t-dt);e.dir=e.breach.dir;e.moving=false;
   const taps=Math.min(3,Math.floor((1.15-e.breach.t)*3/1.15));
   if(taps>(e.breach.taps||0)){e.breach.taps=taps;emit('burrow-tap');particle(e.breach.x*T+T/2,e.breach.y*T, '#c69a6c',3);}
   if(e.breach.t>0)return true;
   const {x,y}=e.breach;e.breach=null;
   grid.dig(x,y);grid.dig(x,y-1);pruneSlimeTrails();particle(x*T+T/2,y*T,'#c69a6c',12);emit('burrow-break');
   return true;
  }
  const target=tileAt(p.x,p.y),wall=burrowGolemWall(grid,e,{gx:target.x,gy:target.y});
  if(wall){e.breach={...wall,t:1.15,taps:0};e.dir=wall.dir;e.moving=false;emit('burrow-warning');return true;}
  return false;
 }
 function tickMageCast(e,dt){
  if(e.id!=='skeleton_wizard'||e.remaining>0)return false;
  if(e.mageCast){
   e.mageCast.t=Math.max(0,e.mageCast.t-dt);e.moving=false;
   if(e.mageCast.t>0)return true;
   const {dir}=e.mageCast;e.mageCast=null;e.attackCooldown=1.65;
   if(toward(e,p)===dir&&dist(e,p)<=60&&tunnelLine(grid,e,p)){takeHit(e);particle(p.x,p.y,'#ad92e8',7);}
   return true;
  }
  if(e.attackCooldown<=0&&dist(e,p)>13&&dist(e,p)<=60&&tunnelLine(grid,e,p)){
   e.dir=toward(e,p);e.mageCast={dir:e.dir,t:.65};e.moving=false;emit('burrow-warning');return true;
  }
  return false;
 }
 function playEnemy(e,dt){
  if(e.dead)return;
  e.webHunt=Math.max(0,(e.webHunt||0)-dt);e.rappelCd=Math.max(0,(e.rappelCd||0)-dt);e.rappel=Math.max(0,(e.rappel||0)-dt);if(e.rappelTargetY!=null&&e.remaining>0&&e.moveDir===0)e.rappel=Math.max(e.rappel,.10);
  rollSpiderWall(e,dt);
  if(e.id==='spider'&&e.wallTurn>0){e.wallTurn=Math.max(0,e.wallTurn-dt);if(e.wallTurn<=0){e.wall=e.nextWall;e.dir=e.turnDir;move(e,e.turnDir,grid,(x,y)=>grid.isEmpty(x,y));}return;}
  if(e.entering>0){e.entering=Math.max(0,e.entering-dt);return;}
  if(e.uid!==s.latched)e.pressure=Math.max(0,e.pressure-dt*.75);
  if(e.stun>0||e.uid===s.latched){e.stun=Math.max(0,e.stun-dt);return;}
  // Route failure, not an arbitrary elapsed lifespan, is the only reason a
  // real ghost may leave its cave. Every other species stays in open air.
  if(e.id!=='ghost'){e.phase=false;e.stuckTime=0;e.phaseEnteredDirt=false;}
  const targetTile=tileAt(p.x,p.y),connectionKey=grid.stateVersion+':'+e.gx+','+e.gy+':'+targetTile.x+','+targetTile.y;
  if(e.id==='ghost'&&e.connectionKey!==connectionKey){e.connectionKey=connectionKey;e.connectionOpen=sameCell(e,p)||tunnelPath(grid,e,p)!=null;}
  const connected=e.id==='ghost'?!!e.connectionOpen:true;
  e.attackCooldown=Math.max(0,(e.attackCooldown||0)-dt);
  if(tickGolemBreach(e,dt)||tickMageCast(e,dt))return;
  if(!e.phase&&e.attackWindup>0){
   e.attackWindup=Math.max(0,e.attackWindup-dt);
   // A player can see the wind-up and retreat or interrupt with the pump.
   if(e.attackWindup<=0){if(dist(e,p)<11.2&&e.pressure<.35&&tunnelLine(grid,e,p))takeHit(e);e.attackCooldown=.35;}
   return;
  }
  if(!e.phase){e.stuckTime=connected?0:(e.stuckTime||0)+dt;e.phaseClock=Math.max(0,BURROW_RULES.ghostStuckSeconds-e.stuckTime);}
  if(e.remaining>0){const flight=e.id==='bat'?1.12:e.id==='imp'?.87+.34*Math.max(0,Math.sin(s.time*3+e.uid)):e.id==='spider'?(e.webHunt>0?1.75:1.23):1;const falling=BURROW_GROUNDED.has(e.id)&&e.moveDir===0&&(e.id==='slime'?burrowSlimeContact(grid,e.gx,e.gy,e.slimeContact)==null:!hasLadder(e.gx,e.gy)&&!hasLadder(e.tx,e.ty));const landed=advance(e,falling?125:e.rappel>0?90:e.speed*(e.phase?.83:flight),dt);if(landed&&e.id==='spider'&&e.rappelTargetY==null){const side=(e.dir+(e.wallHand||1)+4)%4;e.wall=wallAt(grid,e.gx,e.gy,side)??e.wall;}if(landed){if(e.id==='slime')e.slimeContact=burrowSlimeContact(grid,e.gx,e.gy,e.slimeContact);leaveTrail(e);}}
  if(e.id==='ghost'&&!e.phase&&e.stuckTime>=BURROW_RULES.ghostStuckSeconds&&e.remaining===0&&!connected){
   e.phase=true;e.phaseEnteredDirt=false;e.phaseUntil=0;
  }
  if(e.phase&&e.remaining===0){
   if(grid.isDirt(e.gx,e.gy))e.phaseEnteredDirt=true;
   if(grid.isEmpty(e.gx,e.gy)&&(e.phaseEnteredDirt||sameCell(e,p)||tunnelPath(grid,e,p)!=null)){
    e.phase=false;e.phaseEnteredDirt=false;e.stuckTime=0;e.phaseClock=BURROW_RULES.ghostStuckSeconds;e.entering=.50;return;
   }
  }
  if(e.remaining===0){
   let d=null;
   if(e.phase){d=tunnelPath(grid,e,p,(x,y)=>valid(x,y)&&!grid.isRock(x,y));
    if(d==null){d=toward(e,p);const choices=[d,(d+1)%4,(d+3)%4,(d+2)%4];d=choices.find(j=>{const q=nextTile(e,j);return valid(q.x,q.y)&&!grid.isRock(q.x,q.y);})??null;}
    if(d!=null)move(e,d,grid,(x,y)=>!grid.isRock(x,y));
   }else{
    if(e.id==='spider'){
     if(e.rappelTargetY!=null){
      if(e.gy<e.rappelTargetY&&grid.isEmpty(e.gx,e.gy+1)){e.rappel=Math.max(.15,e.rappel||0);d=0;}
      else{e.rappelTargetY=null;e.rappel=0;e.wall=wallAt(grid,e.gx,e.gy,(e.dir+(e.wallHand||1)+4)%4)??e.wall;leaveTrail(e);}
     }
     if(d==null){const target=e.rappelCd<=0?burrowSpiderRappelTarget(grid,e,p,T):null;
      if(target!=null){leaveTrail(e);e.rappelTargetY=target;e.rappel=(target-e.gy)*T/90+.28;e.rappelCd=4.5;e.rappelAnchor=e.y;d=0;}
      else{leaveTrail(e);d=spiderChoice(e);}
     }
    }else if(e.id==='slime')d=slimeChoice(e);else if(BURROW_GROUNDED.has(e.id))d=groundedChoice(e);else{d=tunnelPath(grid,e,p);if(d==null&&!sameCell(e,p))d=patrol(grid,e,random);}
    if(d!=null)move(e,d,grid,(x,y)=>e.id==='slime'?slimeStep(e,e.gx,e.gy,d):BURROW_GROUNDED.has(e.id)?enemyStep(e,e.gx,e.gy,d):grid.isEmpty(x,y));
   }
  }
  if(!e.phase&&dist(e,p)<10.5&&e.pressure<.35&&e.attackCooldown<=0&&s.inv<=0&&tunnelLine(grid,e,p)){
   e.attackMax=e.id==='zombie'?.27:e.id==='golem'?.24:e.id==='spider'?.14:.18;
   e.attackWindup=e.attackMax;e.dir=toward(e,p);emit('burrow-warning');
  }
 }
 function stepRock(r,dt){
  if(r.mode==='gone')return;
  if(r.mode==='fixed'&&r.y+1<ROWS&&grid.isEmpty(r.x,r.y+1)){r.mode='warn';r.timer=.6;emit('burrow-rumble');return;}
  if(r.mode==='warn'){r.timer-=dt;if(r.timer<=0){r.mode='fall';r.vy=28;grid.removeRock(r.x,r.y);pruneSlimeTrails();s.rockDrops++;}return;}
  if(r.mode!=='fall')return;
  const prev=r.py;r.vy=Math.min(215,r.vy+380*dt);r.py+=r.vy*dt;
  const below=tileAt(r.px,r.py+7);
  for(let gy=Math.max(0,Math.floor((prev-7)/T));gy<=Math.min(ROWS-1,Math.floor((r.py+7)/T));gy++)if(ladders.delete(ladderKey(r.x,gy))){s.ladderCount=ladders.size;announce('LADDER BROKEN',1.05);particle(r.px,center(r.x,gy).y,'#d7ac78',10);}
  for(const e of foes)if(!e.dead&&!e.phase&&e.entering<=0&&Math.abs(e.x-r.px)<12&&e.y>=prev-11&&e.y<=r.py+11)dropFoe(e,true);
  if(Math.abs(p.x-r.px)<12&&p.y>=prev-11&&p.y<=r.py+11)takeHit();
  if(below.y>=ROWS||!grid.isEmpty(r.x,below.y)){
    r.mode='gone';emit('burrow-fall');particle(r.px,Math.min(ROWS*T-7,r.py),'#b9a297',16);
    if(s.rockDrops===2&&!s.bonus)s.bonus={x:11*T+8,y:5*T+8,t:10};
  }
 }
 function tickParticles(dt){
  for(let i=particles.length-1;i>=0;i--){const k=particles[i];k.t-=dt;k.x+=k.vx*dt;k.y+=k.vy*dt;k.vy+=35*dt;if(k.t<=0)particles.splice(i,1);}
 }
 function step(dt,input){
  if(s.intro){const skip=!!(input.action||input.fire||input.pump||input.secondary)||direction(input.x,input.y,p.dir)!=null;s.intro.age=Math.min(s.intro.duration,s.intro.age+dt);const age=s.intro.age;s.intro.phase=age<.55?'arrive':age<1.25?'setup':'ready';if(skip||age>=s.intro.duration){s.intro=null;if(s.campfire)s.campfire.lit=true;announce('CHOOSE WHERE TO DIG',1.4);}return;}
  s.time+=dt;s.levelTime+=dt;if(s.lootReveal&&(s.lootReveal.t-=dt)<=0)s.lootReveal=null;s.inv=Math.max(0,s.inv-dt);s.shockTime=Math.max(0,s.shockTime-dt);
  if(s.down){tickTrails(dt);tickParticles(dt);tickDown(dt);return;}
  if(p.entering>0)p.entering=Math.max(0,p.entering-dt);
  if(s.roundDelay>0){s.roundDelay=Math.max(0,s.roundDelay-dt);for(const e of foes)if(e.entering>0&&s.roundDelay<.38)e.entering=Math.max(0,e.entering-dt);return;}
  s.messageTime=Math.max(0,(s.messageTime||0)-dt);if(!s.messageTime)s.message='';
  s.streakTime=Math.max(0,(s.streakTime||0)-dt);if(!s.streakTime)s.streak=0;
  s.oreTimer=Math.max(0,(s.oreTimer||0)-dt);if(!s.oreTimer)s.oreChain=0;
  tickTrails(dt);if(s.campfire?.lit&&grid.isEmpty(s.campfire.x,1))s.campfire.lit=false;
  const loc=tileAt(p.x,p.y);p.webbed=trails.some(t=>t.kind==='web'&&t.x===loc.x&&t.y===loc.y);p.slick=trails.some(t=>t.kind==='slime'&&t.x===loc.x&&t.y===loc.y);p.slide=Math.max(0,(p.slide||0)-dt);
  if(p.webbed)for(const t of trails)if(t.kind==='web'&&t.x===loc.x&&t.y===loc.y){const e=foes.find(v=>v.uid===t.owner&&!v.dead);if(e)e.webHunt=2.8;}
  const requested=direction(input.x,input.y,p.dir);
  tool(input,requested,dt);
  if(p.remaining>0&&p.falling||p.remaining===0&&!supported(p)){pump(dt,input,requested);minerMove(requested,dt,input);}
  else if(!pump(dt,input,requested)){minerMove(requested,dt,input);}
  else p.mine=null;
  updateBurrowHose(hose,dt,p,s.beam,!!(input.action||input.fire||input.pump),grid,DIRS,burrowPumpRange(s.hoseLevel),T);
  if(s.latched==null)s.pressure=Math.max(0,s.pressure-dt*.85);
  for(const o of ore)if(!o.claimed&&grid.isEmpty(o.x,o.y)&&dist(p,center(o.x,o.y))<11){
   o.claimed=true;s.oreCount++;
   s.oreChain=s.oreTimer>0?Math.min(4,s.oreChain+1):1;s.oreTimer=8;
   const gain=(o.charge?300:250+50*s.wave)+(s.oreChain-1)*75;points(gain);
   announce((o.charge?'RARE GEODE':'ORE')+'  +'+gain,.95);emit('burrow-ore');
   for(let i=0;i<12;i++)particles.push({x:(o.x+.5)*T,y:(o.y+.5)*T,vx:Math.cos(i*Math.PI/6)*24,vy:Math.sin(i*Math.PI/6)*24,t:.5,c:STRATA[s.wave-1].mineral});
  }
  for(const o of embeddedLoot)if(!o.claimed&&grid.isEmpty(o.x,o.y)&&dist(p,center(o.x,o.y))<11)claimEmbedded(o);
  if(treasure&&!treasure.claimed&&grid.isEmpty(treasure.x,treasure.y)&&dist(p,center(treasure.x,treasure.y))<11){treasure.claimed=true;s.treasures++;points(treasure.value);announce(treasure.name+'  +'+treasure.value,1.8);emit('burrow-treasure');particle(p.x,p.y,'#ffe39a',18);}
  for(const e of foes){if(s.mode!=='playing'||s.down)break;playEnemy(e,dt);}
  if(s.down)return;
  for(const r of rocks)if(s.mode==='playing'&&!s.down)stepRock(r,dt);
  if(s.down)return;
  if(s.bonus){s.bonus.t-=dt;if(dist(s.bonus,p)<14){points(500);announce('ROCK BONUS  +500',1.25);emit('burrow-treasure');particle(p.x,p.y,'#f8d786',15);s.bonus=null;}else if(s.bonus.t<=0)s.bonus=null;}
  tickParticles(dt);
  if(s.mode==='playing'&&foes.every(e=>e.dead)){
   if(s.stageClear==null){
    // Safe salvage interval after the last enemy. A miner already near the
    // relic can finish excavating instead of instantly losing the opportunity.
    s.clearTime=s.levelTime;s.timeBonus=burrowTimeBonus(s.wave,s.clearTime).points;s.totalTimeBonus=(s.totalTimeBonus||0)+s.timeBonus;
    s.levelBonus=500+s.wave*150+s.timeBonus;
    points(s.levelBonus);s.stageClear=treasure?.claimed?1.6:BURROW_RULES.clearSeconds;announce('STRATUM CLEARED  +'+s.levelBonus,2);emit('burrow-clear');
   }else{
    s.stageClear=Math.max(0,s.stageClear-dt);
    if(s.stageClear<=0){
     if(s.wave>=BURROW_RULES.waves){announce('BURROW CLEARED',3);emit('burrow-win');mark('won');}
     else{s.wave++;buildWave();notify();}
    }
   }
  }
 }
 function getState(){return {mode:s.mode,score:s.score,highScore:best,lives:s.lives,wave:s.wave,totalWaves:BURROW_RULES.waves,time:s.time,level:s.wave,pressure:s.pressure,kills:s.kills,digs:s.digs,rockKills:s.rockKills,charges:s.charges,remaining:foes.filter(e=>!e.dead).length,message:s.message,stageName:STRATA[s.wave-1].name,oreCount:s.oreCount,ladders:ladders.size,miningTaps:s.miningTaps||0,treasures:s.treasures||0,lootCount:s.lootCount||0,pickLevel:s.pickLevel||0,hoseLevel:s.hoseLevel||0,pumpRange:burrowPumpRange(s.hoseLevel),intro:s.intro?{...s.intro}:null,campfire:s.campfire?{...s.campfire}:null,treasureFound:!!treasure?.claimed,downed:!!s.down,levelTime:s.levelTime,messageTime:s.messageTime,stageClear:s.stageClear,streak:s.streak,streakTime:s.streakTime,oreChain:s.oreChain,levelBonus:s.levelBonus,timeBonus:s.timeBonus,totalTimeBonus:s.totalTimeBonus,clearTime:s.clearTime};}
 function update(dt,input={}){if(disposed)return getState();dt=clamp(Number(dt)||0,0,.05);if(s.mode==='title'){attract+=dt;return getState();}if(s.mode!=='playing')return getState();
  const n=Math.max(1,Math.ceil(dt/(1/90)));for(let i=0;i<n&&s.mode==='playing';i++)step(dt/n,input);notify();return getState();
 }
 function paintTerrain(){
  if(!ctx)return;
  // The grid is logical collision/navigation only. A shared cutaway mask
  // paints open corridors as one connected region with bevelled corners,
  // shadow and soil edges; there are no per-square tunnel borders.
  if(!cache&&typeof document!=='undefined'){cache=document.createElement('canvas');cache.width=W;cache.height=ROWS*T;}
  const g=cache?.getContext('2d')||ctx,offset=cache?0:FY;
  if(cache&&cacheVersion===grid.stateVersion){ctx.drawImage(cache,0,FY);paintDig();return;}
  const mask=new Uint8Array(W*ROWS*T),fieldH=ROWS*T;
  const air=(x,y)=>x>=0&&x<W&&y>=0&&y<fieldH&&mask[x+y*W]===1;
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if(grid.isEmpty(x,y)){
   const n=grid.isEmpty(x,y-1),e=grid.isEmpty(x+1,y),w=grid.isEmpty(x-1,y),b=grid.isEmpty(x,y+1);
   for(let j=0;j<T;j++)for(let i=0;i<T;i++){
    if(y!==0&&((!n&&!w&&i+j<3)||(!n&&!e&&(T-1-i)+j<3)||(!b&&!w&&i+(T-1-j)<3)||(!b&&!e&&(T-1-i)+(T-1-j)<3)))continue;
    mask[(x*T+i)+(y*T+j)*W]=1;
   }
  }
  for(let y=0;y<fieldH;y++){
   const layer=Math.min(3,Math.floor(y/(3*T))),c=SOILS[s.wave-1][layer];
   let start=0,run=null;
   for(let x=0;x<W;x++){
    const open=air(x,y),h=(Math.imul(x+53,7919)^Math.imul(y+101,104729))>>>0;let color;
    if(y<T&&open){color=y>=13?(s.wave===4?'#d4e7e5':'#73945d'):y>=10?'#455b4b':s.wave===4?'#81aaba':'#48798b';if(air(x,T)&&y===15)color='#202b33';}
    else if(open){
     color='#29333a';if(!air(x,y-1)||!air(x-1,y))color='#1e2834';else if(!air(x,y+1)||!air(x+1,y))color='#171f29';else if(!air(x,y+2))color='#202b33';else if((h%131)===0)color='#384548';
    }else{
     color=c[0];if(y%(T*3)===0)color=c[1];else if((Math.imul(Math.floor(x/3)+13,2179)^Math.imul(Math.floor(y/2)+19,104729))%101===0)color=c[1];else if(h%91===0)color=c[2];
     if(air(x,y-1)||air(x-1,y))color=c[3];else if(air(x,y+1)||air(x+1,y))color=c[2];else if(air(x,y-2)||air(x-2,y))color=c[1];
    }
    if(color!==run){if(run!==null){g.fillStyle=run;g.fillRect(start,y+offset,x-start,1);}start=x;run=color;}
   }if(run!==null){g.fillStyle=run;g.fillRect(start,y+offset,W-start,1);}
  }
  // World-anchored roots and minerals remain within intact material, rather
  // than stitching repeated tile motifs across the edge of a tunnel.
  for(let y=1;y<ROWS;y++)for(let x=0;x<COLS;x++)if(grid.isDirt(x,y)){
   const a=x*T,b=y*T+offset,c=SOILS[s.wave-1][Math.min(3,Math.floor(y/3))];
   if(y<6&&(x+y*2)%9===0){polygon(g,[[a+10,b+3],[a+13,b+3],[a+10,b+7],[a+8,b+12],[a+6,b+12],[a+7,b+8]],c[2]);rect(g,a+10,b+4,1,3,c[3]);}
   else if(y>=5&&(x+y*3)%7===1){polygon(g,[[a+4,b+12],[a+5,b+5],[a+9,b+3],[a+10,b+7],[a+12,b+10],[a+8,b+12]],STRATA[s.wave-1].shade);rect(g,a+6,b+5,2,4,STRATA[s.wave-1].rock);}
   if((x+y*5)%7===0){rect(g,a+3,b+7,8,2,c[2]);rect(g,a+4,b+6,6,1,c[1]);}
  }
  paintSurface(g,offset);cacheVersion=grid.stateVersion;if(cache)ctx.drawImage(cache,0,FY);paintDig();
 }
 // Static surface dressing is baked with the terrain cache. Players walk
 // over an uninterrupted turf cap; recessed dark mouths below it invite Down.
 function paintSurface(g,offset){
  const snow=s.wave===4,colors=[['#42695a','#82a56a','#b1c67d'],['#665643','#9a8753','#c7b369'],['#47545e','#889c9e','#a9b9ad'],['#446877','#b8d7d6','#ecf3e1'],['#66484b','#a67d54','#d8a96a']][s.wave-1];
  rect(g,0,offset+13,W,2,snow?'#d4e7e5':'#73945d');
  const open=x=>valid(x,1)&&grid.isEmpty(x,1);
  for(let col=0;col<COLS;col++){
   const x=col*T;const hole=open(col);
   if(hole){
    rect(g,x,offset+15,T,1,'#17252e'); // contiguous, even when shafts meet
    if(!open(col-1)){rect(g,x,offset+14,3,2,colors[0]);rect(g,x,offset+13,2,1,colors[2]);}
    if(!open(col+1)){rect(g,x+T-3,offset+14,3,2,colors[0]);rect(g,x+T-2,offset+13,2,1,colors[2]);}
    continue;
   }
   const safe=!open(col-1)&&!open(col+1)&&Math.abs(col-11)>1;
   if(safe&&(col*7+s.wave*3)%6===0){
    const a=x+7,b=offset+12;
    rect(g,a,b-5,2,6,'#6c5142');rect(g,a,b-3,1,3,'#a78259');
    if((col+s.wave)%2===0||snow){
     rect(g,a,b-11,2,2,colors[2]);rect(g,a-1,b-9,4,2,colors[1]);rect(g,a-2,b-7,6,2,colors[1]);rect(g,a-3,b-5,8,2,colors[0]);rect(g,a-2,b-6,4,1,colors[2]);rect(g,a-1,b-9,2,1,colors[2]);
     if(snow){rect(g,a-1,b-8,3,1,'#e3ece0');rect(g,a-2,b-5,3,1,'#e3ece0');}
    }else{
     rect(g,a-2,b-10,5,2,colors[1]);rect(g,a-4,b-8,9,3,colors[0]);rect(g,a-3,b-9,7,3,colors[1]);rect(g,a-2,b-9,3,1,colors[2]);rect(g,a-1,b-5,4,1,colors[0]);
    }
   }
   for(let i=0;i<3;i++){const p=x+2+(i*5+col)%12;if((col+i+s.wave)%3===0)continue;rect(g,p,offset+12,1,2,colors[0]);rect(g,p+1,offset+11+(i%2),1,2,colors[2]);}
  }
 }
 function paintDig(){
  if(!p.mine)return;
  // Solid face remains until the strike, with a small chip at contact.
  const d=DIRS[p.mine.dir],a=center(p.gx,p.gy),x=a.x+d.x*8,y=a.y+d.y*8+FY,f=1-p.mine.t/p.mine.max;
  const taps=p.mine.taps||0,phase=(f*3)%1;
  if(grid.isDirt(p.mine.x,p.mine.y)){
   const tx=p.mine.x*T,ty=p.mine.y*T+FY;
   // Dynamic darkening overlays the unchanged cached soil texture. The
   // current target alone darkens and restores instantly when released.
   ctx.save();ctx.globalAlpha=.08+.44*clamp(f,0,1);rect(ctx,tx,ty,T,T,'#211a28');ctx.restore();
   const crack=(along,depth)=>({x:x+d.y*along+d.x*depth,y:y-d.x*along+d.y*depth});
   const crackLen=Math.max(1,Math.floor(f*9));
   for(let i=1;i<=crackLen;i++){const q=crack(i%3===0?1:0,i);rect(ctx,q.x,q.y,1,1,'#65483d');if(i>2&&i%3===0){const r=crack(-2,i);rect(ctx,r.x,r.y,2,1,'#795540');}}
  }
  if(phase>.72){rect(ctx,x-2,y-2,4,3,'#d09f67');rect(ctx,x+d.y*3,y-d.x*3,2,2,'#e9bf85');}
  for(let j=0;j<3;j++)rect(ctx,x+d.y*(j-1)*3-d.x*2,y-d.x*(j-1)*3-d.y*2,2,2,j<taps?'#f5d49a':'#805f48');
 }
 function drawActor(a,id,scale=1,alpha=1,action=null){
  ctx.save();ctx.globalAlpha=alpha;
  const frame=s.down&&(id==='hero'||a.uid===s.down.attacker)?(id==='hero'?0:Math.min(3,Math.floor(s.down.age/BURROW_DOWN_SECONDS*4))):id==='hero'&&p.mine?Math.min(3,Math.floor(((1-p.mine.t/p.mine.max)*3%1)*4)):Math.floor(s.time*9)%4,actionName=action||(a.moving?'walk':'idle');
  if(id!=='hero'&&!a.phase&&Number.isFinite(a.gx)&&Number.isFinite(a.gy)){
   ctx.beginPath();for(let yy=a.gy-2;yy<=a.gy+2;yy++)for(let xx=a.gx-2;xx<=a.gx+2;xx++)if(grid.isEmpty(xx,yy))ctx.rect(xx*T,yy*T+FY,T,T);ctx.clip();
  }
  // Motion direction (S/W/N/E) is independent of the player pump intent.
  // A climbing spider is rendered along its chosen tunnel surface; the
  // collision/target anchor remains the navigable centerline.
  const duration=BURROW_RULES.entranceSeconds,drop=a.entering>0?Math.min(12,Math.max(0,a.entering/duration)*12):0;
  let x=a.x,y=a.y+FY-drop,face=DIRS[a.dir].face;if(s.down&&a.uid===s.down.attacker){const d=DIRS[a.dir],lunge=Math.sin(Math.PI*clamp(s.down.age/.26,0,1))*3;x+=d.x*lunge;y+=d.y*lunge;}if(id==='bat')y+=Math.sin(s.time*8+a.uid)*2.4-2;else if(id==='imp')y+=Math.sin(s.time*3+a.uid)*1.5-1;
  if(id==='spider'&&a.wall!=null){drawBurrowSpider(ctx,a,x,y,scale,s.time,{grid,cellSize:T,yOffset:FY,frozen:a.uid===s.latched});ctx.restore();return;}
  const feet=y+(id==='spider'?4:7);
  if(!drawArcadeSprite(ctx,atlas,{id,x,y:feet,direction:face,action:actionName,frame,scale}))fallbackActor(ctx,id,x,y,a.dir,frame,scale);
  ctx.restore();
  if(drop>0&&drop<3){rect(ctx,a.x-6,a.y+FY+6,2,1,'#c4b397');rect(ctx,a.x+5,a.y+FY+6,2,1,'#c4b397');}
 }
 function scene(){
  paintTerrain();
  for(const t of trails){const a=center(t.x,t.y),y=a.y+FY+6;ctx.globalAlpha=Math.min(1,t.t);if(t.kind==='web'){drawBurrowWallSilk(ctx,a.x,a.y+FY,t.wall??0);}else{rect(ctx,a.x-7,y,15,2,'#477b57');rect(ctx,a.x-5,y-1,10,1,'#9ed486');}ctx.globalAlpha=1;}
  for(const key of ladders){const [gx,gy]=key.split(',').map(Number);drawBurrowLadder(ctx,gx*T+3,gy*T+FY,T,!ladders.has(gx+','+(gy-1)),!ladders.has(gx+','+(gy+1)));}
  if(treasure&&!treasure.claimed){const {x,y}=center(treasure.x,treasure.y),cy=y+FY;if(grid.isEmpty(treasure.x,treasure.y)){rect(ctx,x-7,cy-5,14,10,'#593525');rect(ctx,x-6,cy-4,12,8,'#b27b42');rect(ctx,x-6,cy-4,12,2,'#f3d47c');rect(ctx,x-1,cy-1,3,3,'#ffec9a');}else{rect(ctx,x-3,cy-2,6,4,'#b98c4d');rect(ctx,x-2,cy-3,3,2,'#fae099');}}
  for(const o of ore)if(!o.claimed){
   const {x,y}=center(o.x,o.y),b=y+FY,col=STRATA[s.wave-1].mineral,exposed=grid.isEmpty(o.x,o.y);
   if(exposed){polygon(ctx,[[x-5,b-1],[x-3,b-5],[x+3,b-5],[x+5,b-1],[x,b+5]],'#344853');polygon(ctx,[[x-4,b-1],[x-2,b-4],[x+3,b-4],[x+4,b-1],[x,b+4]],o.charge?'#8fe6c4':col);rect(ctx,x-2,b-3,2,2,'#fff4de');}
   else{rect(ctx,x-4,b+1,8,2,STRATA[s.wave-1].shade);rect(ctx,x-2,b-2,4,4,col);rect(ctx,x-2,b-3,2,1,'#fff6cc');}
  }
  for(const r of rocks)if(r.mode!=='gone'){const blink=r.mode==='warn'&&Math.floor(r.timer*12)%2===0;rockDraw(ctx,r.px,r.py+FY,blink);if(r.mode==='warn'){pxText(ctx,'!',r.px,r.py+FY-17,'#ffe39a',11,'center');}}
  if(s.bonus){const {x,y}=s.bonus;polygon(ctx,[[x,y+FY-8],[x+6,y+FY-2],[x,y+FY+8],[x-6,y+FY-2]],'#ffd278');rect(ctx,x-1,y+FY-5,2,4,'#fff5cf');}
  for(const e of foes)if(!e.dead){
   if(e.id==='spider'&&e.rappel>0&&Number.isFinite(e.rappelAnchor)){rect(ctx,e.x,e.rappelAnchor+FY-5,1,Math.max(1,e.y-e.rappelAnchor+4),'#d8e3dc');}const a=e.phase?.45:1,scale=(e.id==='spider'?1.06:.84)+e.pressure*.58,strike=s.down?.attacker===e.uid;drawActor(strike?{...e,dir:toward(e,p)}:e,e.id,scale,a,strike?'attack':null);
   if(e.pressure>.02){rect(ctx,e.x-9,e.y+FY-13,18,3,'#201b2b');rect(ctx,e.x-8,e.y+FY-12,16*e.pressure,1,'#f9d382');}
   if(e.phase){rect(ctx,e.x-3,e.y+FY-1,2,2,'#d3eee6');rect(ctx,e.x+2,e.y+FY-1,2,2,'#d3eee6');}
  }
  if(s.shockTime>.05){const rad=57*(1-s.shockTime/.75);ctx.strokeStyle='#e0c26c';ctx.globalAlpha=s.shockTime/.75;ctx.beginPath();ctx.arc(p.x,p.y+FY,rad,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;}
  if(s.inv>0){const x=p.x,y=p.y+FY;rect(ctx,x-8,y-7,2,1,'#87bdb3');rect(ctx,x+7,y+6,2,1,'#cde4cd');}
  if(s.down){
   const fall=burrowFallPose(s.down);
   ctx.save();ctx.translate(s.down.x+fall.dx,s.down.y+FY+fall.dy);ctx.rotate(fall.angle);
   drawActor({...p,x:0,y:-FY,moving:false,entering:0},'hero',.9,1,'idle');ctx.restore();
   if(s.down.age<.34)pxText(ctx,'OOF!',s.down.x+fall.dx,s.down.y+FY-20+fall.dy,'#ffd5a4',9,'center');
  }else drawActor(p,'hero',.9,s.inv>0&&Math.floor(s.time*10)%2===0?.77:1,s.beam||p.mine||hose.length>2&&!p.moving?'attack':null);
  if(p.mine){const d=DIRS[p.mine.dir],f=((1-p.mine.t/p.mine.max)*3)%1,x=p.x+d.x*(5+4*f),y=p.y+FY+d.y*(5+4*f),dx=d.y,dy=-d.x;for(let j=0;j<5;j++)rect(ctx,x-d.x*j,y-d.y*j,1,1,'#aa7651');for(let j=-2;j<=2;j++)rect(ctx,x+dx*j,y+dy*j,2,1,'#d9e7d9');}

  if(hose.length>2&&!s.down){
   ctx.save();ctx.beginPath();const q=tileAt(p.x,p.y);
   for(let yy=q.y-4;yy<=q.y+4;yy++)for(let xx=q.x-4;xx<=q.x+4;xx++)if(grid.isEmpty(xx,yy))ctx.rect(xx*T,yy*T+FY,T,T);
   ctx.clip();drawBurrowHose(ctx,p,hose,DIRS,FY);ctx.restore();
  }
  for(const k of particles)rect(ctx,k.x,k.y+FY,2,2,k.c);
  if(s.roundDelay>0&&s.mode==='playing'){rect(ctx,112,89,160,32,'#161f2ce8');pxText(ctx,s.message,192,98,'#f3d18e',11,'center');}
 }
 function hud(){
  rect(ctx,0,0,W,FY,s.wave===4?'#6e9cad':'#315b72');rect(ctx,0,12,W,FY-12,s.wave===4?'#81aaba':'#48798b');
  pxText(ctx,'SCORE '+String(s.score).padStart(6,'0'),7,5,'#ffdfa1',10);
  pxText(ctx,'BEST '+String(best).padStart(6,'0'),134,5,'#9cd9c7',9);
  pxText(ctx,STRATA[s.wave-1].name+' '+s.wave+'/5',251,5,'#e3bd86',8);
  for(let i=0;i<s.lives;i++){rect(ctx,341+i*10,7,8,7,'#d77f79');rect(ctx,343+i*10,5,4,2,'#f1b59a');rect(ctx,343+i*10,13,4,2,'#bb5b60');}
  rect(ctx,0,198,W,18,'#17262e');rect(ctx,0,198,W,1,'#956d58');
  pxText(ctx,'A PUMP',8,203,'#9ce7c4',9);pxText(ctx,'X LADDER',78,203,'#f0d591',9);pxText(ctx,'FOES '+foes.filter(e=>!e.dead).length,184,203,'#f2b38e',9);
  if(s.latched!=null){rect(ctx,275,201,101,12,'#33444d');rect(ctx,277,203,Math.round(97*s.pressure),8,'#7fb7a0');pxText(ctx,'PRESSURE',326,203,'#f8e5b4',8,'center');}
  else pxText(ctx,'TREASURE '+(treasure?.claimed?'YES':'?'),274,203,'#f2d29c',8);
 }
 function card(title,subtitle,foot){rect(ctx,30,48,324,120,'#102630ee');rect(ctx,30,48,324,2,'#bb805f');rect(ctx,30,166,324,2,'#5b4857');pxText(ctx,'FELIX’S ARCADE  /  TABLE 04',192,56,'#b7e0cd',10,'center');pxText(ctx,title,192,76,'#ffeeab',21,'center');pxText(ctx,subtitle,192,106,'#eed1a1',11,'center');pxText(ctx,foot,192,140,Math.floor(attract*2)%2?'#b6dfcf':'#f3e2b4',10,'center');}
 function draw(){if(disposed||!ctx)return;art.draw({state:s,player:p,foes,rocks,ore,ladders,dens,treasure,embeddedLoot,trails,particles,hose,atlas,grid,attract,best});}
 function exportSave(){return JSON.parse(JSON.stringify({version:1,game:'burrow-blitz',state:s,best,rng:random.state(),player:p,foes,rocks,ore,ladders:[...ladders],dens,treasure,embeddedLoot,trails,tiles:grid.tiles}));}
 function importSave(v){
  const num=(o,ks)=>o&&ks.every(k=>Number.isFinite(o[k]));
  const actor=o=>num(o,['gx','gy','x','y','tx','ty','remaining','dir'])&&[o.gx,o.gy,o.tx,o.ty].every(Number.isInteger)&&valid(o.gx,o.gy)&&valid(o.tx,o.ty)&&o.x>=0&&o.x<=W&&o.y>=0&&o.y<=ROWS*T&&Number.isInteger(o.dir)&&o.dir>=0&&o.dir<4&&o.remaining>=0&&o.remaining<=T;
  if(disposed||!v||v.version!==1||v.game!=='burrow-blitz'||!num(v,['best','rng'])||!num(v.state,['wave','score','lives','time','levelTime','pressure','charges','shockTime','inv','roundDelay','kills','rockKills','digs','rockDrops','oreCount'])||!['playing','paused','won','lost'].includes(v.state.mode)||!Number.isInteger(v.state.wave)||v.state.wave<1||v.state.wave>BURROW_RULES.waves||v.state.lives<0||v.state.lives>BURROW_RULES.lives||v.state.charges<0||v.state.charges>3||!validBurrowDown(v.state.down,v.state.lives)||(v.state.bonus!==null&&!num(v.state.bonus,['x','y','t']))||!actor(v.player)||!Array.isArray(v.tiles)||v.tiles.length!==ROWS||!v.tiles.every(row=>Array.isArray(row)&&row.length===COLS&&row.every(n=>[AIR,DIRT,ROCK].includes(n)))||!Array.isArray(v.foes)||v.foes.length>BURROW_MAX_FOES||!v.foes.every(e=>actor(e)&&num(e,['uid','pressure','phaseClock','phaseUntil','stun','aiTimer','speed'])&&['slime','spider','ghost','bat','imp','skeleton','skeleton_wizard','zombie','golem'].includes(e.id))||!Array.isArray(v.rocks)||v.rocks.length>BURROW_MAX_ROCKS||!v.rocks.every(r=>num(r,['x','y','px','py','timer','vy'])&&valid(r.x,r.y)&&['fixed','warn','fall','gone'].includes(r.mode))||!Array.isArray(v.ore)||v.ore.length>4||!v.ore.every(o=>o&&valid(o.x,o.y)&&Number.isInteger(o.x)&&Number.isInteger(o.y)))return false;
  const cp=JSON.parse(JSON.stringify(v));
  if(cp.state.down&&(cp.state.down.x!==cp.player.x||cp.state.down.y!==cp.player.y||cp.state.down.attacker!==null&&!cp.foes.some(e=>e.uid===cp.state.down.attacker)))return false;
  if(cp.ladders!==undefined&&(!Array.isArray(cp.ladders)||cp.ladders.length>COLS*ROWS||new Set(cp.ladders).size!==cp.ladders.length||cp.ladders.some(k=>typeof k!=='string'||!/^\d+,\d+$/.test(k)||!valid(...k.split(',').map(Number))||cp.tiles[Number(k.split(',')[1])][Number(k.split(',')[0])]!==AIR)))return false;
  if(cp.trails!==undefined&&(!Array.isArray(cp.trails)||cp.trails.length>72||cp.trails.some(t=>!valid(t.x,t.y)||!['web','slime'].includes(t.kind)||!Number.isFinite(t.owner)||!Number.isFinite(t.t)||t.t<=0||t.t>5.5||(t.wall!==undefined&&(!Number.isInteger(t.wall)||t.wall<0||t.wall>3)))))return false;
  if(cp.treasure!==undefined&&cp.treasure!==null&&(!valid(cp.treasure.x,cp.treasure.y)||typeof cp.treasure.claimed!=='boolean'||typeof cp.treasure.name!=='string'||!Number.isFinite(cp.treasure.value)))return false;
  const integer=(n,max,min=0)=>Number.isInteger(n)&&n>=min&&n<=max;
  if(cp.state.pickLevel!=null&&!integer(cp.state.pickLevel,1)||cp.state.hoseLevel!=null&&!integer(cp.state.hoseLevel,2)||cp.state.lootCount!=null&&!integer(cp.state.lootCount,15)||cp.state.lootSeed!=null&&!integer(cp.state.lootSeed,0xffffffff))return false;
  if(cp.state.intro!=null&&(!num(cp.state.intro,['age','duration'])||cp.state.intro.duration!==INTRO_SECONDS||cp.state.intro.age<0||cp.state.intro.age>INTRO_SECONDS||!['arrive','setup','ready'].includes(cp.state.intro.phase)||cp.state.wave<1||cp.player.gy!==0||cp.player.remaining>0||!cp.state.campfire||cp.state.campfire.lit!==false))return false;
  if(cp.state.campfire!=null&&(!integer(cp.state.campfire.x,COLS-1)||cp.state.campfire.y!==0||typeof cp.state.campfire.lit!=='boolean'))return false;
  if(cp.embeddedLoot!==undefined&&(!Array.isArray(cp.embeddedLoot)||cp.embeddedLoot.length>MAX_EMBEDDED||new Set(cp.embeddedLoot.map(o=>o?.id)).size!==cp.embeddedLoot.length||new Set(cp.embeddedLoot.map(o=>o?.x+','+o?.y)).size!==cp.embeddedLoot.length||cp.embeddedLoot.some(o=>!o||!Number.isInteger(o.x)||!Number.isInteger(o.y)||!valid(o.x,o.y)||o.y===0||!Object.hasOwn(BURROW_EMBEDDED_LOOT,o.kind)||typeof o.id!=='string'||o.id.length>40||typeof o.claimed!=='boolean')))return false;
  if(cp.player.mine&&(!valid(cp.player.mine.x,cp.player.mine.y)||![0,1,2,3].includes(cp.player.mine.dir)||!Number.isFinite(cp.player.mine.t)||cp.player.mine.t<0||!Number.isFinite(cp.player.mine.max??1)||cp.player.mine.max<=0||cp.player.mine.max>4/3+.00001||cp.player.mine.t>(cp.player.mine.max??1)||cp.player.mine.hits!=null&&!integer(cp.player.mine.hits,4,2)))return false;
  s=cp.state;p=cp.player;foes=cp.foes;
  s.messageTime=clamp(Number(s.messageTime)||0,0,3);s.streak=clamp(Number(s.streak)||0,0,3);s.streakTime=clamp(Number(s.streakTime)||0,0,BURROW_RULES.streakSeconds);s.stageClear=s.stageClear==null?null:clamp(Number(s.stageClear)||0,0,BURROW_RULES.clearSeconds);
  s.lootReveal=null;s.pickLevel=cp.state.pickLevel??0;s.hoseLevel=cp.state.hoseLevel??0;s.lootCount=cp.state.lootCount??0;s.lootSeed=cp.state.lootSeed??(cp.rng>>>0);s.intro=cp.state.intro??null;s.campfire=cp.state.campfire??null;embeddedLoot=(cp.embeddedLoot||[]).map(o=>({...o,...BURROW_EMBEDDED_LOOT[o.kind]}));
  s.pumpHeld=false;s.webRelease=0;s.oreChain=clamp(Number(s.oreChain)||0,0,4);s.oreTimer=clamp(Number(s.oreTimer)||0,0,8);s.levelBonus=Math.max(0,Number(s.levelBonus)||0);s.timeBonus=Math.max(0,Number(s.timeBonus)||0);s.totalTimeBonus=Math.max(s.timeBonus,Number(s.totalTimeBonus)||0);s.clearTime=Number.isFinite(s.clearTime)?Math.max(0,s.clearTime):null;
  p.bufferedDirection=null;p.bufferedTime=0;
  for(const e of foes){e.attackWindup=clamp(Number(e.attackWindup)||0,0,.27);e.attackMax=clamp(Number(e.attackMax)||0,0,.27);e.attackCooldown=clamp(Number(e.attackCooldown)||0,0,.35);delete e.connectionKey;delete e.connectionOpen;}rocks=cp.rocks;ore=cp.ore;dens=Array.isArray(cp.dens)?cp.dens.filter(d=>d&&Number.isInteger(d.left)&&Number.isInteger(d.right)&&Number.isInteger(d.y)&&valid(d.left,d.y)&&valid(d.right,d.y)&&d.left<=d.right).slice(0,8):[];ladders=new Set(cp.ladders||[]);treasure=cp.treasure??null;trails=cp.trails||[];s.treasures=s.treasures||0;s.ladderCount=ladders.size;s.miningTaps=Number.isFinite(s.miningTaps)?Math.max(0,s.miningTaps|0):0;s.buildClock=0;if(p.mine){p.mine.max=p.mine.max??1;p.mine.hits=p.mine.hits??3;p.mine.taps=clamp(Number(p.mine.taps)||0,0,p.mine.hits);}
  // Migrate older v1 saves safely: legacy non-ghosts may have been saved in
  // dirt during the old global phase timer. Return them to the nearest open
  // cell; never retain an illegal in-solid trajectory or consume progress.
  const air=(x,y)=>cp.tiles[y]?.[x]===AIR;
  const normalizeMotion=a=>{const dx=a.tx-a.gx,dy=a.ty-a.gy;a.moveDir=a.remaining>0?(Math.abs(dx)>Math.abs(dy)?(dx<0?1:3):(dy<0?2:0)):a.dir;};normalizeMotion(p);if(p.remaining>0&&cp.tiles[p.ty]?.[p.tx]===DIRT){Object.assign(p,node(p.gx,p.gy,p.dir));p.mine=null;}
  const restoredGrid=new BurrowGrid();restoredGrid.tiles=cp.tiles;
  for(const e of foes){normalizeMotion(e);e.large=e.id==='golem'&&e.large===true;if(!validBurrowBreach(restoredGrid,e,e.breach)||e.breach.t<=0||e.breach.t>1.15)e.breach=null;else e.breach.taps=clamp(Number(e.breach.taps)||0,0,3);e.mageCast=null;
   if(e.id==='slime'&&e.remaining>0&&e.moveDir===2&&![1,3].some(side=>{const dx=side===1?-1:1;return !air(e.gx+dx,e.gy)&&!air(e.tx+dx,e.ty);})||e.id!=='slime'&&BURROW_GROUNDED.has(e.id)&&e.remaining>0&&e.moveDir===2&&!hasLadder(e.gx,e.gy)&&!hasLadder(e.tx,e.ty))Object.assign(e,node(e.gx,e.gy,e.dir));e.entering=0;e.slimeContact=e.id==='slime'?burrowSlimeContact(restoredGrid,e.gx,e.gy,e.slimeContact):0;if(e.id==='zombie')e.speed=(16+s.wave*2.2+(e.uid%3)*1.4)*.52;e.stuckTime=Number.isFinite(e.stuckTime)?Math.max(0,e.stuckTime):0;e.wall=Number.isInteger(e.wall)&&e.wall>=0&&e.wall<4?e.wall:0;e.phaseEnteredDirt=!!e.phaseEnteredDirt;
   if(e.id!=='ghost'){e.phase=false;e.phaseEnteredDirt=false;e.stuckTime=0;if(!air(e.gx,e.gy)||e.remaining>0&&!air(e.tx,e.ty)){
    let bestCell=null,nearest=Infinity;for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if(air(x,y)){const d=Math.abs(x-e.gx)+Math.abs(y-e.gy);if(d<nearest){nearest=d;bestCell={x,y};}}
    if(bestCell)Object.assign(e,node(bestCell.x,bestCell.y,e.dir),{entering:0});
   }}else if(e.phase&&!air(e.gx,e.gy))e.phaseEnteredDirt=true;
  }p.entering=Number.isFinite(p.entering)?clamp(p.entering,0,1):0;
  s.highScore=best=Math.max(best,cp.best,s.score);s.latched=null;s.beam=null;s.down??=null;resetBurrowHose(hose);s.toolHeld=false;random=rng(cp.rng);grid=restoredGrid;if(cp.treasure===undefined)treasure=makeTreasure(s.wave);grid.stateVersion++;cacheVersion=-1;particles=[];pruneSlimeTrails();particles=[];notify();return true;
 }
 function inspect(){return {state:getState(),player:{...p},enemies:foes.filter(e=>!e.dead).map(e=>({...e})),rocks:rocks.map(r=>({...r})),tiles:grid.tiles.map(row=>row.slice()),ore:ore.map(o=>({...o})),ladders:[...ladders],dens:dens.map(d=>({...d})),treasure:treasure?{...treasure}:null,embeddedLoot:embeddedLoot.map(o=>({...o})),particles:particles.map(o=>({...o})),trails:trails.map(t=>({...t})),beam:s.beam?{...s.beam}:null,hose:{...hose},down:s.down?{...s.down}:null,latched:s.latched,inv:s.inv,roundDelay:s.roundDelay,assetReady:!!atlas,disposed};}
 function dispose(){disposed=true;particles=[];cache=null;art.dispose();}
 return Object.freeze({getState,update,draw,start,restart,continueRun,setPaused,dispose,inspect,assetsReady,exportSave,importSave});
}
