// STAR RUNNER — original fixed-screen formation shooter for Felix's Arcade.
// Original artwork and gameplay with code-only MIT adaptation of Alien Escape
// (pure shot stats, formation-slot placement/bounds, and animation timing).
// No copied spacecraft, music, audio, assets or browser-global listeners.
// The Wildbound cabinet owns clock, input, focus and high score.
// https://github.com/jdardash/alien-escape/tree/7dea1987a9dc163eec115037a6f0094595d05dc1
/*
MIT License

Copyright (c) 2025-2026 Josh Dardashti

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
export const STAR_RUNNER_WIDTH=384, STAR_RUNNER_HEIGHT=216;
export const STAR_RUNNER_STAGES=6;
const W=STAR_RUNNER_WIDTH,H=STAR_RUNNER_HEIGHT,TOP=21,SHIP_Y=188,LEFT=13,RIGHT=W-13,DT=1/60;
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,px=Math.round;
const smooth=t=>t*t*(3-2*t);
const TIME_LIMIT=90; // no impossible stale stage: enemy formation keeps firing and diving.
const SHOT_CAP=5,HOSTILE_CAP=46,FX_CAP=96;
// MIT code from pinned upstream stats.js, formation.js, animation.js.
const STAR_ANIMATION={flapMs:170,rotationSteps:8};
function createStats() {
  return { shotsFired: 0, hits: 0 };
}

function recordShot(stats, count = 1) {
  return { ...stats, shotsFired: stats.shotsFired + count };
}

function recordHit(stats, count = 1) {
  return { ...stats, hits: stats.hits + count };
}

/**
 * Hit-miss ratio as a percentage.
 *
 * Firing nothing is 0 rather than NaN, so the game-over screen never has to
 * special-case a player who never pressed fire. Capped at 100 because the dual
 * fighter can register two hits from what the input layer counted as one shot.
 */
function hitMissRatio(stats) {
  if (stats.shotsFired === 0) return 0;
  return Math.min((stats.hits / stats.shotsFired) * 100, 100);
}

/** Ratio formatted the way the results screen shows it. */
function formatRatio(stats) {
  return `${hitMissRatio(stats).toFixed(1)}%`;
}

function slotWorldPosition(slot, layout) {
  const {
    centreX,
    topY,
    spacingX = 48,
    spacingY = 42,
    offsetX = 0,
    offsetY = 0,
  } = layout;

  return {
    x: centreX + slot.gridX * spacingX + offsetX,
    y: topY + slot.gridY * spacingY + offsetY,
  };
}

/**
 * Clamp the formation's centre so the grid never pushes its outermost column
 * off screen. `motionSlack` is how much offset the motion machine can add
 * outward (the sway limit or the peak pulse spread, in screen px).
 */
function clampFormationCentre(centreX, screenWidth, layout = {}) {
  const { spacingX = 48, margin = 24, motionSlack = 0, columns = 10 } = layout;
  const halfWidth = ((columns - 1) / 2) * spacingX + motionSlack;
  const min = margin + halfWidth;
  const max = screenWidth - margin - halfWidth;

  // On a screen too narrow to hold the formation, centre it rather than
  // returning an inverted range.
  if (min > max) return screenWidth / 2;
  return Math.min(Math.max(centreX, min), max);
}

function flapFrameAt(elapsedMs) {
  return Math.floor(elapsedMs / STAR_ANIMATION.flapMs) % 2;
}

/** Snap a heading to the nearest of the cabinet's sixteen orientations. */
function quantizeHeading(radians) {
  const step = TAU / STAR_ANIMATION.rotationSteps;
  return Math.round(radians / step) * step;
}


