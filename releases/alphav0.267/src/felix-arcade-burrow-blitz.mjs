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
export const BURROW_WIDTH=384,BURROW_HEIGHT=216;
export const BURROW_RULES=Object.freeze({cols:24,rows:11,tile:16,fieldY:22,waves:5,lives:3,pumpRange:52,pumpSeconds:.64});
const W=BURROW_WIDTH,H=BURROW_HEIGHT,T=BURROW_RULES.tile,ROWS=BURROW_RULES.rows,COLS=BURROW_RULES.cols,FY=BURROW_RULES.fieldY;
const AIR=0,DIRT=1,ROCK=2;const DIRS=[{x:0,y:1,face:0},{x:-1,y:0,face:2},{x:0,y:-1,face:4},{x:1,y:0,face:6}];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),rnd=x=>Math.round(x),valid=(x,y)=>x>=0&&x<COLS&&y>=0&&y<ROWS;
const center=(x,y)=>({x:(x+.5)*T,y:(y+.5)*T});
const tileAt=(x,y)=>({x:Math.floor(x/T),y:Math.floor(y/T)});
function rng(seed){let n=(Number(seed)||1)>>>0;return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);}
function direction(x,y,prev=0){x=Number(x)||0;y=Number(y)||0;return Math.max(Math.abs(x),Math.abs(y))<.16?null:Math.abs(x)>Math.abs(y)?x<0?1:3:y<0?2:0;}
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
function node(x,y,dir=0){return {gx:x,gy:y,x:(x+.5)*T,y:(y+.5)*T,tx:x,ty:y,remaining:0,dir,moving:false};}
function nextTile(a,d){return {x:a.gx+DIRS[d].x,y:a.gy+DIRS[d].y};}
function move(a,d,grid,allowed){if(a.remaining>0)return false;const q=nextTile(a,d);a.dir=d;if(!valid(q.x,q.y)||!allowed(q.x,q.y))return false;
 a.tx=q.x;a.ty=q.y;a.remaining=T;a.moving=true;return true;
}
function advance(a,speed,dt){const d=DIRS[a.dir];if(a.remaining<=0){a.moving=false;return false;}
 const delta=Math.min(a.remaining,speed*dt);a.x+=d.x*delta;a.y+=d.y*delta;a.remaining-=delta;a.moving=true;
 if(a.remaining<=.001){a.gx=a.tx;a.gy=a.ty;Object.assign(a,center(a.gx,a.gy));a.remaining=0;return true;}return false;
}
function tunnelLine(grid,a,b){const ax=tileAt(a.x,a.y),bx=tileAt(b.x,b.y);if(ax.x!==bx.x&&ax.y!==bx.y)return false;
 if(ax.x===bx.x){for(let y=Math.min(ax.y,bx.y);y<=Math.max(ax.y,bx.y);y++)if(!grid.isEmpty(ax.x,y))return false;}
 else for(let x=Math.min(ax.x,bx.x);x<=Math.max(ax.x,bx.x);x++)if(!grid.isEmpty(x,ax.y))return false;
 return true;
}
function toward(a,b){const dx=b.x-a.x,dy=b.y-a.y;return Math.abs(dx)>Math.abs(dy)?dx<0?1:3:dy<0?2:0;}
function tunnelPath(grid,a,b){
 if(!grid.isEmpty(a.gx,a.gy))return null;const target=tileAt(b.x,b.y);if(!grid.isEmpty(target.x,target.y))return null;
 const queue=[{x:a.gx,y:a.gy,first:null}],seen=new Uint8Array(COLS*ROWS);seen[a.gx+a.gy*COLS]=1;
 for(let i=0;i<queue.length;i++){const q=queue[i];if(q.x===target.x&&q.y===target.y)return q.first;
  for(let d=0;d<4;d++){const x=q.x+DIRS[d].x,y=q.y+DIRS[d].y;if(!grid.isEmpty(x,y)||seen[x+y*COLS])continue;seen[x+y*COLS]=1;queue.push({x,y,first:q.first??d});}
 }return null;
}
function pxText(ctx,str,x,y,color='#f9e0a2',size=10,align='left'){
 ctx.textAlign=align;ctx.textBaseline='top';ctx.font='bold '+size+'px monospace';ctx.fillStyle='#101923';ctx.fillText(String(str),rnd(x)+1,rnd(y)+1);ctx.fillStyle=color;ctx.fillText(String(str),rnd(x),rnd(y));
}
function rect(ctx,x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(rnd(x),rnd(y),rnd(w),rnd(h));}
function polygon(ctx,p,color){ctx.fillStyle=color;ctx.beginPath();for(let i=0;i<p.length;i++){const [x,y]=p[i];i?ctx.lineTo(rnd(x),rnd(y)):ctx.moveTo(rnd(x),rnd(y));}ctx.closePath();ctx.fill();}
const COLORS=[['#967353','#ba8a5b','#6b4a3d','#d39c66'],['#a05e43','#be7748','#73463b','#d38d51'],['#804c48','#a6634e','#593947','#bb7954'],['#5b4960','#766071','#41384d','#94717c']];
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
export function createBurrowBlitzGame({canvas,seed=0x1979,highScore=0,onStateChange,assets}={}){
 const ctx=canvas?.getContext?.('2d')||null;
 if(canvas){canvas.width=W;canvas.height=H;if(ctx)ctx.imageSmoothingEnabled=false;}
 let atlas=assets?.atlas||null,disposed=false;const assetsReady=atlas||!canvas?Promise.resolve(atlas):loadArcadeSpriteAtlas().then(a=>{if(!disposed)atlas=a;return a;}).catch(()=>null);
 let best=Math.max(0,Math.floor(Number(highScore)||0)),random=rng(seed),grid=new BurrowGrid(),s,p,foes=[],rocks=[],particles=[],attract=0,cache=null,cacheVersion=-1;
 function notify(){onStateChange?.(getState());}
 const mark=(mode)=>{s.mode=mode;notify();};
 function createState(){return {mode:'title',score:0,highScore:best,lives:BURROW_RULES.lives,wave:1,totalWaves:BURROW_RULES.waves,time:0,levelTime:0,pressure:0,latched:null,beam:null,charges:2,shockTime:0,inv:1.2,roundDelay:0,message:'',kills:0,rockKills:0,digs:0,toolHeld:false,bonus:null,rockDrops:0,pausedFrom:'playing'};}
 s=createState();p=node(11,1);
 function points(n){s.score+=n;best=Math.max(best,s.score);s.highScore=best;}
 function particle(x,y,color,n=8){for(let i=0;i<n;i++){let a=random()*Math.PI*2,m=12+random()*35;particles.push({x,y,vx:Math.cos(a)*m,vy:Math.sin(a)*m,t:.35+random()*.25,c:color});}if(particles.length>64)particles.splice(0,particles.length-64);}
 function dig(x,y){if(grid.dig(x,y)){s.digs++;points(10);particle((x+.5)*T,(y+.5)*T,COLORS[Math.min(3,Math.floor(y/3))][1],4);return true;}return false;}
 function buildWave(){
  grid=new BurrowGrid();cacheVersion=-1;foes=[];rocks=[];particles=[];s.levelTime=0;s.latched=null;s.beam=null;s.pressure=0;s.charges=2;s.shockTime=0;s.inv=1.25;s.roundDelay=.8;s.message='STRATUM '+s.wave;s.rockDrops=0;s.bonus=null;
  p=node(11,1,0);grid.clearVerticalTunnel(11,0,5);grid.clearHorizontalTunnel(8,15,5);
  const slots=[{x:4,y:3},{x:19,y:3},{x:4,y:8},{x:18,y:8},{x:10,y:9},{x:21,y:6},{x:2,y:6},{x:14,y:2},{x:7,y:7}];
  const number=2+s.wave;const types=['slime','spider','ghost','bat','imp','skeleton','golem'];
  for(let i=0;i<number;i++){
    const a=slots[i];grid.clearHorizontalTunnel(Math.max(1,a.x-2),Math.min(COLS-2,a.x+2),a.y);
    if(i%2===s.wave%2)grid.clearVerticalTunnel(a.x,a.y,a.y+1);
    foes.push({...node(a.x,a.y,(i+1)%4),uid:i,id:types[(i+s.wave-1)%types.length],pressure:0,phase:false,phaseClock:1.8+random()*2.8,phaseUntil:0,stun:0,dead:false,aiTimer:0,speed:16+s.wave*2.2+(i%3)*1.4});
  }
  const stones=[{x:7,y:2+s.wave%2},{x:15,y:3},{x:21,y:5},{x:3,y:6}];
  for(const a of stones.slice(0,2+Math.min(2,s.wave-1))){if(grid.isDirt(a.x,a.y)){grid.placeRock(a.x,a.y);rocks.push({...a,px:(a.x+.5)*T,py:(a.y+.5)*T,mode:'fixed',timer:0,vy:0});}}
 }
 function start(){if(disposed)return false;random=rng(seed);s=createState();s.mode='playing';buildWave();notify();return true;}
 function restart(){return start();}
 function setPaused(value){if(disposed||!['playing','paused'].includes(s.mode))return false;if(value&&s.mode==='playing'){s.pausedFrom=s.mode;s.beam=null;s.latched=null;mark('paused');return true;}if(!value&&s.mode==='paused'){mark('playing');return true;}return false;}
 function actorTarget(e){const q=DIRS[p.dir],dx=e.x-p.x,dy=e.y-p.y,front=dx*q.x+dy*q.y,cross=Math.abs(dx*q.y-dy*q.x);
   return front>=-3&&front<=BURROW_RULES.pumpRange&&cross<9&&(!e.phase||grid.isEmpty(...Object.values(tileAt(e.x,e.y))))&&tunnelLine(grid,p,e);
 }
 function dropFoe(e,rock=false){if(e.dead)return;e.dead=true;s.kills++;if(rock){s.rockKills++;points(1000+Math.floor(e.y/T)*20);}else points(200+Math.floor(e.y/T)*42+s.wave*25);
  particle(e.x,e.y,rock?'#dac49c':'#77e3b0',12);if(s.latched===e.uid)s.latched=null;
 }
 function takeHit(){
  if(s.inv>0||s.roundDelay>0)return;s.lives--;s.latched=null;s.beam=null;s.pressure=0;particle(p.x,p.y,'#ff967d',16);
  if(s.lives<=0){s.message='THE BURROW WINS';mark('lost');return;}
  s.inv=2.1;s.roundDelay=.8;s.message='BACK TO THE SURFACE';p=node(11,1,0);
  for(const e of foes)if(!e.dead)e.stun=Math.max(.7,e.stun);
 }
 function pump(dt,input,requested){
  const holding=!!(input.action||input.fire||input.pump);
  if(!holding){s.latched=null;s.beam=null;return false;}
  if(p.remaining>0)return false;
  if(requested!=null&&s.latched==null)p.dir=requested;
  let e=foes.find(e=>!e.dead&&e.uid===s.latched&&actorTarget(e));
  if(!e)e=foes.filter(e=>!e.dead&&actorTarget(e)).sort((a,b)=>dist(p,a)-dist(p,b))[0];
  const d=DIRS[p.dir],length=e?dist(p,e):Math.min(18,BURROW_RULES.pumpRange);
  s.beam={x:p.x+d.x*length,y:p.y+d.y*length,latch:!!e};
  if(e){s.latched=e.uid;e.pressure=Math.min(1,e.pressure+dt/BURROW_RULES.pumpSeconds);e.stun=.10;s.pressure=e.pressure;
    if(e.pressure>=1){dropFoe(e);s.beam=null;s.pressure=0;}
  }else s.latched=null;
  return true;
 }
 function tool(input){
  const held=!!input.secondary;
  if(held&&!s.toolHeld&&s.charges>0&&s.shockTime<=0){
   s.charges--;s.shockTime=.75;particle(p.x,p.y,'#f8d786',22);
   for(const e of foes)if(!e.dead&&dist(e,p)<57){e.stun=Math.max(e.stun,1.65);e.pressure=Math.min(.8,e.pressure+.32);}
   for(let i=1;i<=2;i++){const d=DIRS[p.dir],q={x:p.gx+d.x*i,y:p.gy+d.y*i};if(grid.isRock(q.x,q.y))break;dig(q.x,q.y);}
  }s.toolHeld=held;
 }
 function playEnemy(e,dt){
  if(e.dead)return;
  if(e.uid!==s.latched)e.pressure=Math.max(0,e.pressure-dt*.75);
  if(e.stun>0||e.uid===s.latched){e.stun=Math.max(0,e.stun-dt);return;}
  e.phaseClock-=dt;
  if(!e.phase&&e.phaseClock<=0){e.phase=true;e.phaseUntil=2.15+s.wave*.27;e.phaseClock=4+random()*2.25;}
  if(e.phase){e.phaseUntil-=dt;if(e.phaseUntil<=0&&grid.isEmpty(e.gx,e.gy)&&e.remaining===0)e.phase=false;}
  if(e.remaining>0)advance(e,e.speed*(e.phase?.83:1),dt);
  if(e.remaining===0){
   let d=tunnelPath(grid,e,p);
   if(e.phase){d=toward(e,p);const q=nextTile(e,d);if(!valid(q.x,q.y)||grid.isRock(q.x,q.y))d=(d+1)%4;const near=dist(e,p)<32;if(near&&grid.isEmpty(e.gx,e.gy))e.phase=false;}
   if(d==null){const options=DIRS.map((_,i)=>i).filter(i=>{const q=nextTile(e,i);return grid.isEmpty(q.x,q.y);});d=options.includes(e.dir)?e.dir:options[Math.floor(random()*options.length)];}
   if(d!=null){const can=(x,y)=>e.phase?!grid.isRock(x,y):grid.isEmpty(x,y);if(!move(e,d,grid,can))for(let i=1;i<4;i++)if(move(e,(d+i)%4,grid,can))break;}
  }
  if(dist(e,p)<10&&e.pressure<.35&&(!e.phase||grid.isEmpty(tileAt(e.x,e.y).x,tileAt(e.x,e.y).y)))takeHit();
 }
 function stepRock(r,dt){
  if(r.mode==='gone')return;
  if(r.mode==='fixed'&&r.y+1<ROWS&&grid.isEmpty(r.x,r.y+1)){r.mode='warn';r.timer=.6;return;}
  if(r.mode==='warn'){r.timer-=dt;if(r.timer<=0){r.mode='fall';r.vy=28;grid.removeRock(r.x,r.y);s.rockDrops++;}return;}
  if(r.mode!=='fall')return;
  const prev=r.py;r.vy=Math.min(215,r.vy+380*dt);r.py+=r.vy*dt;
  const below=tileAt(r.px,r.py+7);
  for(const e of foes)if(!e.dead&&Math.abs(e.x-r.px)<12&&e.y>=prev-11&&e.y<=r.py+11)dropFoe(e,true);
  if(Math.abs(p.x-r.px)<12&&p.y>=prev-11&&p.y<=r.py+11)takeHit();
  if(below.y>=ROWS||!grid.isEmpty(r.x,below.y)){
    r.mode='gone';particle(r.px,Math.min(ROWS*T-7,r.py),'#b9a297',16);
    if(s.rockDrops===2&&!s.bonus)s.bonus={x:11*T+8,y:5*T+8,t:10};
  }
 }
 function step(dt,input){
  s.time+=dt;s.levelTime+=dt;s.inv=Math.max(0,s.inv-dt);s.shockTime=Math.max(0,s.shockTime-dt);
  if(s.roundDelay>0){s.roundDelay=Math.max(0,s.roundDelay-dt);return;}
  s.message='';
  const requested=direction(input.x,input.y,p.dir);
  if(!pump(dt,input,requested)){
    if(p.remaining>0){const landed=advance(p,83,dt);if(landed)dig(p.gx,p.gy);}
    if(p.remaining===0&&requested!=null&&!(input.action||input.fire||input.pump)){
      if(move(p,requested,grid,(x,y)=>!grid.isRock(x,y))){dig(p.tx,p.ty);}
    }
  }
  if(s.latched==null)s.pressure=Math.max(0,s.pressure-dt*.85);
  tool(input);for(const e of foes){if(s.mode!=='playing')break;playEnemy(e,dt);}
  for(const r of rocks)if(s.mode==='playing')stepRock(r,dt);
  if(s.bonus){s.bonus.t-=dt;if(dist(s.bonus,p)<14){points(500);particle(p.x,p.y,'#f8d786',15);s.bonus=null;}else if(s.bonus.t<=0)s.bonus=null;}
  for(let i=particles.length-1;i>=0;i--){const k=particles[i];k.t-=dt;k.x+=k.vx*dt;k.y+=k.vy*dt;k.vy+=35*dt;if(k.t<=0)particles.splice(i,1);}
  if(s.mode==='playing'&&foes.every(e=>e.dead)){
   points(500+s.wave*150);
   if(s.wave>=BURROW_RULES.waves){s.message='BURROW CLEARED';mark('won');}
   else{s.wave++;buildWave();notify();}
  }
 }
 function getState(){return {mode:s.mode,score:s.score,highScore:best,lives:s.lives,wave:s.wave,totalWaves:BURROW_RULES.waves,time:s.time,level:s.wave,pressure:s.pressure,kills:s.kills,digs:s.digs,rockKills:s.rockKills,charges:s.charges,remaining:foes.filter(e=>!e.dead).length,message:s.message};}
 function update(dt,input={}){if(disposed)return getState();dt=clamp(Number(dt)||0,0,.05);if(s.mode==='title'){attract+=dt;return getState();}if(s.mode!=='playing')return getState();
  const n=Math.max(1,Math.ceil(dt/(1/90)));for(let i=0;i<n&&s.mode==='playing';i++)step(dt/n,input);notify();return getState();
 }
 function paintTerrain(){
  if(!ctx)return;
  // Cache grid revision, not every frame; deterministic stipple is seeded by coordinate.
  if(!cache&&typeof document!=='undefined'){cache=document.createElement('canvas');cache.width=W;cache.height=ROWS*T;}
  const g=cache?.getContext('2d')||ctx,offset=cache?0:FY;
  if(cache&&cacheVersion===grid.stateVersion){ctx.drawImage(cache,0,FY);return;}
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
   const a=x*T,b=y*T+offset,t=grid.getTile(x,y),c=COLORS[Math.min(3,Math.floor(y/3))];
   if(t===AIR){
    if(y===0){rect(g,a,b,T,T,'#293c43');rect(g,a,b+10,T,5,'#3e5750');if(x%3===0){rect(g,a+2,b+7,4,3,'#66816a');rect(g,a+4,b+5,1,3,'#77917a');}if(!grid.isEmpty(x,y+1)){rect(g,a,b+13,T,3,'#73945d');rect(g,a,b+15,T,1,'#496345');}continue;}
    rect(g,a,b,T,T,'#242b36');rect(g,a+1,b+1,T-2,T-2,'#2a3037');
    if(!grid.isEmpty(x,y-1))rect(g,a,b,T,2,c[2]);if(!grid.isEmpty(x,y+1))rect(g,a,b+T-2,T,2,'#141f28');
    if(!grid.isEmpty(x-1,y))rect(g,a,b,2,T,c[2]);if(!grid.isEmpty(x+1,y))rect(g,a+T-2,b,2,T,'#151d26');
    const q=(x*29+y*13)%11;rect(g,a+q+2,b+((x*5+y*3)%12)+2,2,1,'#3b4343');
   }else{
    rect(g,a,b,T,T,c[0]);const h=(x*7919+y*104729)>>>0;
    for(let i=0;i<5;i++){const u=((h>>>((i*3)%24))+(i*7))%14,v=((h>>>((i*5+2)%24))+(i*3))%14;
     rect(g,a+u,b+v,1+(i%2),1,i%3?c[1]:c[2]);}
    if(y%3===0){rect(g,a,b,T,1,c[1]);if(x%2)rect(g,a+4,b+1,4,1,c[3]);}
    if(grid.isEmpty(x-1,y))rect(g,a,b,1,T,c[3]);if(grid.isEmpty(x,y-1))rect(g,a,b,T,1,c[3]);
    if((x*17+y*13)%39===0){rect(g,a+6,b+6,3,3,'#d8c371');rect(g,a+6,b+5,1,1,'#f2e1a0');}
   }
  }
  cacheVersion=grid.stateVersion;if(cache)ctx.drawImage(cache,0,FY);
 }
 function drawActor(a,id,scale=1,alpha=1,action=null){
  ctx.save();ctx.globalAlpha=alpha;
  const frame=Math.floor(s.time*9)%4,actionName=action||(a.moving?'walk':'idle'),feet=a.y+FY+7;
  if(!drawArcadeSprite(ctx,atlas,{id,x:a.x,y:feet,direction:DIRS[a.dir].face,action:actionName,frame,scale}))fallbackActor(ctx,id,a.x,a.y+FY,a.dir,frame,scale);
  ctx.restore();
 }
 function scene(){
  paintTerrain();
  for(const r of rocks)if(r.mode!=='gone'){const blink=r.mode==='warn'&&Math.floor(r.timer*12)%2===0;rockDraw(ctx,r.px,r.py+FY,blink);if(r.mode==='warn'){pxText(ctx,'!',r.px,r.py+FY-17,'#ffe39a',11,'center');}}
  if(s.bonus){const {x,y}=s.bonus;polygon(ctx,[[x,y+FY-8],[x+6,y+FY-2],[x,y+FY+8],[x-6,y+FY-2]],'#ffd278');rect(ctx,x-1,y+FY-5,2,4,'#fff5cf');}
  for(const e of foes)if(!e.dead){
   const a=e.phase?.45:1,scale=.84+e.pressure*.58;drawActor(e,e.id,scale,a);
   if(e.pressure>.02){rect(ctx,e.x-9,e.y+FY-13,18,3,'#201b2b');rect(ctx,e.x-8,e.y+FY-12,16*e.pressure,1,'#f9d382');}
   if(e.phase){rect(ctx,e.x-3,e.y+FY-1,2,2,'#d3eee6');rect(ctx,e.x+2,e.y+FY-1,2,2,'#d3eee6');}
  }
  if(s.shockTime>.05){const rad=57*(1-s.shockTime/.75);ctx.strokeStyle='#e0c26c';ctx.globalAlpha=s.shockTime/.75;ctx.beginPath();ctx.arc(p.x,p.y+FY,rad,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;}
  if(s.inv<=0||Math.floor(s.time*12)%2===0)drawActor(p,'hero',.9,1,s.beam?'attack':null);
  if(s.beam){const q=DIRS[p.dir];ctx.strokeStyle=s.beam.latch?'#8de3bc':'#d8c79d';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(rnd(p.x+q.x*6),rnd(p.y+FY+q.y*6));ctx.lineTo(rnd(s.beam.x),rnd(s.beam.y+FY));ctx.stroke();rect(ctx,s.beam.x-2,s.beam.y+FY-2,4,4,'#f9ecaa');ctx.lineWidth=1;}
  for(const k of particles)rect(ctx,k.x,k.y+FY,2,2,k.c);
  if(s.roundDelay>0&&s.mode==='playing'){rect(ctx,112,89,160,32,'#161f2ce8');pxText(ctx,s.message,192,98,'#f3d18e',11,'center');}
 }
 function hud(){
  rect(ctx,0,0,W,FY,'#17262e');rect(ctx,0,FY-2,W,2,'#996d55');
  pxText(ctx,'SCORE '+String(s.score).padStart(6,'0'),7,5,'#ffdfa1',10);
  pxText(ctx,'BEST '+String(best).padStart(6,'0'),134,5,'#9cd9c7',9);
  pxText(ctx,'WAVE '+s.wave+'/'+BURROW_RULES.waves,251,5,'#e3bd86',9);
  for(let i=0;i<s.lives;i++){rect(ctx,341+i*10,7,8,7,'#d77f79');rect(ctx,343+i*10,5,4,2,'#f1b59a');rect(ctx,343+i*10,13,4,2,'#bb5b60');}
  rect(ctx,0,198,W,18,'#17262e');rect(ctx,0,198,W,1,'#956d58');
  pxText(ctx,'A PUMP',8,203,'#9ce7c4',9);pxText(ctx,'X SHOCK '+s.charges,78,203,'#f0d591',9);pxText(ctx,'FOES '+foes.filter(e=>!e.dead).length,184,203,'#f2b38e',9);
  if(s.latched!=null){rect(ctx,275,201,101,12,'#33444d');rect(ctx,277,203,Math.round(97*s.pressure),8,'#7fb7a0');pxText(ctx,'PRESSURE',326,203,'#f8e5b4',8,'center');}
  else pxText(ctx,'HOLD TO POP',286,203,'#adc5bf',9);
 }
 function card(title,subtitle,foot){rect(ctx,30,48,324,120,'#102630ee');rect(ctx,30,48,324,2,'#bb805f');rect(ctx,30,166,324,2,'#5b4857');pxText(ctx,'FELIX’S ARCADE  /  TABLE 04',192,56,'#b7e0cd',10,'center');pxText(ctx,title,192,76,'#ffeeab',21,'center');pxText(ctx,subtitle,192,106,'#eed1a1',11,'center');pxText(ctx,foot,192,140,Math.floor(attract*2)%2?'#b6dfcf':'#f3e2b4',10,'center');}
 function draw(){if(disposed||!ctx)return;ctx.imageSmoothingEnabled=false;
  if(s.mode==='title'){
   rect(ctx,0,0,W,H,'#17282e');
   for(let y=0;y<11;y++)for(let x=0;x<24;x++){const c=COLORS[Math.min(3,Math.floor(y/3))];rect(ctx,x*T,FY+y*T,T,T,c[0]);rect(ctx,x*T+(x+y)%8,FY+y*T+(x*3+y*2)%12,2,1,c[1]);}
   // A compact custom attract screen: carved cross-sections frame the
   // marquee, with original enlarged Alpine sprites in side bays.
   for(const [x,y,w,h] of [[8,32,368,28],[8,80,54,96],[322,80,54,96],[8,176,368,21]]){rect(ctx,x,y,w,h,'#242e39');rect(ctx,x,y,w,2,'#a67955');rect(ctx,x,y+h-2,w,2,'#141e28');}
   rect(ctx,61,45,262,118,'#122c37');rect(ctx,61,45,262,2,'#d29b65');rect(ctx,61,161,262,2,'#654b53');
   pxText(ctx,'FELIX’S ARCADE / TABLE 04',192,55,'#a7d5c3',10,'center');
   pxText(ctx,'BURROW',192,69,'#ffdf94',27,'center');pxText(ctx,'BLITZ',192,97,'#f1b579',25,'center');
   pxText(ctx,'DIG · PUMP · CRUSH',192,130,'#e4cda7',10,'center');
   pxText(ctx,'PRESS START',192,149,Math.floor(attract*2)%2?'#c3f0d2':'#ffe5a3',10,'center');
   const h={x:34+Math.sin(attract*2)*2,y:116,dir:3,moving:true};drawActor(h,'hero',1.65);drawActor({x:350,y:116,dir:1,moving:true},'slime',1.5);
   rockDraw(ctx,35,87);rockDraw(ctx,349,87);rect(ctx,43,133,15,2,'#b7dfc3');rect(ctx,56,131,4,6,'#f7d78c');
   pxText(ctx,'5 STRATA  /  3 LIVES  /  25 FOES',192,182,'#e2c69a',10,'center');return;
  }
  scene();hud();
  if(s.mode==='paused')card('PAUSED','Catch your breath, miner.','PRESS START TO RESUME');
  if(s.mode==='won')card('BURROW CLEARED','Score '+String(s.score).padStart(6,'0')+' · '+s.kills+' foes','PRESS START TO PLAY AGAIN');
  if(s.mode==='lost')card('GAME OVER','Score '+String(s.score).padStart(6,'0')+' · Wave '+s.wave,'PRESS START TO TRY AGAIN');
 }
 function inspect(){return {state:getState(),player:{...p},enemies:foes.filter(e=>!e.dead).map(e=>({...e})),rocks:rocks.map(r=>({...r})),tiles:grid.tiles.map(row=>row.slice()),beam:s.beam?{...s.beam}:null,latched:s.latched,inv:s.inv,roundDelay:s.roundDelay,assetReady:!!atlas,disposed};}
 function dispose(){disposed=true;particles=[];cache=null;}
 return Object.freeze({getState,update,draw,start,restart,setPaused,dispose,inspect,assetsReady});
}
