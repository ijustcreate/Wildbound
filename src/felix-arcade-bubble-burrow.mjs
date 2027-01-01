// Bubble Burrow — original Wildbound single-screen platform cabinet.
// Projectile/large-bubble lifetime, buoyant wall-slide, enemy release and jump-
// on-bubble logic adapted from Francesco Cottone's Rogue Rogue, pinned
// https://github.com/kesiev/roguerogue/tree/57288064b08bb7a3ca2d9c49f3909d885c7bef0b
// Only code mechanics adapted; no external music, tiles, sprites or fonts.
/*
Copyright (c) 2022 Francesco Cottone, http://www.kesiev.com/

Permission is hereby granted, free of charge, to any person
obtaining a copy of this software and associated documentation
files (the "Software"), to deal in the Software without
restriction, including without limitation the rights to use,
copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the
Software is furnished to do so, subject to the following
conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES
OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT
HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR
OTHER DEALINGS IN THE SOFTWARE.
*/
import {drawArcadeSprite,drawArcadeTile,loadArcadeSpriteAtlas,loadArcadeTerrainAtlas} from './felix-arcade-sprite-art.mjs';
import {burrowTimeLimit,burrowRelics,burrowRelicCount,drawBurrowRelic,burrowVisualPlatform} from './felix-arcade-bubble-burrow-relics.mjs';
import {drawBurrowCaveEdges} from './felix-arcade-bubble-burrow-walls.mjs';
import {moveBubbleSpider,tickBubbleWebs,bubbleWebMovementFactor,clearBubbleSpiderMotion,restoreBubbleSpiderEnemy,restoreBubbleWebs,drawBubbleWebs,drawBubbleSpiderThread} from './felix-arcade-bubble-spider.mjs';

import {floatBubble,clusterBubbles,seatBubble,bubbleHalfWidth,bubbleHalfHeight,bubbleTouchRange} from './felix-arcade-bubble-cluster.mjs';

export const BUBBLE_BURROW_WIDTH=384,BUBBLE_BURROW_HEIGHT=216;
const W=BUBBLE_BURROW_WIDTH,H=BUBBLE_BURROW_HEIGHT,LEFT=17,RIGHT=367,TOP=29,BOTTOM=208;
const SPEED=102,ENEMY_SPEED=.88,GRAVITY=725,JUMP=-260,SHOT_SPEED=208,SHOT_LENGTH=.34,EMPTY_BUBBLE_TIMER=3.4,BUBBLE_TIMER=5.4,GRACE=.20,STEP=1/120;
const MAX_BUBBLES=32,TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),finite=x=>Number.isFinite(Number(x))?Number(x):0;
const sign=(n,fallback=1)=>Math.sign(n)||fallback;
/** Stick and D-pad share an eight-way sector. Releasing directional input
 * shoots horizontally in the remembered facing; Up itself never jumps. */