function rng(seed){let n=(Number(seed)||0x7a11b3a9)>>>0;return ()=>{n=(n+0x6d2b79f5)>>>0;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const STAGES=Object.freeze([
 {name:'MOTH WING',rows:3,cols:8,speed:1,dive:3.25,shot:2.25,bonus:false},
 {name:'HORNET GUARD',rows:3,cols:10,speed:1.16,dive:2.7,shot:1.88,bonus:false},
 {name:'CRYSTAL SWARM',rows:4,cols:9,speed:1.3,dive:2.35,shot:1.62,bonus:false},
 {name:'NEBULA RUN',rows:3,cols:10,speed:1.4,dive:0,shot:0,bonus:true},
 {name:'STAR SENTINELS',rows:4,cols:10,speed:1.53,dive:1.65,shot:1.25,bonus:false},
 {name:'CROWN FLEET',rows:3,cols:8,speed:1.62,dive:1.4,shot:1.1,bonus:false},
].map(Object.freeze));
const TYPES=Object.freeze({
 moth:{hp:1,score:80,r:7,color:'#81e4c8'},
 hornet:{hp:1,score:120,r:8,color:'#fbc675'},
 crystal:{hp:2,score:200,r:8,color:'#bb9df3'},
 sentinel:{hp:2,score:240,r:9,color:'#f3a3b0'},
 crown:{hp:37,score:3500,r:18,color:'#f9d28a'}
});
const SHIP={rows:[
 '.......g.......','......ggg......','......gCg......','.....ggCgg.....','.....gwCwg.....',
 '..g..gwWwg..g..','.ggg.gwwwg.ggg.','ggwwggWwwggwwgg','gwwWwwWwwWwwWwg','gWwgggwWgggwWWg',
 'ggg...ggg...ggg','......g.g......','.....O...O.....'],
 colors:{g:'#7a91ad',w:'#d9e8e8',W:'#f6efc8',C:'#55dded',O:'#ffbc78'}
};
const ALIENS={
 moth:{rows:['..s.........s..','...s.......s...','....s.ccc.s....','.ss..ccccc..ss.','ssccccVcVccccss','.cccVVVVVVVccc.','..ccccVcVcccc..','...cCccccCc....','....c.ccc.c....','......aaa......'],colors:{s:'#426e82',c:'#69bca5',C:'#c0f1bb',V:'#e0f9cb',a:'#d4a5e6'}},
 hornet:{rows:['..oo.......oo..','.oop.......poo.','oop...ppp...poo','oppp.ppYpp.pppo','.ppppYYYYYpppp.','..ppYpWpYppp...','...pppWpppp....','....pHHHp......','.....HHH.......','......a........'],colors:{o:'#805d67',p:'#d69467',Y:'#ffcd7c',W:'#fff0b4',H:'#a95867',a:'#f9de89'}},
 crystal:{rows:['.......l.......','..l...lll...l..','.lll.llCll.lll.','llLlllCCClllLll','.lLCCLLLLLCCLl.','..CCCCWCWCCCC..','...CLCCCCCLC...','....lLCCCLl....','.....lllll.....','......a.a......'],colors:{l:'#746aa2',L:'#ac9add',C:'#d0b6ea',W:'#f9e5f2',a:'#b8e5ee'}},
 sentinel:{rows:['rr...........rr','rrr.........rrr','.rrr..bbb..rrr.','..rr.bbWbb.rr..','...rrrWWWrrr...','..rrbWbWbWbrr..','.rrbbbbbbbbbrr.','rrb..bbbb..brr.','.....HarH......','......a.a......'],colors:{r:'#875272',b:'#d9868c',W:'#ffe0b8',H:'#efa7a8',a:'#fadd9d'}},
 crown:{rows:['.....q..Q..q.....','....qq.QQQ.qq....','..qqqqQQWQQqqqq..','.qqqQQQWWWQQQqqq.','qqQqQWWWWWWWQqQqq','qqQQQWWCCCWWQQQqq','.QQQWWCCACCWWQQQ.','.QwWQWCCCCCWQWwQ.','..QQQQWWWWWQQQQ..','...qqQwwwwwQqq...','.....qHHHHHq.....','.......a.a.......'],colors:{q:'#70547b',Q:'#c69374',W:'#f7cf87',w:'#f4e5b2',C:'#99dccb',A:'#fffde0',H:'#9d666d',a:'#ffc48c'}},
};
const GLYPHS={
 'A':['01110','10001','10001','11111','10001','10001','10001'],'B':['11110','10001','10001','11110','10001','10001','11110'],
 'C':['01111','10000','10000','10000','10000','10000','01111'],'D':['11110','10001','10001','10001','10001','10001','11110'],
 'E':['11111','10000','10000','11110','10000','10000','11111'],'F':['11111','10000','10000','11110','10000','10000','10000'],
 'G':['01111','10000','10000','10111','10001','10001','01111'],'H':['10001','10001','10001','11111','10001','10001','10001'],
 'I':['111','010','010','010','010','010','111'],'J':['00111','00010','00010','00010','10010','10010','01100'],
 'K':['10001','10010','10100','11000','10100','10010','10001'],'L':['10000','10000','10000','10000','10000','10000','11111'],
 'M':['10001','11011','10101','10101','10001','10001','10001'],'N':['10001','11001','10101','10011','10001','10001','10001'],
 'O':['01110','10001','10001','10001','10001','10001','01110'],'P':['11110','10001','10001','11110','10000','10000','10000'],
 'Q':['01110','10001','10001','10001','10101','10010','01101'],'R':['11110','10001','10001','11110','10100','10010','10001'],
 'S':['01111','10000','10000','01110','00001','00001','11110'],'T':['11111','00100','00100','00100','00100','00100','00100'],
 'U':['10001','10001','10001','10001','10001','10001','01110'],'V':['10001','10001','10001','10001','10001','01010','00100'],
 'W':['10001','10001','10001','10101','10101','11011','10001'],'X':['10001','10001','01010','00100','01010','10001','10001'],
 'Y':['10001','10001','01010','00100','00100','00100','00100'],'Z':['11111','00001','00010','00100','01000','10000','11111'],
 '0':['01110','10001','10011','10101','11001','10001','01110'],'1':['010','110','010','010','010','010','111'],
 '2':['01110','10001','00001','00010','00100','01000','11111'],'3':['11110','00001','00001','01110','00001','00001','11110'],
 '4':['00010','00110','01010','10010','11111','00010','00010'],'5':['11111','10000','10000','11110','00001','00001','11110'],
 '6':['01110','10000','10000','11110','10001','10001','01110'],'7':['11111','00001','00010','00100','01000','01000','01000'],
 '8':['01110','10001','10001','01110','10001','10001','01110'],'9':['01110','10001','10001','01111','00001','00001','01110'],
 ':':['0','1','1','0','1','1','0'],'/':['00001','00001','00010','00100','01000','10000','10000'],
 '-':['000','000','000','111','000','000','000'],'+':['000','010','010','111','010','010','000'],
 '.':['0','0','0','0','0','1','1'],'!':['1','1','1','1','1','0','1'],'?':['11110','00001','00001','00110','00100','00000','00100'],
 ' ':['000','000','000','000','000','000','000'],"'":['1','1','0','0','0','0','0'],'%':['11001','11010','00010','00100','01000','01011','10011']};
function textWidth(str,size=1){return [...String(str).toUpperCase()].reduce((w,c)=>w+((GLYPHS[c]||GLYPHS['?'])[0].length+1)*size,0)-size}
function pixText(ctx,str,x,y,color='#f2eccb',size=1,align='left'){
 str=String(str).toUpperCase();if(align==='center')x-=textWidth(str,size)/2;if(align==='right')x-=textWidth(str,size);x=px(x);y=px(y);
 ctx.fillStyle=color;for(const c of str){const g=GLYPHS[c]||GLYPHS['?'];for(let r=0;r<7;r++)for(let k=0;k<g[r].length;k++)if(g[r][k]==='1')ctx.fillRect(x+k*size,y+r*size,size,size);x+=(g[0].length+1)*size}
}
function drawSprite(c,s,x,y,scale=1,flash=false,heading=0,flap=0){
 const width=Math.max(...s.rows.map(v=>v.length)),height=s.rows.length;
 const cs=Math.cos(heading),sn=Math.sin(heading),size=Math.max(1,px(scale));
 for(let j=0;j<height;j++){const row=s.rows[j];for(let i=0;i<row.length;i++){let k=row[i];if(k==='.'||!s.colors[k])continue;
    // A synchronous shared two-frame wingbeat and quantized dive heading
    // are original ship visuals driven by the upstream animation helpers.
    const sx=(i-(width-1)/2)*scale,sy=(j-(height-1)/2+(flap&&Math.abs(i-(width-1)/2)>width*.31?1:0))*scale;
    c.fillStyle=flash?'#fff6e2':s.colors[k];c.fillRect(px(x+sx*cs-sy*sn-scale/2),px(y+sx*sn+sy*cs-scale/2),size,size);
 }}
}
function starBackdrop(seed){
 const random=rng(seed^0x249abc);return Array.from({length:126},()=>({x:Math.floor(random()*W),y:Math.floor(random()*(H-TOP)),speed:4+random()*14,layer:Math.floor(random()*3),phase:random()*TAU}));
}
function segmentDistance(x1,y1,x2,y2,x,y){
 const dx=x2-x1,dy=y2-y1,t=clamp(((x-x1)*dx+(y-y1)*dy)/(dx*dx+dy*dy||1),0,1);
 return Math.hypot(x-(x1+dx*t),y-(y1+dy*t))
}
function curve(a,b,c,d,t){const u=1-t;return u*u*u*a+3*u*u*t*b+3*u*t*t*c+t*t*t*d;}
function formationType(stage,row,col){
 if(stage===1)return row===0?'hornet':'moth';
 if(stage===2)return row===0?'crystal':row===1?'hornet':'moth';
 if(stage===3)return row===0?'crystal':row===1?'sentinel':row===2?'hornet':'moth';
 if(stage===4)return ['moth','hornet','crystal'][(row+col)%3];
 if(stage>=5)return row===0?'sentinel':row===1?'crystal':row===2?'hornet':'moth';
 return 'moth';
}
function fmt(n){return Math.floor(n).toString().padStart(6,'0');}
export function createStarRunnerGame({canvas=null,seed=0x7a11b3a9,highScore=0,onStateChange=null,onHighScore=null}={}){
 let ctx=canvas?.getContext?.('2d')||null;if(canvas){canvas.width=W;canvas.height=H;if(ctx)ctx.imageSmoothingEnabled=false;}
 const defaultSeed=Number(seed)||0x7a11b3a9;
 let random=rng(defaultSeed),stars=starBackdrop(defaultSeed),disposed=false,mode='title',attract=0;
 let hi=Math.max(0,Math.floor(Number(highScore)||0)),score=0,lives=3,nextLife=20000,stage=1,stageAge=0,time=0,kills=0,uid=0;
 let shotStats=createStats();
 let p=null,enemies=[],bolts=[],hostiles=[],fx=[],phase='entry',phaseTimer=0,diveClock=2.8,shotClock=2.2,bonusEscaped=0,stageShots=0,stageHits=0,stageKills=0,stageClearBonus=0,chain=0,chainTimer=0;
 let stateKey='';
 const available=()=>!disposed;
 function getState(){
   const boss=enemies.find(e=>e.id==='crown'&&!e.dead);
   return {title:'STAR RUNNER',mode,score,highScore:hi,lives,stage,wave:stage,level:stage,time,kills,shots:shotStats.shotsFired,hits:shotStats.hits,accuracy:Math.round(hitMissRatio(shotStats)),remaining:enemies.filter(e=>!e.dead).length,
    stageName:STAGES[stage-1]?.name,stagePhase:phase,bonus:!!STAGES[stage-1]?.bonus,phaseTimer, hp:lives,maxHp:5,
    bossHp:boss?Math.ceil(boss.hp):0,bossMaxHp:boss?.maxHp||0,choices:[]};
 }
 function notify(force=false){if(!available()||!onStateChange)return;const s=getState();const key=[s.mode,s.score,s.highScore,s.lives,s.stage,s.stagePhase,s.remaining,Math.floor(s.time),s.bossHp].join('|');if(force||key!==stateKey){stateKey=key;onStateChange(s)}}
 function finish(won){if(mode==='lost'||mode==='won')return;mode=won?'won':'lost';if(won)score+=lives*1000+Math.round(hitMissRatio(shotStats)*10);
  const prior=hi;hi=Math.max(hi,score);if(onHighScore&&(hi>prior||won))onHighScore({score,highScore:hi,time,won,lives,stage});notify(true);}
 function addScore(n){score+=n;while(score>=nextLife){if(lives<5){lives++;burst(p?.x||W/2,SHIP_Y,'#b0e4d0',12,'+1 SHIP')};nextLife+=nextLife===20000?30000:50000}}
 function burst(x,y,color,n=10,label=null){if(fx.length>=FX_CAP)return;let count=Math.min(n,FX_CAP-fx.length);
   for(let i=0;i<count;i++){const a=random()*TAU,s=22+random()*58,t=.22+random()*.28;fx.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t,max:t,color,size:i%3===0?2:1})}
   if(label&&fx.length<FX_CAP)fx.push({x,y:y-8,vx:0,vy:-12,t:.8,max:.8,color,label});
 }
 function slot(e){
  const cfg=STAGES[stage-1],spacingX=cfg.cols>=10?23:26,
   offsetX=Math.sin(stageAge*.85*cfg.speed)*43+Math.sin(stageAge*.9+e.row)*4,
   offsetY=Math.sin(stageAge*1.65)*2.6+Math.sin(stageAge*2+e.col*.5)*1.8;
  // Pinned upstream world-slot conversion, adapted clamp to variable columns.
  return slotWorldPosition({gridX:e.col-(cfg.cols-1)/2,gridY:e.row},{
    centreX:clampFormationCentre(W/2,W,{columns:cfg.cols,spacingX,margin:12,motionSlack:48}),
    topY:30,spacingX,spacingY:17,offsetX,offsetY});
 }
 function beginStage(n){
   stage=n;stageAge=0;phase='entry';phaseTimer=1.8;diveClock=2.5;shotClock=2.8;bonusEscaped=stageKills=stageShots=stageHits=stageClearBonus=chain=0;chainTimer=0;hostiles=[];bolts=[];enemies=[];const cfg=STAGES[n-1];
   const rows=cfg.rows,cols=cfg.cols;
   for(let r=0;r<rows;r++)for(let col=0;col<cols;col++){
    const id=formationType(n,r,col),hp=cfg.bonus?1:TYPES[id].hp;
    // Half of every row enters from each side. The stagger makes wing lanes
    // and curved paths readable instead of a sudden grid pop.
    const left=col<cols/2,edge=left?-22:W+22,delay=(r*cols+((left?col:cols-1-col)*2)+(left?0:1))*.047;
    enemies.push({uid:++uid,id,row:r,col,hp,maxHp:hp,x:edge,y:23,phase:cfg.bonus?'bonus':'entry',age:0,delay:cfg.bonus?(r*cols+col)*.135:delay,entryTime:1.05+(.1*r),edge,hit:0,dead:false});
   }
   if(n===6){enemies.push({uid:++uid,id:'crown',row:0,col:4,hp:TYPES.crown.hp,maxHp:TYPES.crown.hp,x:W/2,y:-28,phase:'boss-entry',age:0,delay:.6,hit:0,dead:false,cast:2.6,warning:0,spin:0})}
   if(p){p.inv=Math.max(p.inv,1.0);p.reload=0}
 }
 function start(s=defaultSeed){if(!available())return false;random=rng(s);stars=starBackdrop(s);score=time=kills=uid=0;shotStats=createStats();lives=3;nextLife=20000;mode='playing';p={x:W/2,y:SHIP_Y,vx:0,reload:0,inv:1.6,respawn:0,lastAction:false,flash:0};fx=[];beginStage(1);notify(true);return true}
 function restart(){return start(defaultSeed)}
 function setPaused(value=true){if(!available())return false;if(value&&mode==='playing'){mode='paused';p.lastAction=false;notify(true);return true}if(!value&&mode==='paused'){mode='playing';p.lastAction=false;notify(true);return true}return false;}
 function shoot(){
  if(mode!=='playing'||phase==='clear'||p.respawn>0||p.reload>0||bolts.length>=SHOT_CAP)return false;
  bolts.push({x:p.x,y:p.y-9,vx:0,vy:-252});p.reload=.18;p.flash=.09;shotStats=recordShot(shotStats);stageShots++;return true;
 }
 function hostile(x,y,a,speed=79,color='#f39b88'){if(hostiles.length>=HOSTILE_CAP)return;hostiles.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,color});}
 function aimShoot(e,spread=0,speed=77){const aim=clamp(Math.atan2(SHIP_Y-e.y,p.x-e.x),.34,Math.PI-.34);hostile(e.x,e.y+6,aim+spread,speed,e.id==='crystal'?'#f1a9ff':'#ffab8b')}
 function hurtShip(){
   if(p.inv>0||p.respawn>0||phase==='clear'||mode!=='playing'||STAGES[stage-1].bonus)return false;
   lives--;burst(p.x,p.y,'#ffc59e',26,'SHIP LOST');bolts=[];hostiles=[];chain=0;chainTimer=0;
   if(lives<=0){finish(false);return true}
   p.respawn=.66;p.inv=2.2;p.reload=0;return true;
 }
 function killEnemy(e){
   if(e.dead)return;e.dead=true;kills++;stageKills++;
   chain=chainTimer>0?Math.min(8,chain+1):1;chainTimer=1.5;
   const moving=['dive','return','bonus','warning'].includes(e.phase);
   let n=TYPES[e.id].score*(moving?2:1)+Math.max(0,chain-1)*20;
   if(STAGES[stage-1].bonus)n+=70;addScore(n);burst(e.x,e.y,TYPES[e.id].color,e.id==='crown'?32:10,moving?'+'+n:null);
 }
 function strikeEnemy(e){if(e.dead)return;shotStats=recordHit(shotStats);stageHits++;e.hp--;e.hit=.12;if(e.hp<=0)killEnemy(e);else burst(e.x,e.y,TYPES[e.id].color,4);}
 function chooseDiver(){
   const avail=enemies.filter(e=>!e.dead&&e.phase==='formation');
   if(!avail.length)return;const cfg=STAGES[stage-1],active=enemies.filter(e=>e.phase==='dive'||e.phase==='warning'||e.phase==='return').length;
   const count=stage>=5&&random()<.56?2:1;if(active>=Math.min(5,2+Math.floor(stage/2)))return;
   for(let i=0;i<Math.min(count,Math.min(5,2+Math.floor(stage/2))-active)&&avail.length;i++){
     // Bias outer edges and lower rows; pairs can challenge opposite lanes.
     const index=Math.floor(random()*avail.length),e=avail.splice(index,1)[0];e.phase='warning';e.age=0;e.warning=.62-(stage>=5?.12:0);e.fired=false;
   }
 }
 function moveEnemy(e,dt){
   if(e.dead)return;e.hit=Math.max(0,e.hit-dt);e.age+=dt;const cfg=STAGES[stage-1];
   if(e.phase==='entry'){
      const q=clamp((e.age-e.delay)/e.entryTime,0,1),v=slot(e),side=e.edge<0?1:-1;
      if(e.age<e.delay){e.x=e.edge;e.y=28;return;}
      e.x=curve(e.edge,e.edge+side*98,v.x+side*45,v.x,smooth(q));e.y=curve(17,87-randomNoEffect(e.uid),v.y-28,v.y,smooth(q));
      if(q>=1){e.phase='formation';e.age=0}
   }else if(e.phase==='formation'){
      const v=slot(e);e.x=v.x;e.y=v.y;
   }else if(e.phase==='warning'){
      const v=slot(e);e.x=v.x;e.y=v.y+Math.sin(e.age*23)*2;
      if(e.age>=e.warning){
        e.phase='dive';e.age=0;e.sx=e.x;e.sy=e.y;e.aim=clamp(p.x+(random()-.5)*33,20,W-20);
        e.side=e.x<e.aim?1:-1;e.dur=(stage>=5?1.63:1.92)+random()*.34;e.fired=false;
      }
   }else if(e.phase==='dive'){
      const q=clamp(e.age/e.dur,0,1);
      // S-shaped descending attack with a fixed warning target. The path
      // never homes after the commit and gives the pilot reaction time.
      if(q<.76){const t=q/.76;e.x=curve(e.sx,e.sx+e.side*84,e.aim-e.side*35,e.aim,t);e.y=curve(e.sy,e.sy+22,SHIP_Y-72,SHIP_Y-1,t)}
      else{const t=(q-.76)/.24;e.x=lerp(e.aim,e.side>0?W+19:-19,t*t);e.y=SHIP_Y-1+t*39;}
      if(q>.38&&!e.fired&&e.y<SHIP_Y-25){e.fired=true;aimShoot(e,0,83+stage*7);}
      if(q>=1){e.phase='return';e.age=0;e.delay=.20;e.edge=e.side>0?W+20:-20;e.x=e.edge;e.y=-10;}
   }else if(e.phase==='return'){
      const v=slot(e),q=clamp((e.age-e.delay)/1.05,0,1),t=smooth(q);
      e.x=curve(e.edge,e.edge+(e.edge<0?80:-80),v.x,v.x,t);e.y=curve(-12,-4,15,v.y,t);
      if(q>=1){e.phase='formation';e.age=0}
   }else if(e.phase==='bonus'){
      if(e.age<e.delay){e.x=e.edge;e.y=-9;return;}
      const q=(e.age-e.delay)/(3.9+(e.row%2)*.4),side=e.edge<0?1:-1;
      if(q>=1){e.dead=true;bonusEscaped++;return}
      e.x=curve(e.edge,e.edge+side*W*.78,side>0?W*.52:W*.48,side>0?W+18:-18,q);
      e.y=26+Math.sin(q*Math.PI)*105+Math.sin(q*TAU+e.row)*13;
   }else if(e.phase==='boss-entry'){
      const q=clamp((e.age-e.delay)/1.3,0,1);e.x=W/2;e.y=lerp(-26,39,smooth(q));if(q>=1){e.phase='boss';e.age=0}
   }else if(e.phase==='boss'){
      e.x=W/2+Math.sin(stageAge*.63)*102;e.y=42+Math.sin(stageAge*1.1)*7;e.cast-=dt;
      if(e.warning>0){e.warning-=dt;if(e.warning<=0){
          const a=clamp(Math.atan2(SHIP_Y-e.y,p.x-e.x),.43,Math.PI-.43);
          for(const i of [-2,-1,0,1,2])hostile(e.x,e.y+13,clamp(a+i*.22,.15,Math.PI-.15),79+(e.hp<e.maxHp*.5?17:0),'#f6b59e');
          e.cast=e.hp<e.maxHp*.5?1.65:2.2;
      }}else if(e.cast<=0)e.warning=.55;
   }
 }
 // deterministic variation without consuming the gameplay PRNG every frame.
 const randomNoEffect=id=>(id*37)%17;
 function clearStage(){
   if(phase==='clear'||mode!=='playing')return;
   const cfg=STAGES[stage-1];hostiles=[];bolts=[];phase='clear';phaseTimer=1.8;
   stageClearBonus=stage*350+Math.round(stageHits/Math.max(1,stageShots)*350)+(cfg.bonus?stageKills*75+(bonusEscaped===0?1800:0):0);
   addScore(stageClearBonus);burst(p.x,SHIP_Y-14,'#e9e8b9',12);
 }
 function step(dt,input){
   if(mode!=='playing')return;time+=dt;stageAge+=dt;
   p.inv=Math.max(0,p.inv-dt);p.reload=Math.max(0,p.reload-dt);p.flash=Math.max(0,p.flash-dt);
   chainTimer=Math.max(0,chainTimer-dt);if(chainTimer<=0)chain=0;
   if(p.respawn>0){p.respawn=Math.max(0,p.respawn-dt);if(p.respawn===0)p.x=W/2}
   let x=Number(input.x)||0;if(!Number.isFinite(x))x=0;x=Math.abs(x)<.14?0:clamp(x,-1,1);
   const activeAction=!!input.action,trigger=!!input.fire||(activeAction&&!p.lastAction);p.lastAction=activeAction;
   p.vx=x*154;if(p.respawn<=0){p.x=clamp(p.x+p.vx*dt,LEFT,RIGHT);if(trigger)shoot()}
   for(let i=fx.length-1;i>=0;i--){let f=fx[i];f.t-=dt;if(f.t<=0)fx.splice(i,1);else{f.x+=f.vx*dt;f.y+=f.vy*dt;}}
   if(phase==='clear'){
     phaseTimer-=dt;if(phaseTimer<=0){if(stage>=STAR_RUNNER_STAGES)finish(true);else beginStage(stage+1);}
     return;
   }
   if(phase==='entry'){phaseTimer-=dt;if(phaseTimer<=0)phase='fleet';}
   const cfg=STAGES[stage-1];
   if(!cfg.bonus&&phase==='fleet'){
     diveClock-=dt;shotClock-=dt;
     if(diveClock<=0){chooseDiver();diveClock=cfg.dive*(.82+random()*.35)*(enemies.length<7?.70:1);}
     if(shotClock<=0){
       const formed=enemies.filter(e=>!e.dead&&e.phase==='formation');
       if(formed.length){
         // Lowest living member of each column can fire. Prevent shots
         // spawning from behind other ships, matching the visible lanes.
         const front=formed.filter(e=>!formed.some(f=>f.col===e.col&&f.y>e.y+4));
         const e=front[Math.floor(random()*front.length)];if(e){aimShoot(e,0,67+stage*7);if(stage>=5&&e.id==='sentinel'&&random()<.4)aimShoot(e,.22,72+stage*7);}
       }
       shotClock=cfg.shot*(.75+random()*.45);
     }
   }
   for(const e of enemies){const ox=e.x,oy=e.y;moveEnemy(e,dt);const dx=e.x-ox,dy=e.y-oy;if(Math.hypot(dx,dy)>.04)e.heading=quantizeHeading(Math.atan2(dy,dx)-Math.PI/2);}
   // Swept shot/circle intersection prevents fast bullets skipping over
   // eleven-pixel original sprites on low-FPS cabinet ticks.
   for(let i=bolts.length-1;i>=0;i--){const b=bolts[i],ox=b.x,oy=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;let remove=b.y<TOP-5;
     let target=null,bestY=-Infinity;
     if(!remove)for(const e of enemies){if(e.dead||e.x<-16||e.x>W+16||e.y<TOP-10||e.y>H+10)continue;const r=TYPES[e.id].r;
       if(segmentDistance(ox,oy,b.x,b.y,e.x,e.y)<r&&e.y>bestY){target=e;bestY=e.y;}}
     if(target){strikeEnemy(target);remove=true;}
     if(remove)bolts.splice(i,1);
   }
   // Body collisions are only dangerous during a telegraphed dive.
   if(!cfg.bonus)for(const e of enemies){if(e.dead||e.phase!=='dive')continue;if(Math.hypot(e.x-p.x,e.y-p.y)<TYPES[e.id].r+5&&hurtShip()){killEnemy(e);break;}}
   if(mode!=='playing')return;
   for(let i=hostiles.length-1;i>=0;i--){const b=hostiles[i],ox=b.x,oy=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;
      if(b.x<-9||b.x>W+9||b.y>H||b.y<TOP-5){hostiles.splice(i,1);continue}
      if(segmentDistance(ox,oy,b.x,b.y,p.x,p.y)<6&&hurtShip())break;
   }
   if(mode!=='playing')return;
   enemies=enemies.filter(e=>!e.dead);
   if(enemies.length===0)clearStage();
   // Late stages remain attackable indefinitely, but pressure accelerates
   // if a player hides in a corner rather than clearing the formation.
   if(stageAge>TIME_LIMIT&&!cfg.bonus){diveClock=Math.min(diveClock,.9);shotClock=Math.min(shotClock,.8);}
 }
 function update(dt,input={}){
   if(!available())return getState();let left=clamp(Number(dt)||0,0,.15);
   if(mode==='title'){attract+=left;return getState()}
   if(mode!=='playing')return getState();
   while(left>1e-7&&mode==='playing'){const h=Math.min(left,DT);step(h,input);left-=h}
   notify();return getState();
 }
 function background(c,t,n){
   const pal=['#0c1023','#101122','#111127','#101a30','#131321','#150f26'];
   c.fillStyle=pal[(n-1)%6];c.fillRect(0,0,W,H);
   // Sparse original starfield (three speeds) and pixel gas bands.
   const bands=['#151d38','#1b203c','#181a31'];for(let i=0;i<bands.length;i++){c.fillStyle=bands[i];for(let x=0;x<W;x+=8){let y=53+i*21+Math.sin(x*.035+n*.8+i)*18;c.fillRect(x,px(y),8,3+i)}}
   for(const s of stars){let y=TOP+((s.y+t*s.speed)%(H-TOP));c.fillStyle=s.layer===2?(Math.sin(t*2+s.phase)>.75?'#b5cbe4':'#6883a1'):s.layer===1?'#506788':'#2b3c63';c.fillRect(s.x,px(y),s.layer===2?2:1,1);}
   // Pixel crescent and orbital streak, subtle enough not to resemble shots.
   c.fillStyle='#1d2c45';for(let y=-18;y<=18;y++){let xx=Math.sqrt(18*18-y*y)|0;c.fillRect(328-xx,131+y,xx*2+1,1);}
   c.fillStyle='#35415a';for(let y=-16;y<=16;y++){let xx=Math.sqrt(16*16-y*y)|0;c.fillRect(331+xx-5,131+y,4,1);}
   c.fillStyle='#283853';c.fillRect(302,136,52,1);c.fillRect(306,135,25,1);
 }
 function outline(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,1);c.fillRect(x,y+h-1,w,1);c.fillRect(x,y,1,h);c.fillRect(x+w-1,y,1,h);}
 function panel(c,x,y,w,h){c.fillStyle='#121a30';c.fillRect(x,y,w,h);outline(c,x,y,w,h,'#726f96');}
 function hud(c){
   c.fillStyle='#0b1427';c.fillRect(0,0,W,TOP);c.fillRect(0,H-13,W,13);
   pixText(c,'SCORE',6,3,'#b6c8e0');pixText(c,fmt(score),6,12,'#f4e6b1');
   pixText(c,'STAGE '+stage+'/'+STAR_RUNNER_STAGES,W/2,6,'#edce9d',1,'center');
   pixText(c,'BEST '+fmt(Math.max(hi,score)),W-6,3,'#b7d2dd',1,'right');
   pixText(c,'LEFT '+enemies.filter(e=>!e.dead).length,W-6,12,'#a1cfc5',1,'right');
   for(let i=0;i<lives;i++)drawSprite(c,SHIP,11+i*14,H-7,.65);
   pixText(c,'HIT '+Math.round(hitMissRatio(shotStats))+'%',112,H-10,'#b7d2dd');
   pixText(c,chain>1?'CHAIN X'+chain:'FIRE - HOLD A',W-6,H-10,chain>1?'#f4d794':'#90adb9',1,'right');
   const boss=enemies.find(e=>e.id==='crown'&&!e.dead);
   if(boss){c.fillStyle='#4c3155';c.fillRect(102,TOP,180,3);c.fillStyle='#f0ac8a';c.fillRect(102,TOP,Math.ceil(180*boss.hp/boss.maxHp),3);}
 }
 function renderGame(c){
   background(c,time,stage);
   for(const e of enemies){
     if(e.dead||e.x<-24||e.x>W+24||e.y<-22||e.y>H+22)continue;
     const boss=e.id==='crown',s=ALIENS[e.id],warning=e.phase==='warning'||(boss&&e.warning>0);
     if(warning){outline(c,px(e.x)-(boss?21:9),px(e.y)-(boss?15:7),boss?42:19,boss?30:15,Math.floor(time*14)%2?'#ffad8f':'#9e5d70');}
     // Alternate wing glyphs and thruster flicker are drawn on integer pixels.
     drawSprite(c,s,e.x,e.y,boss?2:1,e.hit>0,['dive','return','bonus'].includes(e.phase)?e.heading||0:0,boss?0:flapFrameAt(time*1000));
     if(e.phase==='dive'||e.phase==='return'){c.fillStyle='#c6a5ea';c.fillRect(px(e.x)-1,px(e.y)-8,3,2)}
     if(e.hp<e.maxHp&&!boss){c.fillStyle='#502840';c.fillRect(px(e.x)-5,px(e.y)-8,10,1);c.fillStyle='#e5b9da';c.fillRect(px(e.x)-5,px(e.y)-8,Math.ceil(10*e.hp/e.maxHp),1);}
   }
   for(const b of bolts){c.fillStyle='#4eb6cd';c.fillRect(px(b.x)-1,px(b.y)-4,3,9);c.fillStyle='#e1fff6';c.fillRect(px(b.x),px(b.y)-4,1,6)}
   for(const b of hostiles){c.fillStyle=b.color;c.fillRect(px(b.x)-1,px(b.y)-2,3,5);c.fillStyle='#ffedd1';c.fillRect(px(b.x),px(b.y)-1,1,2)}
   if(p&&p.respawn<=0){if(p.inv>0&&Math.floor(time*10)%2)c.globalAlpha=.36;
     drawSprite(c,SHIP,p.x,p.y,1);
     c.fillStyle=Math.floor(time*15)%2?'#66b2d4':'#ffbc78';c.fillRect(px(p.x)-3,p.y+7,2,2);c.fillRect(px(p.x)+2,p.y+7,2,2);
     if(p.flash>0){c.fillStyle='#f2fff4';c.fillRect(px(p.x)-1,p.y-10,3,3);}
     c.globalAlpha=1;
   }
   for(const f of fx){c.globalAlpha=Math.min(1,f.t/f.max*2);if(f.label)pixText(c,f.label,f.x,f.y,f.color,1,'center');else{c.fillStyle=f.color;c.fillRect(px(f.x),px(f.y),f.size,f.size)}c.globalAlpha=1;}
   hud(c);
   if(phase==='entry'){
     panel(c,90,102,204,32);pixText(c,'STAGE '+stage+' - '+STAGES[stage-1].name,W/2,109,'#f5e0ac',1,'center');
     pixText(c,STAGES[stage-1].bonus?'BONUS - SHOOT THE FLYBYS':'FLEET INCOMING',W/2,120,'#b2dece',1,'center');
   }else if(phase==='clear'){
     panel(c,87,96,210,36);pixText(c,STAGES[stage-1].bonus?'BONUS RUN COMPLETE':'SECTOR CLEAR',W/2,103,'#f5e0ac',1,'center');
     pixText(c,'CLEAR BONUS '+stageClearBonus,W/2,117,'#b2dece',1,'center');
   }
 }
 function drawAttract(c){
   background(c,attract,1);panel(c,20,16,344,185);
   pixText(c,"FELIX'S ARCADE / GALACTIC SECTOR",W/2,25,'#a7bedd',1,'center');
   pixText(c,'STAR',W/2,40,'#fce2a3',4,'center');pixText(c,'RUNNER',W/2,70,'#b3e9de',3,'center');
   drawSprite(c,ALIENS.moth,70,116+Math.sin(attract*3)*3,2);drawSprite(c,ALIENS.hornet,117,116+Math.sin(attract*3+1)*3,2);drawSprite(c,SHIP,W/2,118,2);
   drawSprite(c,ALIENS.crystal,267,116+Math.sin(attract*3+2)*3,2);drawSprite(c,ALIENS.sentinel,313,116+Math.sin(attract*3+3)*3,2);
   pixText(c,'6 SECTORS - THE CROWN FLEET AWAITS',W/2,139,'#c5c6ed',1,'center');
   pixText(c,'LEFT / RIGHT - HOLD A TO FIRE',W/2,151,'#abdbcf',1,'center');
   pixText(c,'PRESS START',W/2,166,Math.floor(attract*2)%2?'#c4a26d':'#fbe1a3',2,'center');
   pixText(c,'HIGH SCORE '+fmt(hi),W/2,191,'#a9ccdd',1,'center');
 }
 function draw(){
   if(!available()||!ctx)return false;const c=ctx;c.globalAlpha=1;c.imageSmoothingEnabled=false;
   if(mode==='title'||!p){drawAttract(c);return true}
   renderGame(c);
   if(mode!=='playing'){
     c.fillStyle='rgba(6,11,27,.78)';c.fillRect(0,TOP,W,H-TOP-13);panel(c,58,51,268,124);
     pixText(c,mode==='paused'?'PAUSED':mode==='won'?'SECTOR SAVED':'GAME OVER',W/2,62,mode==='lost'?'#f3aaba':'#fce3a7',3,'center');
     pixText(c,mode==='won'?'CROWN FLEET DEFEATED':mode==='lost'?'THE FLEET HOLDS THE SECTOR':'YOUR SHIP IS SAFE',W/2,92,'#b8dbdc',1,'center');
     pixText(c,'SCORE '+fmt(score)+'  BEST '+fmt(Math.max(score,hi)),W/2,109,'#f5d8aa',1,'center');
     pixText(c,'SHIPS DESTROYED '+kills+'  HIT '+formatRatio(shotStats),W/2,124,'#b8dbdc',1,'center');
     pixText(c,mode==='paused'?'START - RESUME':'START - PLAY AGAIN',W/2,147,'#f3dc9e',1,'center');
   }
   return true;
 }
 function dispose(){if(disposed)return false;disposed=true;enemies=[];bolts=[];hostiles=[];fx=[];ctx=null;return true;}
 function inspect(){return {state:getState(),player:p?{...p}:null,enemies:enemies.map(e=>({uid:e.uid,id:e.id,x:e.x,y:e.y,hp:e.hp,phase:e.phase,age:e.age,warning:e.warning})),bolts:bolts.map(b=>({...b})),hostiles:hostiles.map(b=>({...b})),counts:{enemies:enemies.length,bolts:bolts.length,hostiles:hostiles.length,effects:fx.length},bonusEscaped,stageClearBonus,disposed}}
 notify(true);
 return Object.freeze({getState,inspect,start,restart,setPaused,dispose,draw,update});
}