export function bubbleBurrowAim(input={},facing=1){
 const x=clamp(finite(input.x),-1,1),y=clamp(finite(input.y),-1,1);
 if(Math.hypot(x,y)<.32)return {x:sign(facing),y:0};
 const oct=((Math.round(Math.atan2(y,x)/(Math.PI/4))%8)+8)%8;
 const d=Math.SQRT1_2;
 return [{x:1,y:0},{x:d,y:d},{x:0,y:1},{x:-d,y:d},{x:-1,y:0},{x:-d,y:-d},{x:0,y:-1},{x:d,y:-d}][oct];
}
const jumping=input=>!!(input.secondary||input.jump);
const shooting=input=>!!(input.action||input.fire||input.shoot);
function rng(seed){let n=seed>>>0;const f=()=>{n=(n+0x6d2b79f5)>>>0;let t=n;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};f.state=()=>n;return f;}
const pal=[
 {sky:'#141f37',wall:'#263953',edging:'#66ae9b',grass:'#73c4ae',deep:'#20354a',accent:'#acded0',tile:'moss_stones',flower:'#eae0b4'},
 {sky:'#19233b',wall:'#344064',edging:'#9a83c0',grass:'#c5ace2',deep:'#29364d',accent:'#d8c1ec',tile:'paving2',flower:'#e9cd9d'},
 {sky:'#122e38',wall:'#284d51',edging:'#6bbca7',grass:'#a9e0b2',deep:'#22404b',accent:'#bbf5cd',tile:'moss_stones',flower:'#a2dde9'},
 {sky:'#282236',wall:'#4c3853',edging:'#be8f78',grass:'#e3b58a',deep:'#3c3046',accent:'#f1c79b',tile:'paving',flower:'#edc2cc'},
 {sky:'#182a46',wall:'#334b6d',edging:'#88bdd8',grass:'#b8f1f2',deep:'#253a57',accent:'#c7eafd',tile:'stone_path',flower:'#eacdfa'},
 {sky:'#2b203f',wall:'#4b3a60',edging:'#c6a4df',grass:'#e4b8fa',deep:'#352747',accent:'#f8ccf6',tile:'border_stones',flower:'#ffe4ac'}
];
const P=(x1,x2,y)=>({x:x1,w:x2-x1,y});
const E=(id,x,y,dir=1)=>({id,x,y,dir});
const rawLevels=[
 {name:'MOSSY ENTRY',platforms:[P(17,154,199),P(176,367,199),P(46,150,163),P(231,337,163),P(126,258,125),P(37,136,87),P(248,347,87),P(136,246,54)],enemies:[E('skeleton',98,199,-1),E('skeleton',263,199,-1),E('skeleton',270,163,-1)]},
 {name:'LANTERN STAIRS',platforms:[P(17,166,199),P(195,367,199),P(78,223,162),P(247,367,148),P(18,104,123),P(142,282,108),P(247,360,67),P(54,161,72)],enemies:[E('skeleton',291,199,-1),E('slime',133,162,1),E('skeleton',297,148,-1),E('slime',92,72,1)]},
 {name:'ROOT BRIDGES',platforms:[P(17,145,199),P(175,367,199),P(48,133,159),P(162,260,168),P(290,367,153),P(17,103,120),P(117,232,121),P(253,347,106),P(58,157,70),P(199,310,65)],enemies:[E('slime',94,199,1),E('spider',328,153,-1),E('skeleton',210,168,-1),E('bat',100,112,1),E('slime',287,106,1)]},
 {name:'EMBER DEN',platforms:[P(17,173,199),P(210,367,199),P(17,106,157),P(132,251,165),P(272,367,157),P(72,179,119),P(204,313,119),P(17,91,79),P(135,247,77),P(293,367,77)],enemies:[E('imp',298,105,-1),E('spider',158,165,1),E('skeleton',302,199,-1),E('slime',56,157,1),E('bat',113,81,1)]},
 {name:'FROST GALLERY',platforms:[P(17,143,199),P(171,367,199),P(54,149,164),P(209,310,162),P(17,92,126),P(118,245,124),P(269,367,119),P(55,154,84),P(181,285,81),P(301,367,53)],enemies:[E('golem',255,199,-1),E('skeleton',78,164,1),E('spider',267,162,-1),E('bat',324,88,-1),E('imp',129,93,1),E('slime',285,119,1)]},
 {name:'PEARLKEEPER',platforms:[P(17,160,199),P(185,367,199),P(32,142,159),P(242,352,159),P(139,247,123),P(39,146,87),P(238,345,87),P(140,247,52)],enemies:[E('beholder',250,132,-1),E('golem',289,199,-1),E('spider',112,199,1),E('imp',86,88,1)]},
];
const levels=rawLevels.map(l=>({...l,platforms:l.platforms.flatMap(p=>{
 if(p.y!==199||p.x+p.w<=284||p.x>=308)return [p];
 const out=[];
 if(p.x<284)out.push(P(p.x,284,p.y));
 if(p.x+p.w>308)out.push(P(308,p.x+p.w,p.y));
 return out;
})}));
export const BUBBLE_BURROW_LEVELS=Object.freeze(levels.map(l=>Object.freeze({name:l.name,platforms:l.platforms.map(p=>Object.freeze({...p})),enemies:l.enemies.map(e=>Object.freeze({...e}))})));
const specs={slime:{speed:26,jump:-184,h:11,hw:6},skeleton:{speed:33,jump:-215,h:17,hw:7},spider:{speed:45,jump:-216,h:9,hw:8},bat:{speed:39,fly:true,h:11,hw:7},imp:{speed:43,fly:true,h:15,hw:7},golem:{speed:22,jump:-195,h:24,hw:10,armor:2},beholder:{speed:35,fly:true,h:20,hw:11,armor:4,boss:true}};
// Maximum nontransparent atlas bounds across all four walk frames in
// both side views. Preserve active-enemy scale while giving the whole
// silhouette, including the shake animation, safe room inside the shell.
const CAPTURE_BOUNDS={skeleton:[10,8,23,29],slime:[7,16,26,27],spider:[3,18,30,31],bat:[10,13,23,31],imp:[9,7,24,30],golem:[9,6,24,30],beholder:[7,6,26,30]};
const enemyScale=id=>id==='beholder'?1.18:id==='golem'?1.25:1;
// Pixel-fit shell envelopes measured against all 8 visible walk poses of
// each native sprite at its original scale, with 1px agitation and 1px rim
// clearance. Tall skeletons/wards are oval; wide spiders/slimes need a
// horizontal film. No change to the enemy sprite's active or captive scale.
const CAPTURE_SHELL={skeleton:[10,14],slime:[13,8],spider:[19,11],bat:[10,13],imp:[11,16],golem:[13,20],beholder:[14,20]};
export function bubbleBurrowCaptureProfile(id){const [l,t,r,b]=CAPTURE_BOUNDS[id]||[8,8,24,28],scale=enemyScale(id),[rx,ry]=CAPTURE_SHELL[id]||[12,14];return {scale,feet:(27-(t+b)/2)*scale,xShift:(16-(l+r)/2)*scale,rx,ry,radius:Math.max(rx,ry)};}
const STAGE_CURRENT=[0,-4,7,-8,3,7];
const STAGE_HINT=['STOMP CAPTIVE BUBBLES','BUBBLES DRIFT WEST','BUBBLES DRIFT EAST','HOT AIR RISES FAST','SLOW COLD BUBBLES','BREAK FOUR WARDS'];
const fruitColors=['#ffc47f','#ef8fbc','#8bdcc2','#dba3ff','#fff0a7'];
const fmt=n=>String(Math.max(0,Math.floor(n))).padStart(6,'0');
const letters={A:'01110/10001/10001/11111/10001/10001/10001',B:'11110/10001/10001/11110/10001/10001/11110',C:'01111/10000/10000/10000/10000/10000/01111',D:'11110/10001/10001/10001/10001/10001/11110',E:'11111/10000/10000/11110/10000/10000/11111',F:'11111/10000/10000/11110/10000/10000/10000',G:'01111/10000/10000/10111/10001/10001/01111',H:'10001/10001/10001/11111/10001/10001/10001',I:'111/010/010/010/010/010/111',J:'00111/00010/00010/00010/10010/10010/01100',K:'10001/10010/10100/11000/10100/10010/10001',L:'10000/10000/10000/10000/10000/10000/11111',M:'10001/11011/10101/10101/10001/10001/10001',N:'10001/11001/10101/10011/10001/10001/10001',O:'01110/10001/10001/10001/10001/10001/01110',P:'11110/10001/10001/11110/10000/10000/10000',Q:'01110/10001/10001/10001/10101/10010/01101',R:'11110/10001/10001/11110/10100/10010/10001',S:'01111/10000/10000/01110/00001/00001/11110',T:'11111/00100/00100/00100/00100/00100/00100',U:'10001/10001/10001/10001/10001/10001/01110',V:'10001/10001/10001/10001/10001/01010/00100',W:'10001/10001/10001/10101/10101/11011/10001',X:'10001/10001/01010/00100/01010/10001/10001',Y:'10001/10001/01010/00100/00100/00100/00100',Z:'11111/00001/00010/00100/01000/10000/11111','0':'01110/10001/10011/10101/11001/10001/01110','1':'010/110/010/010/010/010/111','2':'01110/10001/00001/00010/00100/01000/11111','3':'11110/00001/00001/01110/00001/00001/11110','4':'00010/00110/01010/10010/11111/00010/00010','5':'11111/10000/10000/11110/00001/00001/11110','6':'01110/10000/10000/11110/10001/10001/01110','7':'11111/00001/00010/00100/01000/01000/01000','8':'01110/10001/10001/01110/10001/10001/01110','9':'01110/10001/10001/01111/00001/00001/01110',':':'0/1/1/0/1/1/0','/':'00001/00001/00010/00100/01000/10000/10000','-':'000/000/000/111/000/000/000','+':'000/010/010/111/010/010/000','!':'1/1/1/1/1/0/1','.':'0/0/0/0/0/1/1',"'":'1/1/0/0/0/0/0','?':'11110/00001/00010/00100/00100/00000/00100',' ':'000/000/000/000/000/000/000'};
const glyph=Object.fromEntries(Object.entries(letters).map(([k,v])=>[k,v.split('/')]));
function text(c,v,x,y,color='#e9f2df',size=1,align='left'){v=String(v).toUpperCase();let w=[...v].reduce((t,k)=>t+((glyph[k]||glyph['?'])[0].length+1)*size,0)-size;if(align==='center')x-=w/2;if(align==='right')x-=w;x=Math.round(x);y=Math.round(y);c.fillStyle=color;for(const k of v){const g=glyph[k]||glyph['?'];for(let i=0;i<7;i++)for(let j=0;j<g[i].length;j++)if(g[i][j]==='1')c.fillRect(x+j*size,y+i*size,size,size);x+=(g[0].length+1)*size;}}
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function poly(c,pts,color){c.beginPath();c.fillStyle=color;pts.forEach((p,i)=>i?c.lineTo(Math.round(p[0]),Math.round(p[1])):c.moveTo(Math.round(p[0]),Math.round(p[1])));c.closePath();c.fill();}
function overlaps(p,e,r=0){return Math.abs(p.x-e.x)<(p.hw||0)+(e.hw||0)+r&&p.y>e.y-e.h-r&&p.y-p.h<e.y+r;}
function nearBubble(p,b){return Math.abs(p.x-b.x)<p.hw+bubbleHalfWidth(b)&&p.y>b.y-bubbleHalfHeight(b)&&p.y-p.h<b.y+bubbleHalfHeight(b);}
// The art extends edge shelves to the cabinet border. Collision must
// cover that same short wrap corridor, never inventing central platforms.
function inPlatform(x,hw,p){const l=p.x<=LEFT+1?LEFT-8:p.x,r=p.x+p.w>=RIGHT-1?RIGHT+8:p.x+p.w;return x+hw>l&&x-hw<r;}
function wrapHorizontal(o){if(o.x>RIGHT+7)o.x=LEFT-5;else if(o.x<LEFT-7)o.x=RIGHT+5;}
function addWrap(o){
 // Adapted from MIT Rogue Rogue applyVerticalWarp and fixXSprite. The
 // original vertically wraps actors through open corridors. Wildbound
 // uses the local arena and also a left/right lane at each height.
 wrapHorizontal(o);
 if(o.y>BOTTOM+13)o.y=TOP+2;else if(o.y<TOP-18)o.y=BOTTOM-10;
}
function bottomSurface(x,hw,from,to,platforms,ignoreY=null){
 let best=Infinity;for(const p of platforms)if(p.y!==ignoreY&&from<=p.y+.1&&to>=p.y&&inPlatform(x,hw,p))best=Math.min(best,p.y);
 return Number.isFinite(best)?best:null;
}
function footMove(o,dt,platforms){
 // Resolve horizontal wrapping before downward support, so the actor
 // lands on the visible destination shelf on the same simulation step.
 wrapHorizontal(o);
 const was=o.y;o.vy=Math.min(285,o.vy+GRAVITY*dt);o.y+=o.vy*dt;
 let landed=false;if(o.vy>=0){const y=bottomSurface(o.x,o.hw,was,o.y,platforms,o.dropY??null);if(y!==null){o.y=y;o.vy=0;landed=true;}}
 if(o.dropY!=null&&o.y>o.dropY+3)o.dropY=null;
 o.grounded=landed;addWrap(o);return landed;
}
function bubbleSprite(c,b,clock,atlas){
 const x=Math.round(b.x),y=Math.round(b.y),filled=!!b.enemy,fit=filled?bubbleBurrowCaptureProfile(b.enemy.id):null,r=b.r;
 let border=filled?'#91f6d6':'#89d8eb',dark=filled?'#386f7d':'#315e8a';
 if(filled&&b.life<1.6){border=Math.floor(clock*12)%2?'#ffe1a4':'#9cead6';dark='#795d79';}
 // stepped octagonal bubble; hollow centre preserves the actual trapped sprite.
 const press=!filled&&b.phase==='float'&&b.filmPress>.35?1:0,side=Math.abs(b.filmContactX||0)>=Math.abs(b.filmContactY||0),rx=(fit?.rx??r)-(press&&side?1:0),ry=(fit?.ry??r)-(press&&!side?1:0);
 const dx=Math.max(2,(filled?Math.ceil(rx*.65):Math.floor(rx*.48))),dy=Math.max(2,(filled?Math.ceil(ry*.65):Math.floor(ry*.48))),d=Math.max(2,Math.floor(r*.48)),pts=[[x-dx,y-ry],[x+dx,y-ry],[x+rx,y-dy],[x+rx,y+dy],[x+dx,y+ry],[x-dx,y+ry],[x-rx,y+dy],[x-rx,y-dy]];
 c.globalAlpha=filled?.30:.18;poly(c,pts,filled?'#73e4b4':'#6ddafb');c.globalAlpha=1;
 for(let i=0;i<pts.length;i++){const a=pts[i],q=pts[(i+1)%pts.length];c.beginPath();c.strokeStyle=i<3?border:dark;c.lineWidth=1;c.moveTo(a[0]+.5,a[1]+.5);c.lineTo(q[0]+.5,q[1]+.5);c.stroke();}
 if(filled){
  const e=b.enemy;
  const wiggle=Math.round(Math.sin(clock*(b.life<1.6?25:19)+(b.uid||0)*1.7)),bob=Math.round(Math.sin(clock*25+(b.uid||0))*.8);
  if(!drawArcadeSprite(c,atlas,{id:e.id,x:x+fit.xShift+wiggle,y:y+fit.feet+bob,direction:e.dir>0?6:2,scale:fit.scale,action:'walk',frame:Math.floor(clock*11+(b.uid||0))})){
   fallback(c,{...e,x:x+wiggle,y:y+e.h*.5+bob});
  }
 }
 rect(c,x-dx,y-ry+2,Math.max(2,dx),1,'#efffff');rect(c,x-rx+2,y-dy,1,2,'#c6f6fa');
 rect(c,x+dx-1,y+ry-2,2,1,'#cab9e9');
 if(press){const hx=Math.round(Math.sign(b.filmContactX||0)*(rx-1)),hy=Math.round(Math.sign(b.filmContactY||0)*(ry-1));if(side)rect(c,x+hx,y-1,1,3,'#c0e9eb');else rect(c,x-1,y+hy,3,1,'#c0e9eb');}
 if(filled){const width=Math.max(1,Math.round((rx*1.3)*clamp(b.life/BUBBLE_TIMER,0,1)));rect(c,x-Math.round(rx*.65),y+ry+2,Math.round(rx*1.3),1,'#203d4f');rect(c,x-Math.round(rx*.65),y+ry+2,width,1,b.life<1.6?'#f5ad92':'#85dfc1');}

}
function drawHeart(c,x,y,active){poly(c,[[x,y+1],[x+2,y],[x+4,y+2],[x+6,y],[x+8,y+1],[x+8,y+4],[x+4,y+8],[x,y+4]],active?'#ef8e9f':'#526074');if(active)rect(c,x+1,y+1,2,1,'#ffccd0');}
function fallback(c,a,hero=false){const x=Math.round(a.x),y=Math.round(a.y),h=a.h||15;let color=hero?'#7bb49a':'#a2c2a0';rect(c,x-5,y-h+3,10,h-6,color);rect(c,x-4,y-h,8,6,hero?'#b37355':'#7e8890');rect(c,x-2,y-h+3,2,2,'#f2d6a7');rect(c,x+2,y-h+3,1,1,'#18283e');rect(c,x-4,y-4,3,4,'#b48c73');rect(c,x+1,y-4,3,4,'#aab4aa');}
function platformArt(c,terrain,t,p){
 const h=10;
 rect(c,p.x,p.y,p.w,h,t.deep);
 if(terrain){
  c.save();c.beginPath();c.rect(p.x,p.y,p.w,h);c.clip();for(let x=p.x;x<p.x+p.w;x+=16)drawArcadeTile(c,terrain,{id:t.tile,x,y:p.y-2,scale:1});c.restore();
  c.globalAlpha=.38;rect(c,p.x,p.y,p.w,h,t.wall);c.globalAlpha=1;
 }
 rect(c,p.x,p.y,p.w,2,t.edging);rect(c,p.x+1,p.y,p.w-2,1,t.grass);rect(c,p.x,p.y+h-1,p.w,1,t.deep);
 for(let x=p.x+5;x<p.x+p.w-5;x+=23){
  rect(c,x,p.y+3,3,1,t.edging);rect(c,x+3,p.y+7,6,1,t.deep);
  // Texture follows the visible ledge thickness, not the collision edge.
  if(t.tile==='moss_stones'){rect(c,x+1,p.y+1,8,2,t.grass);rect(c,x+3,p.y+3,2,3,t.edging);}
  else if(t.tile==='stone_path'){rect(c,x+5,p.y+2,3,5,t.edging);rect(c,x+6,p.y+7,1,2,t.grass);}
  else{rect(c,x+2,p.y+5,7,1,t.wall);rect(c,x+8,p.y+5,1,3,t.deep);}
 }
}
export function createBubbleBurrowGame({canvas=null,seed=0x373cd31,highScore=0,onStateChange=null,onSound=null,assets=null,rules={}}={}){
 const initialSeed=finite(seed)>>>0;
 const limit=clamp(Math.floor(finite(rules.stageLimit)||levels.length),1,levels.length);
 let ctx=canvas?.getContext?.('2d')||null,atlas=assets?.atlas||null,terrain=assets?.terrain||null,disposed=false;
 if(canvas){canvas.width=W;canvas.height=H;if(ctx)ctx.imageSmoothingEnabled=false;}
 const pending=[];
 if(canvas&&!atlas)pending.push(loadArcadeSpriteAtlas().then(a=>{if(!disposed)atlas=a}).catch(()=>{}));
 if(canvas&&!terrain)pending.push(loadArcadeTerrainAtlas().then(a=>{if(!disposed)terrain=a}).catch(()=>{}));
 const assetsReady=Promise.allSettled(pending);
 const emit=id=>{try{onSound?.(id)}catch{}};
 let high=Math.max(0,Math.floor(finite(highScore))),random=rng(initialSeed),mode='title',stage=1,score=0,lives=4,clock=0,elapsed=0,stageTime=0,combo=0,bestCombo=0,comboTime=0,cleared=0,bounces=0,extraAt=5000,timeLeft=burrowTimeLimit(1),relicMask=0,foesCleared=false;
 let player=null,enemies=[],bubbles=[],fruits=[],fireballs=[],fx=[],webs=[],uid=0,roundClear=0,shotCooldown=0,prevJump=false,sig='',banner='',bannerTime=0;
 let platformList=levels[0].platforms;const filmScratch=[];
 const alive=()=>enemies.filter(e=>e.status!=='dead');
 function getState(){return {title:'BUBBLE BURROW',mode,score,highScore:high,lives,stage,level:stage,totalStages:limit,stageName:levels[stage-1]?.name||levels[0].name,
  time:elapsed,stageTime,timeLeft,timeLimit:burrowTimeLimit(stage),relics:burrowRelicCount(relicMask),totalRelics:3,foesCleared,exitReady:foesCleared&&relicMask===7,enemies:alive().length,remaining:alive().length,trapped:enemies.filter(e=>e.status==='trapped').length,cleared,combo,bestCombo,bounces,hp:lives,maxHp:5,roundClearing:roundClear>0,hurried:timeLeft<=20};}
 function notify(force=false){if(disposed||!onStateChange)return;const s=getState(),key=JSON.stringify([s.mode,s.score,s.highScore,s.lives,s.stage,s.remaining,s.trapped,s.combo,s.bestCombo,s.roundClearing,s.hurried,s.relics,s.foesCleared,Math.ceil(s.timeLeft),Math.floor(s.time)]);if(force||key!==sig){sig=key;onStateChange(s);}}
 function addScore(n){score+=n;high=Math.max(high,score);while(score>=extraAt){if(lives<5){lives++;emit('extra-life');banner='EXTRA LIFE';bannerTime=1.4;}extraAt+=5000;}}
 function initPlayer(inv=1.7,center=false){
  let x=42,y=199;
  if(center){
   const midX=W/2,midY=(TOP+BOTTOM)/2;
   const ledge=platformList.filter(p=>p.y<199).sort((a,b)=>{
    const dist=p=>Math.abs(p.y-midY)+Math.abs(clamp(midX,p.x+7,p.x+p.w-7)-midX)*1.4;
    return dist(a)-dist(b)
   })[0];
   if(ledge){
    y=ledge.y;const cx=clamp(midX,ledge.x+8,ledge.x+ledge.w-8);
    const candidates=[cx,cx-16,cx+16,cx-32,cx+32].map(q=>clamp(q,ledge.x+8,ledge.x+ledge.w-8));
    const safety=q=>Math.min(32,...enemies.filter(e=>e.status==='active').map(e=>Math.hypot(e.x-q,(e.y-y)*1.4)))-Math.abs(q-midX)*.18;
    x=candidates.sort((a,b)=>safety(b)-safety(a))[0];
   }
  }
  player={x,y,hw:6,h:17,vx:0,vy:0,grounded:true,dir:1,inv,coyote:.10,jumpBuffer:0,attack:0,walk:0};shotCooldown=0;
 }
 function spawnEnemy(desc){const def=specs[desc.id],ground=desc.y===199&&!def.fly?platformList.filter(p=>p.y===199).map(p=>clamp(desc.x,p.x+def.hw,p.x+p.w-def.hw)).sort((a,b)=>Math.abs(a-desc.x)-Math.abs(b-desc.x))[0]:desc.x;return {...desc,x:ground??desc.x,uid:++uid,status:'active',h:def.h,hw:def.hw,vy:0,vx:0,grounded:!def.fly,move:0,angry:false,armor:def.armor||1,flash:0,stun:0,jumpWait:1+random()*.9,phase:random()*TAU};}
 function startStage(n){
  stage=n;timeLeft=burrowTimeLimit(n);relicMask=0;foesCleared=false;stageTime=roundClear=combo=comboTime=0;bubbles=[];fruits=[];fireballs=[];fx=[];webs=[];platformList=levels[n-1].platforms;
  enemies=levels[n-1].enemies.map(spawnEnemy);initPlayer(1.9);banner=levels[n-1].name;bannerTime=1.35;prevJump=false;emit('start');notify(true);
 }
 function start(newSeed=initialSeed){if(disposed)return false;emit('stop');random=rng(finite(newSeed)>>>0);mode='playing';elapsed=score=cleared=bestCombo=bounces=0;lives=4;uid=0;extraAt=5000,timeLeft=burrowTimeLimit(1),relicMask=0,foesCleared=false;sig='';startStage(1);return true;}
 function restart(){return start();}
 function continueRun(){if(disposed||mode!=='lost')return false;emit('stop');lives=4;mode='playing';if(timeLeft<=0)timeLeft=burrowTimeLimit(stage);initPlayer(2.5,true);prevJump=false;show('CONTINUE!',1);notify(true);return true;}
 function setPaused(value=true){if(disposed)return false;if(value&&mode==='playing'){mode='paused';emit('stop');notify(true);return true;}if(!value&&mode==='paused'){mode='playing';notify(true);return true;}return false;}
 function spark(x,y,color,count=8){
  for(let i=0;i<count&&fx.length<100;i++){const angle=TAU*i/count;fx.push({x,y,vx:Math.cos(angle)*(22+i*2),vy:Math.sin(angle)*(22+i*2),t:.3+(i%3)*.06,color});}
 }
 function show(s,t=.9){banner=s;bannerTime=t;}
 function takeHit(){
  if(player.inv>0||roundClear>0||mode!=='playing')return;
  lives--;emit('hit');combo=comboTime=0;spark(player.x,player.y-9,'#ee9aab',14);
  if(lives<=0){mode='lost';emit('lose');show('OUT OF LIVES',2);notify(true);return;}
  initPlayer(2.2,true);show('TRY AGAIN',.8);notify(true);
 }
 function stageTimeout(){
  if(roundClear>0||mode!=='playing')return;
  lives--;emit('timeout');combo=comboTime=0;spark(player.x,player.y-9,'#efb68d',14);
  if(lives<=0){mode='lost';emit('lose');show('TIME UP!',2);notify(true);return;}
  timeLeft=burrowTimeLimit(stage);initPlayer(2.2,true);show('TIME UP -1 LIFE',1.35);notify(true);
 }
 function collectRelics(){
  for(const r of burrowRelics(stage))if(!(relicMask&(1<<r.id))&&overlaps(player,r,2)){
   emit('relic');relicMask|=1<<r.id;addScore(r.value);timeLeft=Math.min(burrowTimeLimit(stage),timeLeft+r.seconds);spark(r.x,r.y-6,r.colors[2],10);
   show('RELIC +'+r.value+' / +'+r.seconds+'S',.95);
   if(relicMask===7){addScore(500);timeLeft=Math.min(burrowTimeLimit(stage),timeLeft+6);show('ALL RELICS +500',1.5);}
   notify(true);
  }
 }
 function shot(input={}){
  if(bubbles.length>=MAX_BUBBLES||roundClear>0)return;
  const aim=bubbleBurrowAim(input,player.dir),dx=aim.x,dy=aim.y;
  const b={uid:++uid,x:player.x+dx*6,y:player.y-9+dy*6,vx:dx*SHOT_SPEED,vy:dy*SHOT_SPEED,r:5,life:SHOT_LENGTH,grace:GRACE,phase:'shot',side:player.dir,enemy:null,dead:false};
  bubbles.push(b);emit('shot');player.attack=.15;shotCooldown=.20;
  // A point-blank puff can catch a foe before body damage is resolved.
  for(const e of enemies)if(e.status==='active'&&Math.abs(e.x-b.x)<e.hw+b.r+2&&b.y>e.y-e.h-b.r&&b.y<e.y+b.r){if(trap(b,e))break;}
 }
 function intoBubble(b,e=null){
  // Rogue Rogue small-bubble projectile becomes a large bubble on hit,
  // wall or lifetime expiry; new large bubble starts buoyant/invulnerable.
  b.phase='float';const fit=e?bubbleBurrowCaptureProfile(e.id):null;b.r=fit?.radius??9;b.rx=fit?.rx??9;b.ry=fit?.ry??9;if(fit){b.x=clamp(b.x,LEFT+b.rx,RIGHT-b.rx);b.y=clamp(e.y-fit.feet,TOP+b.ry+3,BOTTOM-b.ry);}b.life=e?BUBBLE_TIMER:EMPTY_BUBBLE_TIMER;b.vx=0;b.vy=-24;b.grace=GRACE;b.enemy=e;b.side=random()<.5?-1:1;b.filmAge=0;b.filmSeated=seatBubble(b,platformList);
  if(e){emit('trap');clearBubbleSpiderMotion(e);e.fireTell=false;e.status='trapped';e.x=b.x;e.y=b.y+fit.feet;show('TRAPPED!',.45);}
 }
 function trap(b,e){
  if(e.status!=='active'||e.flash>0)return false;
  // Shield-bearing foes need successive real hits before entrapment.
  if(e.armor>1){emit('armor');e.armor--;e.flash=.28;e.stun=.32;e.weak=true;spark(e.x,e.y-e.h/2,'#f0cf8c',14);show(e.id==='golem'?'ARMOR CRACKED!':'WARD BROKEN!',.85);intoBubble(b);return true;}
  intoBubble(b,e);return true;
 }
 function planEscapeLanding(e){
  const options=platformList.filter(p=>p.y>=e.y-.3);
  const candidates=options.length?options:platformList.filter(p=>p.y===199);
  let best=null,cost=Infinity;
  for(const p of candidates){
   const x=clamp(e.x,p.x+Math.min(e.hw,p.w/2),p.x+p.w-Math.min(e.hw,p.w/2));
   const d=Math.max(0,p.y-e.y)+Math.abs(x-e.x)*2.2;
   if(d<cost){best={x,y:p.y};cost=d}
  }
  return best||{x:clamp(e.x,LEFT+8,RIGHT-8),y:199};
 }
 function release(b){
  if(b.enemy){
   const e=b.enemy;emit('escape');e.status='active';e.angry=true;e.x=b.x;
   // Release at the captive's visible location, not its original spawn.
   // Land on an actual ledge; if above a floor gap, steer toward its edge.
   e.y=Math.min(198.9,b.y+bubbleBurrowCaptureProfile(e.id).feet);e.vy=30;e.flash=.22;e.stun=.24;e.grounded=false;
   clearBubbleSpiderMotion(e);e.crawl=null;e.crawlAngle=0;e.escapeFall=true;e.escapeLanding=planEscapeLanding(e);show('BURST - ESCAPED!',1);
   spark(b.x,b.y,'#e7ae78',13);spark(b.x,b.y,'#b9d8e2',8);
  }else spark(b.x,b.y,'#a8d6f2',5);
  b.dead=true;
 }
 function fallEscaped(e,dt){
  const landing=e.escapeLanding||planEscapeLanding(e);
  e.x+=clamp(landing.x-e.x,-72*dt,72*dt);e.vy=Math.min(245,e.vy+GRAVITY*dt);e.y+=e.vy*dt;
  if(e.y>=landing.y){
   e.y=landing.y;
   if(Math.abs(e.x-landing.x)<.6){
    e.vy=0;e.grounded=!specs[e.id].fly;e.escapeFall=false;delete e.escapeLanding;e.stun=Math.max(e.stun,.12);
   }
  }
 }
 function pop(b,allowChain=true){
  if(b.dead||b.phase!=='float'||b.grace>0)return false;
  b.dead=true;emit('pop');spark(b.x,b.y,b.enemy?'#9fe6ba':'#b8ecf7',b.enemy?12:5);
  if(b.enemy&&b.enemy.status==='trapped'){
   const e=b.enemy;e.status='dead';combo=comboTime>0?combo+1:1;comboTime=1.6;player.inv=Math.max(player.inv,.20);bestCombo=Math.max(bestCombo,combo);
   const n=(e.id==='beholder'?1300:e.id==='golem'?350:150)*Math.min(5,combo);addScore(n);
   if(fruits.length<20)fruits.push({x:b.x,y:b.y+3,vy:-32,hw:3,h:7,t:8,color:fruitColors[(e.uid+stage)%fruitColors.length],value:e.id==='beholder'?600:90+combo*25});
   if(combo>1){emit('chain');show('CHAIN X'+combo,.85);}else show('POP +'+n,.65);
   // Upstream onPop kill/combo bonus sequence adapted to a close-range
   // burst that may also open neighboring established trapped bubbles.
   if(allowChain)for(const other of bubbles)if(other!==b&&other.enemy&&Math.hypot(other.x-b.x,other.y-b.y)<bubbleTouchRange(b,other)+4)pop(other,false);
  }else addScore(5);
  return true;
 }
 function movePlayer(dt,input,jumpEdge,jumpHeld){
  const p=player,x=finite(input.x);p.inv=Math.max(0,p.inv-dt);p.attack=Math.max(0,p.attack-dt);p.jumpBuffer=Math.max(0,p.jumpBuffer-dt);p.coyote=Math.max(0,p.coyote-dt);
  p.vx=Math.abs(x)>.18?clamp(x,-1,1)*SPEED*bubbleWebMovementFactor(p,webs):0;if(Math.abs(p.vx)>1)p.dir=sign(p.vx,p.dir);
  p.x+=p.vx*dt;const walkBefore=p.walk;p.walk+=Math.abs(p.vx)*dt*.12;if(p.grounded&&Math.floor(walkBefore/4)!==Math.floor(p.walk/4))emit('step');
  if(p.grounded)p.coyote=.105;
  if(jumpEdge)p.jumpBuffer=.12;
  if(jumpEdge&&jumping(input)&&finite(input.y)>.55&&p.grounded&&p.y<198){
   emit('drop');p.dropY=p.y;p.y+=1;p.vy=64;p.grounded=false;p.coyote=p.jumpBuffer=0;show('DROP THROUGH',.55);spark(p.x,p.y,'#9bc9ba',5);
  }
  if(p.jumpBuffer>0&&p.coyote>0){emit('jump');p.vy=JUMP;p.grounded=false;p.coyote=p.jumpBuffer=0;}
  // Every jump edge completes a full arc even when the cabinet deck emits a
  // brief touch pulse. Holding the button is only needed for a bubble bounce.
  const oldY=p.y;footMove(p,dt,platformList);
  for(const b of bubbles)if(!b.dead&&b.phase==='float'&&b.grace<=0){
   // Rogue Rogue large bubble contact: held jump on a bottom collision lets
   // the hero jump over it instead of popping it. All other contact pops.
   if(jumpHeld&&p.vy>=0&&oldY<=b.y-bubbleHalfHeight(b)+2&&p.y>=b.y-bubbleHalfHeight(b)&&Math.abs(p.x-b.x)<p.hw+bubbleHalfWidth(b)*.72){
    p.y=b.y-bubbleHalfHeight(b);p.vy=JUMP*.78;p.coyote=0;b.grace=.12;bounces++;emit('bounce');
   }else if(nearBubble(p,b)&&!(jumpHeld&&p.vy<0))pop(b);
  }
  shotCooldown=Math.max(0,shotCooldown-dt);if(shooting(input)&&shotCooldown<=0)shot(input);
 }
 // Ground enemies patrol real ledge endpoints, not the player center.
 function support(e){return platformList.find(q=>Math.abs(e.y-q.y)<.6&&e.x>=q.x-e.hw&&e.x<=q.x+q.w+e.hw);}
 function patrol(e,dt,speed){
  const ledge=e.grounded?support(e):null;
  if(ledge){
   const margin=Math.min(e.hw,ledge.w/2),lo=ledge.x+margin,hi=ledge.x+ledge.w-margin;
   const next=e.x+e.dir*speed*dt;
   if(next<lo||next>hi){
    if(e.id==='slime'&&e.jumpWait<=0&&!(next<lo&&ledge.x<=LEFT||next>hi&&ledge.x+ledge.w>=RIGHT)){
     e.vy=-80;e.grounded=false;e.dropY=ledge.y;e.x+=e.dir*speed*dt;e.jumpWait=2+random()*2;
    }else{e.x=clamp(next,lo,hi);e.dir=-e.dir;}
   }else e.x=next;
  }else e.x+=e.dir*speed*dt;
  footMove(e,dt,platformList);
 }
 // Surface crawling and vertical silk behavior share native ledge collision.
 function crawlSpider(e,dt,speed){moveBubbleSpider(e,dt,speed,{player,platforms:platformList,webs,support,footMove});}

 function shootImp(e){
  if(fireballs.length>=12)return;
  const x=e.x+e.dir*7,y=e.y-e.h*.55,dx=player.x-x,dy=player.y-player.h*.5-y,d=Math.hypot(dx,dy)||1;
  fireballs.push({x,y,vx:dx/d*88,vy:dy/d*88,life:2.8});emit('fireball');
  spark(x,y,'#ffc47e',5);
 }
 function moveFireballs(dt){
  for(const f of fireballs){
   f.life-=dt;f.x+=f.vx*dt;f.y+=f.vy*dt;
   if(f.x<LEFT||f.x>RIGHT||f.y<TOP||f.y>BOTTOM||platformList.some(q=>f.x>=q.x&&f.x<=q.x+q.w&&f.y>=q.y&&f.y<=q.y+10)){f.life=0;}
   else{
    // A well-aimed bubble can extinguish a fireball.
    const b=bubbles.find(b=>!b.dead&&!b.enemy&&Math.hypot(b.x-f.x,b.y-f.y)<b.r+3);
    if(b){b.dead=true;f.life=0;spark(f.x,f.y,'#a6e4ef',5);}
    else if(f.life>0&&Math.abs(player.x-f.x)<player.hw+3&&f.y>player.y-player.h-3&&f.y<player.y+3){f.life=0;takeHit();}
   }
  }
  fireballs=fireballs.filter(f=>f.life>0);
 }
 function moveEnemy(e,dt){
  if(e.status!=='active')return;const def=specs[e.id],p=player;e.tell=e.charge=false;
  e.flash=Math.max(0,e.flash-dt);e.stun=Math.max(0,e.stun-dt);e.jumpWait-=dt;
  if(stageTime>42)e.angry=true;
  if(e.escapeFall){fallEscaped(e,dt);return;}
  if(e.stun<=0){
   const cycle=def.boss?(stageTime+1.35)%5:0;
   const telegraph=def.boss&&cycle>3.6&&cycle<4.2,charge=def.boss&&cycle>=4.2;
   e.tell=!!telegraph;e.charge=!!charge;
   const speed=def.speed*ENEMY_SPEED*(e.angry?1.56:1)*(telegraph?.35:charge?1.25:1);
   if(def.fly){
    let delta=p.x-e.x;
    if(Math.abs(delta)>((RIGHT-LEFT)/2))delta-=sign(delta)*(RIGHT-LEFT+13);
    if(Math.abs(delta)>5)e.dir=sign(delta,e.dir);
    e.x+=e.dir*speed*dt;
    const targetY=clamp(p.y-e.h*.15,TOP+20,BOTTOM-17);e.phase+=dt*3.2;
    e.y+=clamp((targetY-e.y)*1.45,-speed*.76,speed*.76)*dt+Math.sin(e.phase)*11*ENEMY_SPEED*dt;
    e.grounded=false;addWrap(e);
    if(e.id==='imp'){
     e.fireWait=(e.fireWait??(1.2+(e.uid%3)*.35))-dt;
     if(e.fireWait<=0){shootImp(e);e.fireWait=2.4+random()*1.1;}
     e.fireTell=e.fireWait<.45;
    }
   }else if(e.id==='spider')crawlSpider(e,dt,speed);
   else patrol(e,dt,speed);
  }else if(!def.fly&&e.id!=='spider')footMove(e,dt,platformList);
  e.move+=dt*5*(e.angry?1.4:1);
 }
 function moveBubble(b,dt){
  if(b.dead)return;b.life-=dt;b.grace=Math.max(0,b.grace-dt);
  if(b.phase==='shot'){
   b.x+=b.vx*dt;b.y+=b.vy*dt;
   for(const e of enemies)if(e.status==='active'&&Math.abs(e.x-b.x)<e.hw+b.r&&b.y>e.y-e.h-b.r&&b.y<e.y+b.r){if(trap(b,e))break;}
   if(b.phase==='shot'&&(b.x<=LEFT+2||b.x>=RIGHT-2||b.y<TOP+5||b.y>BOTTOM-3||b.life<=0)){b.x=clamp(b.x,LEFT+6,RIGHT-6);b.y=clamp(b.y,TOP+8,BOTTOM-8);intoBubble(b);}
  }else{
   if(b.life<=0){release(b);return;}
   floatBubble(b,dt,stage,STAGE_CURRENT[stage-1],platformList);
  }
 }
 function step(dt,input,jumpEdge,jumpHeld){
  const livesBefore=lives;
  elapsed+=dt;stageTime+=dt;if(!roundClear)timeLeft=Math.max(0,timeLeft-dt);comboTime=Math.max(0,comboTime-dt);if(!comboTime)combo=0;bannerTime=Math.max(0,bannerTime-dt);
  for(const p of fx){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=70*dt;}fx=fx.filter(p=>p.t>0);
  webs=tickBubbleWebs(webs,dt);
  movePlayer(dt,input,jumpEdge,jumpHeld);
  if(!roundClear)for(const e of enemies)moveEnemy(e,dt);
  for(const b of bubbles)moveBubble(b,dt);
  clusterBubbles(bubbles,dt,platformList,filmScratch);
  for(const b of bubbles)if(!b.dead&&b.phase==='float'&&b.enemy){b.enemy.x=b.x;b.enemy.y=b.y+bubbleBurrowCaptureProfile(b.enemy.id).feet;}
  if(!roundClear)moveFireballs(dt);else fireballs=[];
  if(!roundClear)for(const e of enemies)if(e.status==='active'&&!e.escapeFall&&e.stun<=0&&overlaps(player,e,-2))takeHit();
  if(mode!=='playing')return;
  // Re-check after motion; projectile capture grace prevents immediate pops.
  for(const b of bubbles)if(!b.dead&&b.phase==='float'&&!jumpHeld&&b.grace<=0&&nearBubble(player,b))pop(b);
  bubbles=bubbles.filter(b=>!b.dead);
  for(const f of fruits){f.t-=dt;footMove(f,dt,platformList);if(overlaps(player,f,2)){emit('fruit');addScore(f.value);spark(f.x,f.y-3,'#ffe1a4',7);f.t=0;}}
  fruits=fruits.filter(f=>f.t>0);collectRelics();
  if(!foesCleared&&alive().length===0){foesCleared=true;
   if(relicMask!==7){timeLeft=Math.max(timeLeft,30);show('FIND ALL RELICS!',1.6);notify(true);}
  }
  if(!roundClear&&foesCleared&&relicMask===7){roundClear=2.0;emit('stage-clear');cleared++;addScore(400*stage);show('BURROW CLEARED!',2);notify(true);}
  else if(roundClear>0){
   roundClear-=dt;if(roundClear<=0){
    roundClear=0;
    if(stage===limit){mode='won';emit('win');addScore(lives*700);show('PEARL RECOVERED!',2.5);notify(true);}
    else startStage(stage+1);
   }
  }
  if(!roundClear&&timeLeft<=0&&mode==='playing'){if(lives<livesBefore)timeLeft=burrowTimeLimit(stage);else stageTimeout();}
 }
 function update(delta=0,input={}){
  if(disposed)return false;const dt=clamp(finite(delta),0,.25);clock+=dt;
  const jumpHeld=jumping(input),jumpEdge=jumpHeld&&!prevJump;prevJump=jumpHeld;
  if(mode!=='playing')return true;
  let remaining=dt,edge=jumpEdge;
  // A release-separated pulse with dt=0 still registers the jump buffer.
  if(jumpEdge&&dt===0&&player)player.jumpBuffer=.12;
  if(shooting(input)&&dt===0&&shotCooldown<=0&&player)shot(input);
  while(remaining>1e-7&&mode==='playing'){const s=Math.min(STEP,remaining);step(s,input,edge,jumpHeld);edge=false;remaining-=s;}
  notify();return true;
 }
 function drawArena(){
  const t=pal[stage-1]||pal[0];rect(ctx,0,0,W,H,t.sky);
  rect(ctx,0,24,W,192,t.deep);rect(ctx,LEFT,TOP,RIGHT-LEFT,BOTTOM-TOP,t.sky);
  // Recessed perspective: distant vaulted wall, layered formations, then
  // crisp collision platforms. Each level has its own recognizable material.
  for(let i=0;i<5;i++){
   const x=LEFT+15+i*76,base=BOTTOM-9;
   poly(ctx,[[x-9,base],[x-9,TOP+35],[x,TOP+19],[x+24,TOP+7],[x+48,TOP+18],[x+57,TOP+35],[x+57,base]],t.deep);
   poly(ctx,[[x-5,base],[x-5,TOP+37],[x+4,TOP+23],[x+24,TOP+13],[x+43,TOP+23],[x+52,TOP+37],[x+52,base]],t.sky);
   rect(ctx,x-9,TOP+38,2,base-TOP-38,t.wall);
  }
  for(let i=0;i<7;i++){
   const x=29+i*53+((stage*11+i*9)%11-5),top=TOP+i%3*4,y=198-((i*stage*3)%7);
   const a=8+(stage*7+i*11)%20;
   poly(ctx,[[x-11,top],[x+11,top],[x+6,top+6],[x+3,top+a],[x-1,top+a+5],[x-4,top+9]],t.deep);
   rect(ctx,x+1,top+2,2,Math.max(3,a-3),t.wall);
   if(stage===3){for(let j=0;j<4;j++){rect(ctx,x-3+j*2,y-24-j*3,3,10,t.deep);rect(ctx,x-2+j*2,y-24-j*3,1,6,t.wall);}}
   else if(stage===2||stage===4){rect(ctx,x-3,y-21,6,19,t.deep);rect(ctx,x-1,y-16,2,14,t.wall);rect(ctx,x-3,y-23,6,2,t.edging);rect(ctx,x-1,y-22,2,4,t.accent);}
   else{
    poly(ctx,[[x-8,y],[x-7,y-8],[x-2,y-21],[x+3,y-17],[x+6,y-5],[x+9,y]],t.deep);
    poly(ctx,[[x-6,y-4],[x-2,y-18],[x+1,y-15],[x-1,y-5]],t.wall);
   }
  }
  // Inset architectural friezes and atmospheric depth, deliberately
  // darker than the platforms and bubble silhouettes.
  for(let j=0;j<6;j++){
   const x=LEFT+14+j*59,y=TOP+41+(j%2)*48;
   rect(ctx,x,y,11,20,t.deep);rect(ctx,x+1,y+1,9,1,t.wall);rect(ctx,x+1,y+18,9,1,t.wall);
   if(stage===1||stage===3){rect(ctx,x+5,y+1,1,16,t.wall);rect(ctx,x+3,y+4,4,2,t.wall);rect(ctx,x+6,y+8,3,2,t.wall);rect(ctx,x+2,y+11,4,2,t.wall);}
   else if(stage===2||stage===4){rect(ctx,x+3,y+3,5,14,t.wall);rect(ctx,x+4,y+5,3,6,t.deep);rect(ctx,x+5,y+8,1,3,t.edging);}
   else{poly(ctx,[[x+2,y+15],[x+4,y+6],[x+6,y+3],[x+9,y+9],[x+8,y+15]],t.wall);rect(ctx,x+5,y+7,1,6,t.deep);}
  }
  for(let j=0;j<16;j++){const x=LEFT+6+(j*43+stage*17)%335,y=TOP+12+(j*29+stage*7)%156;
   rect(ctx,x,y,3,1,t.wall);rect(ctx,x+2,y+2,2,1,t.deep);
  }
  drawBurrowCaveEdges(ctx,t,{width:W,top:TOP,bottom:BOTTOM,platforms:platformList});
  for(const p of platformList)platformArt(ctx,terrain,t,burrowVisualPlatform(p,W,LEFT,RIGHT));
  drawBubbleWebs(ctx,webs,platformList);
  for(const r of burrowRelics(stage))if(!(relicMask&(1<<r.id)))drawBurrowRelic(ctx,r,clock);
  // Downward current and side warp indicators. Gaps are deliberate passageways.
  for(let x=LEFT+5;x<RIGHT-6;x+=13)if(!platformList.some(p=>p.y===199&&x>=p.x&&x<p.x+p.w)){rect(ctx,x,205,3,1,t.accent);rect(ctx,x+1,206,1,2,t.accent);}
  for(const f of fruits){const blink=f.t<1.25&&Math.floor(clock*12)%2;if(blink)continue;const x=Math.round(f.x),y=Math.round(f.y);rect(ctx,x-3,y-6,6,5,'#55445b');rect(ctx,x-2,y-7,4,5,f.color);rect(ctx,x-1,y-7,2,1,'#fff4ce');rect(ctx,x,y-9,1,2,'#85c19b');}
  for(const e of enemies)if(e.status==='active'){
   if(e.angry){rect(ctx,e.x-8,e.y-e.h-4,3,1,'#ec8b96');rect(ctx,e.x+5,e.y-e.h-4,3,1,'#ec8b96');}
   if(e.tell){const x=e.x,y=e.y-e.h*.6;rect(ctx,x-12,y-5,2,11,'#eac18c');rect(ctx,x+10,y-5,2,11,'#eac18c');rect(ctx,x-8,y-13,16,1,'#eac18c');}
   if(e.charge){const q=e.dir>0?-1:1;for(let i=0;i<3;i++)rect(ctx,e.x+q*(13+i*5),e.y-7+i%2*3,3,1,'#b8a2d0');}
   if(e.fireTell){rect(ctx,e.x+e.dir*8-2,e.y-10,4,3,'#ffb36a');}
   if(e.id==='spider')drawBubbleSpiderThread(ctx,e,clock);
   if(e.armor>1){for(let i=0;i<e.armor;i++)rect(ctx,e.x-(e.armor*3)/2+i*3,e.y-e.h-2,2,1,'#f5d78f');}
   ctx.save();if(e.crawlAngle){ctx.translate(Math.round(e.x),Math.round(e.y-e.h*.5));ctx.rotate(e.crawlAngle);ctx.translate(-Math.round(e.x),-Math.round(e.y-e.h*.5));}
   const drawn=drawArcadeSprite(ctx,atlas,{id:e.id,x:e.x,y:e.y,direction:e.dir>0?6:2,action:e.stun>0?'idle':'walk',frame:Math.floor(e.move),scale:enemyScale(e.id),flash:e.flash>0});if(!drawn)fallback(ctx,e);ctx.restore();
   if(e.weak&&e.id==='golem'){rect(ctx,e.x-3,e.y-e.h-2,7,1,'#7b635f');rect(ctx,e.x-1,e.y-e.h-2,3,1,'#f5d78f');rect(ctx,e.x+e.dir*4,e.y-16,1,4,'#70555d');rect(ctx,e.x+e.dir*3,e.y-14,3,1,'#b77e5e');}
  }
  for(const f of fireballs){rect(ctx,f.x-2-Math.sign(f.vx)*3,f.y-1,5,2,'#b74853');rect(ctx,f.x-2,f.y-2,5,5,'#ef794f');rect(ctx,f.x-1,f.y-1,3,3,'#ffe3a0');}
  for(const b of bubbles)bubbleSprite(ctx,b,clock,atlas);
  if(player){
   const p=player;const action=p.attack>0?'attack':Math.abs(p.vx)>2?'walk':'idle',frame=p.attack>0?1:Math.floor(p.walk);
   // Never hide the hero on a small cabinet screen: invulnerability reads as
   // a quiet sparkling shell instead of disappearance, including spawn.
   if(p.inv>0){
    const x=Math.round(p.x),y=Math.round(p.y-9),blink=Math.floor(clock*8)%2;
    rect(ctx,x-9,y-6,2,1,blink?'#d1f6d7':'#629fa6');rect(ctx,x+7,y+5,2,1,blink?'#629fa6':'#d1f6d7');
    rect(ctx,x+7,y-7,1,2,'#89c7c0');rect(ctx,x-8,y+6,1,2,'#89c7c0');
   }
   if(!drawArcadeSprite(ctx,atlas,{id:'hero',x:p.x,y:p.y,direction:p.dir>0?6:2,action,frame,scale:1,flash:p.inv>0&&Math.floor(clock*8)%2===0}))fallback(ctx,p,true);
  }
  for(const e of fx){ctx.globalAlpha=clamp(e.t*4,0,1);rect(ctx,e.x,e.y,e.t>.25?2:1,1,e.color);}ctx.globalAlpha=1;
  rect(ctx,0,0,W,24,'#101c2d');rect(ctx,0,23,W,1,t.edging);
  text(ctx,'SCORE '+fmt(score),10,5,'#d7f5d8',1);text(ctx,'BEST '+fmt(high),10,15,'#8ba8b0',1);
  text(ctx,'BURROW '+stage+'/'+limit,192,5,t.accent,1,'center');text(ctx,bannerTime>0?banner:timeLeft<=20?'HURRY!':foesCleared&&relicMask!==7?'FIND ALL RELICS!':stageTime<4?STAGE_HINT[stage-1]:levels[stage-1].name,176,15,timeLeft<=20?'#f4a39a':'#b1cad2',1,'center');
  text(ctx,'TIME '+Math.ceil(timeLeft),294,5,timeLeft<=20?'#f5a69a':'#f0dfac',1,'right');
  text(ctx,'RELICS '+burrowRelicCount(relicMask)+'/3',296,15,relicMask===7?'#b3ebb0':'#dfc7ed',1,'right');
  for(let i=0;i<5;i++)drawHeart(ctx,303+i*13,4,i<lives);
  text(ctx,'FOES '+alive().length,374,15,foesCleared?'#b3ebb0':'#d7f5d8',1,'right');
  rect(ctx,0,210,W,6,'#102238');text(ctx,'DIR+X BUBBLE / A JUMP / DOWN+A DROP',192,209,'#d1e6cf',1,'center');
 }
 // Original bubbly lettering uses stepped rounded pixels and translucent
 // jewel-like shading; retains the compact native game typography elsewhere.
 function bubbleWord(word,y,scale,colors){
  let w=[...word].reduce((n,k)=>n+(glyph[k][0].length+1)*scale,0)-scale,x=Math.round((W-w)/2),pixels=[];
  for(const k of word){const g=glyph[k];for(let i=0;i<7;i++)for(let j=0;j<g[i].length;j++)if(g[i][j]==='1')pixels.push({x:x+j*scale,y:y+i*scale,row:i});x+=(g[0].length+1)*scale;}
  for(const a of pixels)rect(ctx,a.x-2,a.y,scale+4,scale+5,colors[0]);
  for(const a of pixels){rect(ctx,a.x-1,a.y-1,scale+2,scale+2,a.row<2?colors[3]:a.row<5?colors[2]:colors[1]);if(a.row<2)rect(ctx,a.x,a.y-1,scale,1,colors[4]);}
 }
 function drawTitle(){
  const t=pal[0];rect(ctx,0,0,W,H,'#101a30');
  // Vaulted cave: broad dark central pocket, stepped side rock, depth ledges.
  poly(ctx,[[6,216],[6,42],[42,10],[96,1],[288,1],[342,10],[378,42],[378,216]],'#1c3749');
  poly(ctx,[[15,216],[15,48],[50,17],[108,8],[276,8],[334,17],[369,48],[369,216]],'#28505a');
  poly(ctx,[[27,216],[27,53],[59,25],[117,14],[267,14],[325,25],[357,53],[357,216]],'#122a3c');
  for(const s of [-1,1]){const x=s===1?W-1:0;poly(ctx,[[x,0],[x-s*70,0],[x-s*50,16],[x-s*27,55],[x-s*17,140],[x-s*49,H],[x,H]],'#203b4b');for(let j=0;j<11;j++)rect(ctx,x-s*(8+(j*7)%40),14+j*17,4+j%4,1,'#385d64');}
  for(let j=0;j<12;j++){const x=27+j*30,y=7+(j%3)*3,h=13+(j*13)%22;poly(ctx,[[x-7,y],[x+7,y],[x+3,y+h],[x-2,y+h*.62]],'#1a3443');}
  for(const p of [P(15,114,181),P(268,369,181),P(15,88,103),P(296,369,103)])platformArt(ctx,terrain,t,p);
  for(let i=0;i<14;i++){const x=i<7?14+(i*17)%78:W-14-(i*19)%78,y=185+(i*9)%23;rect(ctx,x,y,3+i%2,1,i%3?'#315562':'#6b9d8b');}
  const titleHero={x:63,y:181,h:17,hw:6,dir:1};
  if(!drawArcadeSprite(ctx,atlas,{id:'hero',x:63,y:181,direction:6,action:'attack',frame:1,scale:1.7}))fallback(ctx,titleHero,true);
  if(!drawArcadeSprite(ctx,atlas,{id:'skeleton',x:327,y:181,direction:2,action:'idle',frame:0,scale:1.45}))fallback(ctx,{x:327,y:181,h:17});
  const groups=[[47,52,17,'bat'],[331,58,16,'slime'],[81,90,11,null],[309,102,14,'spider'],[93,143,12,null],[286,139,8,null]];
  groups.forEach(([x,y,r,id],i)=>{const bob=Math.round(Math.sin(clock*1.75+i)*4),enemy=id?{id,dir:i%2?1:-1,h:12}:null;bubbleSprite(ctx,{x,y:y+bob,r,enemy,life:9},clock,atlas);});
  // Hand-shaped logo in a quiet central cavern; bubbles and hero stay in
  // the clear side pockets, not underneath the actionable controls.
  text(ctx,"FELIX'S ARCADE",192,26,'#9dbebd',1,'center');
  bubbleWord('BUBBLE',43,5,['#153c54','#68b3c8','#98e6d5','#c7f3dd','#f8ffcf']);
  bubbleWord('BURROW',85,5,['#243c6a','#8294cd','#b2b8f4','#d7d8fd','#f8f4ff']);
  text(ctx,'TRAP. POP. EXPLORE.',192,127,'#b9e4d6',1,'center');
  text(ctx,'BEST '+fmt(high),192,139,'#a8becd',1,'center');
  rect(ctx,0,207,W,9,'#132437');text(ctx,limit+' BURROWS - DIR+X BUBBLE - A JUMP',192,208,'#a9cfc8',1,'center');
 }
 function draw(){
  if(disposed||!ctx)return false;
  if(mode==='title')drawTitle();else{
   drawArena();
   if(mode==='paused'||mode==='won'||mode==='lost'){
    ctx.globalAlpha=.68;rect(ctx,0,24,W,186,'#080d18');ctx.globalAlpha=1;
    const cardH=mode==='paused'?105:72;rect(ctx,83,75,218,cardH,'#85b9b5');rect(ctx,85,77,214,cardH-4,'#1e384e');rect(ctx,89,81,206,cardH-12,'#142c43');
    text(ctx,mode==='won'?'PEARL RECOVERED':mode==='lost'?'OUT OF LIVES':'PAUSED',192,90,'#d3f5d3',2,'center');
    text(ctx,mode==='won'||mode==='lost'?'SCORE '+fmt(score):'REST IN THE BURROW',192,113,'#aac6d2',1,'center');
    text(ctx,mode==='paused'?'START TO RESUME':'START TO PLAY AGAIN',192,127,'#f6e2a8',1,'center');
   }
  }
  return true;
 }
 function exportSave(){
  return JSON.parse(JSON.stringify({version:1,game:'bubble-burrow',mode,stage,score,lives,high,clock,elapsed,stageTime,timeLeft,relicMask,foesCleared,relicObjectiveVersion:2,combo,bestCombo,comboTime,cleared,bounces,extraAt,uid,roundClear,shotCooldown,banner,bannerTime,rng:random.state(),player,enemies,bubbles:bubbles.map(({enemy,...b})=>({...b,enemyUid:enemy?.uid??null})),fruits,fireballs,webs}));
 }
 function validateSave(v){
  const nums=['stage','score','lives','high','clock','elapsed','stageTime','combo','bestCombo','comboTime','cleared','bounces','extraAt','uid','roundClear','shotCooldown','bannerTime','rng'];
  const vec=(o,keys)=>o&&keys.every(k=>Number.isFinite(o[k]));
  if(disposed||!v||v.version!==1||v.game!=='bubble-burrow'||!['playing','paused','won','lost'].includes(v.mode)||nums.some(k=>!Number.isFinite(v[k]))||!Number.isInteger(v.stage)||v.stage<1||v.stage>limit||v.lives<0||v.lives>5||v.extraAt<5000||!vec(v.player,['x','y','hw','h','vx','vy','dir','inv','coyote','jumpBuffer','attack','walk'])||!Array.isArray(v.enemies)||v.enemies.length>8||!v.enemies.every(e=>vec(e,['x','y','uid','hw','h','vx','vy','dir','armor','flash','stun','jumpWait','phase','move'])&&Object.hasOwn(specs,e.id)&&['active','trapped','dead'].includes(e.status))||new Set(v.enemies.map(e=>e.uid)).size!==v.enemies.length||!Array.isArray(v.bubbles)||v.bubbles.length>MAX_BUBBLES||!v.bubbles.every(b=>vec(b,['uid','x','y','vx','vy','r','life','grace','side'])&&['shot','float'].includes(b.phase)&&(b.enemyUid===null||v.enemies.some(e=>e.uid===b.enemyUid)))||!Array.isArray(v.fruits)||v.fruits.length>20||!v.fruits.every(f=>vec(f,['x','y','vy','hw','h','t','value'])))return false;
  if(v.fireballs!==undefined&&(!Array.isArray(v.fireballs)||v.fireballs.length>12||!v.fireballs.every(f=>vec(f,['x','y','vx','vy','life']))))return false;
  if(v.timeLeft!==undefined&&(!Number.isFinite(v.timeLeft)||v.timeLeft<0||v.timeLeft>burrowTimeLimit(v.stage)))return false;
  if(v.relicObjectiveVersion!==undefined&&![2].includes(v.relicObjectiveVersion))return false;
  if(v.foesCleared!==undefined&&typeof v.foesCleared!=='boolean')return false;
  if(v.relicMask!==undefined&&(!Number.isInteger(v.relicMask)||v.relicMask<0||v.relicMask>7))return false;
  return true;
 }
 function importSave(v){
  if(!validateSave(v))return false;
  const copy=JSON.parse(JSON.stringify(v));({mode,stage,score,lives,clock,elapsed,stageTime,combo,bestCombo,comboTime,cleared,bounces,extraAt,uid,roundClear,shotCooldown,bannerTime,player,enemies,fruits}=copy);
  timeLeft=v.timeLeft??Math.max(15,burrowTimeLimit(stage)-Math.max(0,stageTime));foesCleared=enemies.every(e=>e.status==='dead')&&(v.relicObjectiveVersion!==2||v.foesCleared!==false);relicMask=v.relicMask??0;
  // Old enemy-only clears or in-flight clear interludes are already earned.
  if(v.relicObjectiveVersion!==2&&(foesCleared||roundClear>0||mode==='won'))relicMask=7;
  fireballs=copy.fireballs||[];high=Math.max(high,score,v.high);random=rng(v.rng);platformList=levels[stage-1].platforms;banner=typeof v.banner==='string'?v.banner.slice(0,40):'';
  bubbles=copy.bubbles.map(({enemyUid,...b})=>{const enemy=enemyUid===null?null:enemies.find(e=>e.uid===enemyUid);if(enemy&&b.phase==='float'){const fit=bubbleBurrowCaptureProfile(enemy.id);if(b.rx!==fit.rx||b.ry!==fit.ry)b.filmSeated=false;b.r=fit.radius;b.rx=fit.rx;b.ry=fit.ry;b.x=clamp(b.x,LEFT+b.rx,RIGHT-b.rx);b.y=clamp(b.y,TOP+b.ry+3,BOTTOM-b.ry);enemy.x=b.x;enemy.y=b.y+fit.feet;}return {...b,filmAge:Math.max(0,Math.min(10,Number.isFinite(b.filmAge)?b.filmAge:0)),filmSeated:b.filmSeated===true,filmSlide:Number.isFinite(b.filmSlide)?clamp(b.filmSlide,0,.24):0,life:b.phase==='float'?Math.min(b.life,enemyUid===null?EMPTY_BUBBLE_TIMER:BUBBLE_TIMER):b.life,enemy};});for(const e of enemies){if(e.id==='golem'){e.h=specs.golem.h;e.hw=specs.golem.hw;e.weak=e.armor===1;}if(e.crawl&&(!Number.isInteger(e.crawl.index)||!platformList[e.crawl.index]||!Number.isFinite(e.crawl.s)))delete e.crawl;}for(const e of enemies)if(e.escapeFall&&(!e.escapeLanding||!Number.isFinite(e.escapeLanding.x)||!Number.isFinite(e.escapeLanding.y)))e.escapeLanding=planEscapeLanding(e);for(const e of enemies)restoreBubbleSpiderEnemy(e,platformList);webs=restoreBubbleWebs(copy.webs,platformList,enemies);fx=[];prevJump=false;notify(true);return true;
 }
 function inspect(){return {state:getState(),player:player?{...player}:null,platforms:platformList.map(p=>({...p})),enemies:enemies.map(e=>({...e})),bubbles:bubbles.map(b=>({...b,enemy:b.enemy?{...b.enemy}:null})),fruits:fruits.map(f=>({...f})),fireballs:fireballs.map(f=>({...f})),webs:webs.map(w=>({...w})),relics:burrowRelics(stage).filter(r=>!(relicMask&(1<<r.id))),disposed,assets:{sprites:!!atlas,terrain:!!terrain}};}
 function dispose(){if(disposed)return false;emit('stop');disposed=true;ctx=atlas=terrain=null;player=null;enemies=bubbles=fruits=fireballs=fx=webs=[];return true;}
 notify(true);return Object.freeze({getState,start,restart,continueRun,setPaused,update,draw,dispose,inspect,assetsReady,exportSave,importSave,validateSave});
}



