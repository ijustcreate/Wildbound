import {drawStarTitleScene} from './felix-arcade-title-art.mjs';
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
export const STAR_RUNNER_SECTORS=10, STAR_RUNNER_STAGES_PER_SECTOR=6, STAR_RUNNER_STAGES=STAR_RUNNER_SECTORS*STAR_RUNNER_STAGES_PER_SECTOR;
const waveOf=n=>(n-1)%6+1,sectorOf=n=>Math.floor((n-1)/6)+1;
const W=STAR_RUNNER_WIDTH,H=STAR_RUNNER_HEIGHT,TOP=21,SHIP_Y=188,LEFT=13,RIGHT=W-13,DT=1/60;
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,px=Math.round;
const smooth=t=>t*t*(3-2*t);
const TIME_LIMIT=90; // no impossible stale stage: enemy formation keeps firing and diving.
const SHOT_CAP=5,HOSTILE_CAP=46,FX_CAP=96,PULSE_COOLDOWN=8;
const CAPTURE_LIFT=1.08,CAPTURE_RETURN=.76,CAPTURE_READY=.54,CAPTURE_TOTAL=CAPTURE_LIFT+CAPTURE_RETURN+CAPTURE_READY;
const RESCUE_TOTAL=1.18;
const entryFlightGroups=8; // compact staggered flights, as in a classic convoy introduction.

// MIT code from pinned upstream stats.js, formation.js, animation.js.
const STAR_ANIMATION={rotationSteps:8};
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

/** Snap a heading to the nearest of the cabinet's sixteen orientations. */
function quantizeHeading(radians) {
  const step = TAU / STAR_ANIMATION.rotationSteps;
  return Math.round(radians / step) * step;
}


function rng(seed){let n=(Number(seed)||0x7a11b3a9)>>>0;const next=()=>{n=(n+0x6d2b79f5)>>>0;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};next.state=()=>n;next.restore=v=>{n=v>>>0;};return next}
const BASE_STAGES=Object.freeze([
 {name:'MOTH WING',rows:3,cols:8,speed:1,dive:3.25,shot:2.25,bonus:false},
 {name:'HORNET GUARD',rows:3,cols:10,speed:1.16,dive:2.7,shot:1.88,bonus:false},
 {name:'CRYSTAL SWARM',rows:4,cols:9,speed:1.3,dive:2.35,shot:1.62,bonus:false},
 {name:'NEBULA RUN',rows:5,cols:8,speed:1.4,dive:0,shot:0,bonus:true},
 {name:'STAR SENTINELS',rows:4,cols:10,speed:1.53,dive:1.65,shot:1.25,bonus:false},
 {name:'CROWN FLEET',rows:3,cols:8,speed:1.62,dive:1.4,shot:1.1,bonus:false},
].map(Object.freeze));
const FIRST_SECTOR_STAGES=Object.freeze([
 {title:'VERDANT FRONTIER',hint:'WING FORMATION',base:'#0b1526',cloud:['#14273a','#1a3847','#2c4957'],planet:['#172c3e','#254859','#46706d'],x:319,y:120,r:31,ring:false},
 {title:'AMBER DUST',hint:'STAGGERED DIVE SQUADS',base:'#1e152b',cloud:['#2c2135','#413047','#58404c'],planet:['#40263f','#694152','#925c5c'],x:69,y:128,r:39,ring:true},
 {title:'LAPIS NEBULA',hint:'ARMORED SHIPS',base:'#11152e',cloud:['#1d2947','#303962','#485481'],planet:['#29264a','#494568','#70618c'],x:328,y:118,r:40,ring:false},
 {title:'COMET PASS',hint:'BONUS FLYBY',base:'#11232e',cloud:['#1e3b49','#2c515b','#426775'],planet:['#1a4250','#30727c','#60939b'],x:67,y:124,r:23,ring:true},
 {title:'CRIMSON RIFT',hint:'TWIN-ATTACK FORMATIONS',base:'#241426',cloud:['#362337','#51333f','#663f4a'],planet:['#392631','#6d3b46','#905453'],x:324,y:133,r:45,ring:false},
 {title:'CROWN SYSTEM',hint:'COMMANDER INBOUND',base:'#171429',cloud:['#25293e','#423c52','#645065'],planet:['#2c2c42','#554a5a','#8e6a70'],x:64,y:124,r:41,ring:true},
]);
// Ten original destinations. Six authored mission types per destination:
// wing, guard, swarm, bonus flyby, sentinel pressure, commander battle.
// Preserve the original first six maps and legacy checkpoint stage numbering.
const GALAXY=Object.freeze([
 {title:'VERDANT FRONTIER'},
 {title:'CINDER VEIL',cloud:['#342432','#52383b','#775047'],planet:['#3b282c','#6a3e42','#a3694f']},
 {title:'FROST MIRROR',cloud:['#172b42','#29445b','#496b85'],planet:['#193649','#325973','#76a2b2']},
 {title:'ORCHID DEEP',cloud:['#261b3b','#443059','#6a4678'],planet:['#2b2546','#4d3e67','#87658d']},
 {title:'JADE REACH',cloud:['#152e30','#284847','#3d685c'],planet:['#1b3a3a','#346054','#74a184']},
 {title:'COPPER TIDE',cloud:['#342b24','#564033','#89604a'],planet:['#473326','#825738','#b88b54']},
 {title:'MIDNIGHT GLASS',cloud:['#242440','#3b3f62','#59668d'],planet:['#292c49','#444d77','#8793ba']},
 {title:'ROSE TEMPEST',cloud:['#3a2439','#694055','#8c6071'],planet:['#442a41','#805068','#ad7893']},
 {title:'PALE HORIZON',cloud:['#2a333c','#43545f','#72817f'],planet:['#34414a','#617176','#adbbac']},
 {title:'CROWN ABYSS',cloud:['#261a35','#4b2d4a','#754856'],planet:['#392439','#6e4156','#b16c6e']},
]);
// Restrained escalation, never stage-number-proportional speed or damage.
// Deliberate formation widths and rows remain within the original screen.
const STAGES=Object.freeze(Array.from({length:STAR_RUNNER_STAGES},(_,i)=>{
 const w=waveOf(i+1),sec=sectorOf(i+1),base=BASE_STAGES[w-1],depth=(sec-1)/9;
 const cols=sec===1||base.bonus?base.cols:w===1?(sec%3===0?9:8):w===2?(sec%2===0?9:10):w===3?(sec%2===0?8:9):w===5?(sec%3===0?9:10):8;
 return Object.freeze({...base,cols,dive:base.bonus?0:base.dive*(1-depth*.18),shot:base.bonus?0:base.shot*(1-depth*.16),tier:w+depth*.75,commanderHp:Math.round(37+depth*12)});
}));
const SECTORS=Object.freeze(Array.from({length:STAR_RUNNER_STAGES},(_,i)=>{
 if(i<6)return FIRST_SECTOR_STAGES[i];const sec=sectorOf(i+1),w=waveOf(i+1),g=GALAXY[sec-1],b=FIRST_SECTOR_STAGES[w-1];
 return Object.freeze({...b,title:g.title,cloud:g.cloud,planet:g.planet,x:(w+sec)%2?66:318,y:112+(w*7+sec*3)%27,r:25+(w*5+sec*7)%21,ring:(w+sec)%3===0});
}));
const TYPES=Object.freeze({
 moth:{hp:1,score:80,r:7,color:'#81e4c8'},
 hornet:{hp:1,score:120,r:8,color:'#fbc675'},
 crystal:{hp:2,score:200,r:8,color:'#bb9df3'},
 sentinel:{hp:2,score:240,r:9,color:'#f3a3b0'},
 captor:{hp:2,score:350,r:10,color:'#a9edc4'},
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
ALIENS.captor={rows:ALIENS.crown.rows,colors:{q:'#374b66',Q:'#5d9d9d',W:'#b6e0b6',w:'#d5f0d1',C:'#6cc8cf',A:'#fcf3bc',H:'#526580',a:'#ecc991'}};
// Native pixel attachment poses. The fuselage and its world transform never
// animate: each wing hinge is an outer-only, one-pixel motion on a fixed grid.
// Individual cycles/UID phase offsets avoid formation-wide insect twitch.
// The crystalline, tractor and commander hulls use active facets/ports instead
// of inventing wingbeats where the original silhouette has only armor.
const ALIEN_MOTION=Object.freeze({
 moth:{period:.83,hinge:4,tip:6,style:'lift',lamp:'a',lit:'#f1d4f9'},
 hornet:{period:1.06,hinge:4,tip:6,style:'sweep',lamp:'a',lit:'#fff3b9'},
 crystal:{period:1.28,hinge:99,tip:99,style:'facet',lamp:'L',lit:'#d2c6f1'},
 sentinel:{period:1.44,hinge:5,tip:6,style:'claw',lamp:'a',lit:'#ffe5b9'},
 captor:{period:1.64,hinge:99,tip:99,style:'tractor',lamp:'A',lit:'#e8ffe9'},
 crown:{period:1.95,hinge:99,tip:99,style:'reactor',lamp:'A',lit:'#fff3b5'},
});
const alienPoseCache=Object.fromEntries(Object.entries(ALIENS).map(([id,s])=>{
 const m=ALIEN_MOTION[id],width=Math.max(...s.rows.map(v=>v.length)),height=s.rows.length,mx=(width-1)/2,my=(height-1)/2;
 // Fixed local coordinates and three discrete native hinge positions.
 // Draw the stationary hull after attachments so seams cannot tear.
 const frames=[];
 for(const pose of [-1,0,1])for(let light=0;light<2;light++){
  const attachments=[],hull=[];
  for(let j=0;j<height;j++)for(let i=0;i<s.rows[j].length;i++){
   const k=s.rows[j][i];if(!s.colors[k])continue;
   let x=i-mx,y=j-my;const d=Math.abs(x),wing=d>=m.hinge;
   if(wing&&(d>=m.tip||(m.style==='lift'&&d>=5&&j>=3))){
    // The moth's broad distal wing plane flexes together, keeping the
    // fixed antennae and central cockpit visibly separate from the motion.
    if(m.style==='lift'&&j>=3)y+=pose;
    else if(m.style==='sweep'){y+=pose;if(pose===1&&d>=7)x-=Math.sign(x);}
    else if(m.style==='claw'){if(pose!==0)y+=pose;if(pose===1&&d>=7)x-=Math.sign(x);}
   }
   // Crystal facets only glint on the side tips, never on the main armor;
   // captain and commander energize their single central lens.
   const glow=k===m.lamp&&(id!=='crystal'||(d>=4&&j<=4));
   // Command craft have paired side ports and a single central lens.
   // Alternating their illumination makes the larger armor feel powered
   // without wing motion or moving any edge pixel at arrival.
   const sidePort=(id==='captor'||id==='crown')&&k==='w'&&d>=4&&j===7;
   const color=light&&glow?m.lit:sidePort&&!light?(id==='captor'?'#9de2db':'#f7b97f'):s.colors[k];
   (wing?attachments:hull).push([x,y,color]);
  }
  frames.push(attachments.concat(hull));
 }
 return [id,frames];
}));
function alienFrame(e,t){
 const m=ALIEN_MOTION[e.id];
 const travel=e.phase==='entry'||e.phase==='boss-entry',held=e.phase==='capture-lift'||e.phase==='beam';
 const active=['dive','return','bonus','beam-approach'].includes(e.phase);
 const clock=t*(active?1.25:1)/m.period+(e.uid||0)*.381966+(e.id==='hornet'?.15:0),osc=Math.sin(clock*TAU);
 // Avoid motion during convoy ingress and tractor lock. A small light
 // remains alive while the entering rigid hull banks down its exact path.
 const pose=travel||held?0:osc>.50?1:osc<-.50?-1:0;
 const light=Math.sin((t/m.period+(e.uid||0)*.618034)*TAU)>.05?1:0;
 return alienPoseCache[e.id][(pose+1)*2+light];
}
// Rotate the whole rigid pixel hull during entrance, not independently
// snapped pixels. The tiny reusable native bitmap keeps wing/cabin shapes
// coherent as the continuous vector turns. Node canvas mocks retain fallback.
const entryHullRasters=new WeakMap();
function entryHullRaster(frame,flash){
 let cached=entryHullRasters.get(frame);if(!cached)entryHullRasters.set(frame,cached=[]);
 const index=flash?1:0;if(cached[index])return cached[index];
 const canvas=typeof OffscreenCanvas==='function'?new OffscreenCanvas(24,24):globalThis.document?.createElement('canvas');if(!canvas)return null;
 canvas.width=canvas.height=24;const c=canvas.getContext('2d');if(!c)return null;
 for(const [x,y,color]of frame){c.fillStyle=flash?'#fff6e2':color;c.fillRect(px(x+12-.5),px(y+12-.5),1,1);}
 cached[index]=canvas;return canvas;
}
function drawAlien(c,e,t,x,y,scale=1,heading=0){
 const frame=alienFrame(e,t);
 if((e.phase==='entry'||e.phase==='boss-entry'||e.phase==='bonus')&&c.drawImage&&c.rotate&&c.translate&&c.save&&c.restore){
  const sprite=entryHullRaster(frame,e.hit>0);
  if(sprite){c.save();c.translate(px(x),px(y));c.rotate(heading);c.imageSmoothingEnabled=false;c.drawImage(sprite,-12*scale,-12*scale,24*scale,24*scale);c.restore();return;}
 }
 const cs=Math.cos(heading),sn=Math.sin(heading),size=Math.max(1,px(scale));
 for(const [dx,dy,color] of frame){const sx=dx*scale,sy=dy*scale;
  c.fillStyle=e.hit>0?'#fff6e2':color;
  c.fillRect(px(x+sx*cs-sy*sn-scale/2),px(y+sx*sn+sy*cs-scale/2),size,size);
 }
}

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
function drawSprite(c,s,x,y,scale=1,flash=false,heading=0){
 const width=Math.max(...s.rows.map(v=>v.length)),height=s.rows.length;
 const cs=Math.cos(heading),sn=Math.sin(heading),size=Math.max(1,px(scale));
 for(let j=0;j<height;j++){const row=s.rows[j];for(let i=0;i<row.length;i++){let k=row[i];if(k==='.'||!s.colors[k])continue;
    const sx=(i-(width-1)/2)*scale,sy=(j-(height-1)/2)*scale;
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
 stage=waveOf(stage);
 if(stage===1)return row===0?'hornet':'moth';
 if(stage===2)return row===0?'crystal':row===1?'hornet':'moth';
 if(stage===3)return row===0?'crystal':row===1?'sentinel':row===2?'hornet':'moth';
 if(stage===4)return ['moth','hornet','crystal'][(row+col)%3];
 if(stage>=5)return row===0?'sentinel':row===1?'crystal':row===2?'hornet':'moth';
 return 'moth';
}
function fmt(n){return Math.floor(n).toString().padStart(6,'0');}
export function createStarRunnerGame({canvas=null,seed=0x7a11b3a9,highScore=0,onStateChange=null,onHighScore=null,onSound=null}={}){
 let ctx=canvas?.getContext?.('2d')||null;if(canvas){canvas.width=W;canvas.height=H;if(ctx)ctx.imageSmoothingEnabled=false;}
 const defaultSeed=Number(seed)||0x7a11b3a9;
 let runSeed=defaultSeed,random=rng(defaultSeed),stars=starBackdrop(defaultSeed),disposed=false,mode='title',attract=0;
 let hi=Math.max(0,Math.floor(Number(highScore)||0)),score=0,lives=3,nextLife=20000,stage=1,stageAge=0,time=0,kills=0,uid=0;
 let shotStats=createStats();
 let p=null,enemies=[],bolts=[],hostiles=[],fx=[],phase='entry',phaseTimer=0,diveClock=2.8,shotClock=2.2,bonusEscaped=0,stageShots=0,stageHits=0,stageKills=0,stageClearBonus=0,chain=0,chainTimer=0;
 let stateKey='';
 const available=()=>!disposed;
 const emit=id=>{try{onSound?.(id)}catch{}};
 const capturePhase=()=>p?.capture?(p.capture.age<CAPTURE_LIFT?'capture-lift':p.capture.age<CAPTURE_LIFT+CAPTURE_RETURN?'capture-return':'reserve-ready'):p?.rescue?'rescue-link':null;

 function getState(){
   const boss=enemies.find(e=>e.id==='crown'&&!e.dead);
   return {title:'STAR RUNNER',mode,score,highScore:hi,lives,stage,wave:stage,level:stage,time,kills,shots:shotStats.shotsFired,hits:shotStats.hits,accuracy:Math.round(hitMissRatio(shotStats)),remaining:enemies.filter(e=>!e.dead).length,
    stageName:STAGES[stage-1]?.name,sector:sectorOf(stage),sectorStage:waveOf(stage),stagePhase:phase,bonus:!!STAGES[stage-1]?.bonus,phaseTimer,sequence:capturePhase(),hp:lives,maxHp:5,
    dualFighter:!!p?.dual,captured:enemies.some(e=>e.captured),bossHp:boss?Math.ceil(boss.hp):0,bossMaxHp:boss?.maxHp||0,pulseReady:!p||p.pulseCd<=0,pulseCooldown:p?.pulseCd||0,sectorName:GALAXY[sectorOf(stage)-1]?.title,choices:[]};
 }
 function notify(force=false){if(!available()||!onStateChange)return;const s=getState();const key=[s.mode,s.score,s.highScore,s.lives,s.stage,s.stagePhase,s.sequence,s.remaining,Math.floor(s.time),s.bossHp].join('|');if(force||key!==stateKey){stateKey=key;onStateChange(s)}}
 function finish(won){if(mode==='lost'||mode==='won')return;mode=won?'won':'lost';emit(won?'star-win':'star-loss');if(won)score+=lives*1000+Math.round(hitMissRatio(shotStats)*10);
  const prior=hi;hi=Math.max(hi,score);if(onHighScore&&(hi>prior||won))onHighScore({score,highScore:hi,time,won,lives,stage});notify(true);}
 function addScore(n){score+=n;while(score>=nextLife){if(lives<5){lives++;emit('star-extra-life');burst(p?.x||W/2,SHIP_Y,'#b0e4d0',12,'+1 SHIP')};nextLife+=20000}}
 function burst(x,y,color,n=10,label=null){if(fx.length>=FX_CAP)return;let count=Math.min(n,FX_CAP-fx.length);
   for(let i=0;i<count;i++){const a=random()*TAU,s=22+random()*58,t=.22+random()*.28;fx.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t,max:t,color,size:i%3===0?2:1})}
   if(label&&fx.length<FX_CAP)fx.push({x,y:y-8,vx:0,vy:-12,t:.8,max:.8,color,label});
 }
 const command=e=>e.id==='crown'||e.id==='captor';
 const flight=(points,t)=>{
  const z=clamp(t,0,1)*(points.length-1),i=Math.min(points.length-2,Math.floor(z)),u=z-i;
  const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
  const f=k=>.5*((2*b[k])+(-a[k]+c[k])*u+(2*a[k]-5*b[k]+4*c[k]-d[k])*u*u+(-a[k]+3*b[k]-3*c[k]+d[k])*u*u*u);
  return {x:f(0),y:f(1)};
 };
 function slot(e){
  // Arrived ships hold their actual formation slots; only attack flight moves them.
  const cfg=STAGES[stage-1],spacingX=cfg.cols>=10?23:26,offsetX=0,offsetY=0;
  if(command(e))return {x:W/2+(e.id==='crown'?0:(e.col<cfg.cols/2?-44:44))+offsetX,y:42+offsetY};
  return slotWorldPosition({gridX:e.col-(cfg.cols-1)/2,gridY:e.row},{centreX:clampFormationCentre(W/2,W,{columns:cfg.cols,spacingX,margin:12,motionSlack:39}),topY:66,spacingX,spacingY:17,offsetX,offsetY});
 }
 // Original convoy choreography inspired by the Galaga arcade manuals:
 // https://www.arcade-museum.com/manuals-videogames/G/Galaga.pdf#page=14
 // Ships in staggered squads pass through the playfield from alternate
 // edges before peeling off toward unique, fixed convoy slots. No borrowed
 // route data, art, audio, code, frame timing or exact copyright expression.
 const entryRoutes=new WeakMap(),ENTRY_ACCEL=.22,ENTRY_BRAKE=.34,ENTRY_REV=4;
 const entryCruise=e=>(command(e)?132:177)+(waveOf(stage)>=5?7:0);
 function entryOrigin(e){
   const side=e.entrySide||((slot(e).x<W/2)?-1:1),pattern=e.entryPattern??0;
   const p=command(e)?[74,-28]:pattern===1?[56,-28]:pattern===2?[-27,92]:[-27,42];
   return {x:side<0?p[0]:W-p[0],y:p[1]};
 }
 const entryEaseIntegral=u=>u*u*u*(1-u*.5);
 const cubicDerivative=(a,b,c,d,t)=>3*((1-t)**2*(b-a)+2*(1-t)*t*(c-b)+t*t*(d-c));
 function entryRoute(e){let r=entryRoutes.get(e);if(r)return r;
   const v=slot(e),origin=[e.entryX,e.entryY],side=e.entrySide||-1,pattern=e.entryPattern??0;
   const mirror=p=>[side<0?p[0]:W-p[0],p[1]],target=[v.x,v.y],legs=[];
   const segment=(a,b,c,d)=>legs.push([a,b,c,d]);
   if(e.entryResume){
     // A checkpoint already in flight retains its exact position and bank;
     // finish the old trip gently instead of teleporting to a new launch.
     const h=Math.min(40,Math.max(13,Math.abs(v.y-origin[1])*.4));
     const sign=v.y<origin[1]?-1:1;
     segment(origin,[origin[0],origin[1]+sign*h],[v.x,v.y-sign*h],target);
   }else{
     let points;
     if(command(e))points=[
       [[74,18],[31,98],[75,113]],
       [[119,128],[137,115],[136,96]],
       [[135,77],null,null]
     ];
     else if(pattern===1)points=[
       [[56,35],[8,108],[44,139]],
       [[80,170],[131,158],[123,139]],
       [[115,120],null,null]
     ];
     else if(pattern===2)points=[
       [[30,91],[17,155],[65,153]],
       [[113,151],[161,149],[158,132]],
       [[155,115],null,null]
     ];
     else points=[
       [[-2,85],[3,151],[54,151]],
       [[105,151],[146,147],[142,130]],
       [[138,113],null,null]
     ];
     let from=origin;
     for(let i=0;i<points.length;i++){
       const leg=points[i],last=i===points.length-1;
       // All members follow exactly the same main approach; only this
       // final, upward branch differs. The matching tangent at every
       // join means neither position nor direction can snap.
       const end=last?target:mirror(leg[2]),a=mirror(leg[0]),b=last?[v.x,Math.min(from[1]-5,v.y+25)]:mirror(leg[1]);
       segment(from,a,b,end);from=end;
     }
   }
   const points=[];let length=0,last=null,previousHeading=null;
   for(const [a,b,c,d]of legs)for(let i=0;i<=64;i++){
     if(i===0&&last)continue;const t=i/64;
     const x=curve(a[0],b[0],c[0],d[0],t),y=curve(a[1],b[1],c[1],d[1],t);
     const dx=cubicDerivative(a[0],b[0],c[0],d[0],t),dy=cubicDerivative(a[1],b[1],c[1],d[1],t);
     let heading=Math.atan2(dy,dx)-Math.PI/2;
     if(previousHeading!==null)heading=previousHeading+Math.atan2(Math.sin(heading-previousHeading),Math.cos(heading-previousHeading));
     if(last)length+=Math.hypot(x-last.x,y-last.y);
     const q={x,y,d:length,heading};points.push(q);last=q;previousHeading=heading;
   }
   // Smooth tangent presentation in arc-distance rather than quantizing
   // angles: the hull anticipates a curve, avoiding a pixel-sharp yaw.
   const lookup=(d)=>{let a=0,b=points.length-1;while(a+1<b){const i=(a+b)>>1;if(points[i].d<d)a=i;else b=i;}return lerp(points[a].heading,points[b].heading,clamp((d-points[a].d)/Math.max(1e-6,points[b].d-points[a].d),0,1));};
   const headings=points.map(q=>{const d=q.d;return (lookup(clamp(d-22,0,length))+2*q.heading+lookup(clamp(d+22,0,length)))/4;});
   if(!e.entryResume){
    headings[headings.length-1]=Math.round(points.at(-1).heading/TAU)*TAU;
    const limit=(i,j)=>Math.abs(points[i].d-points[j].d)*.055;
    for(let i=1;i<headings.length-1;i++){const h=headings[i-1],l=limit(i,i-1);headings[i]=h+clamp(headings[i]-h,-l,l);}
    for(let i=headings.length-2;i>=0;i--){const h=headings[i+1],l=limit(i,i+1);headings[i]=h+clamp(headings[i]-h,-l,l);}
   }
   points.forEach((q,i)=>q.heading=headings[i]);
   const speed=entryCruise(e),travel=length/speed,accel=Math.min(ENTRY_ACCEL,travel*.60),
    brake=Math.min(ENTRY_BRAKE,travel*.80),duration=Math.max(.04,travel+(accel+brake)/2);
   r={points,length,speed,accel,brake,duration};entryRoutes.set(e,r);return r;
 }
 function prepareEntry(e,origin,initialBank=0){
   e.entryV=ENTRY_REV;e.entryResume=!!origin;
   if(!origin)origin=entryOrigin(e);
   e.entryX=origin.x;e.entryY=origin.y;e.x=origin.x;e.y=origin.y;
   e.entryStartBank=clamp(initialBank,-TAU,TAU);entryRoutes.delete(e);
   const r=entryRoute(e);e.entryTime=r.duration;e.heading=e.entryResume?e.entryStartBank:r.points[0].heading;
 }
 function entryFlight(e,elapsed){
   const r=entryRoute(e),t=clamp(elapsed,0,r.duration),brakeAt=r.duration-r.brake;
   let d;
   if(t<r.accel)d=r.speed*r.accel*entryEaseIntegral(t/Math.max(1e-6,r.accel));
   else if(t<=brakeAt)d=r.speed*(t-r.accel/2);
   else{const u=(t-brakeAt)/Math.max(1e-6,r.brake);d=r.speed*(brakeAt-r.accel/2+r.brake*(u-entryEaseIntegral(u)));}
   d=clamp(d,0,r.length);const points=r.points;let lo=1,hi=points.length-1;
   while(lo<hi){const mid=(lo+hi)>>1;if(points[mid].d<d)lo=mid+1;else hi=mid;}
   const a=points[lo-1],b=points[lo],u=clamp((d-a.d)/Math.max(1e-6,b.d-a.d),0,1);
   let heading=lerp(a.heading,b.heading,u);
   if(e.entryResume){const start=e.entryStartBank||0;heading=start+Math.atan2(Math.sin(heading-start),Math.cos(heading-start))*smooth(clamp(t/.30,0,1));
     heading*=smooth(clamp((r.duration-t)/.27,0,1));}
   return {x:lerp(a.x,b.x,u),y:lerp(a.y,b.y,u),heading};
 }
 function scheduleFlights(groups,start=.62){
   let next=start;const scheduled=[];
   // Check actual visible-flight separation when allocating each delay.
   // Deterministic per-flight schedule, no per-frame steering or randomness.
   function flightClear(e,delay,prior){
    for(const other of prior){
      const begin=Math.max(delay,other.delay),end=Math.min(delay+e.entryTime,other.delay+other.entryTime);
      for(let t=Math.ceil(begin*60)/60;t<end;t+=1/60){
        const a=entryFlight(e,t-delay),b=entryFlight(other,t-other.delay);
        if(a.x<4||a.x>W-4||a.y<TOP+2||a.y>H-15||b.x<4||b.x>W-4||b.y<TOP+2||b.y>H-15)continue;
        if(Math.hypot(a.x-b.x,a.y-b.y)<14.5)return false;
      }
    }return true;
   }
   for(const [index,group]of groups.entries()){
    if(!group.length)continue;let prior=[];const isCommand=group.every(command),launch=next;
    for(const [i,e]of group.entries()){
     e.entryGroup=index;e.entryPattern=isCommand?0:((index-1+Math.floor((stage-1)/6))%3+3)%3;
     e.entrySide=isCommand?(i%2===0?-1:1):(slot(group[0]).x<W/2?-1:1);
     prepareEntry(e);let delay=prior.length?prior.at(-1).delay+(isCommand?.22:.16):launch;
     let attempt=0;while(!flightClear(e,delay,scheduled)&&attempt++<48)delay+=.045;
     if(attempt>48)delay=Math.max(...scheduled.map(q=>q.delay+q.entryTime))+.08;
     e.delay=delay;prior.push(e);scheduled.push(e);
    }
    // Opposite streams overlap while one is still completing its loop.
    // Keep launches staggered instead of waiting for every ship to dock.
    next=Math.max(launch+(isCommand?1.50:1.46),prior.at(-1).delay+.24);
   }return next;
 }
 function groupEntryFlights(units){
   const normal=units.filter(e=>!command(e)),groups=[units.filter(command)];
   const sides=[normal.filter(e=>slot(e).x<W/2),normal.filter(e=>slot(e).x>=W/2)];
   for(const side of sides)side.sort((a,b)=>a.row-b.row||Math.abs(slot(a).x-W/2)-Math.abs(slot(b).x-W/2)||a.uid-b.uid);
   for(let i=0;i<Math.max(...sides.map(v=>v.length));i+=entryFlightGroups)for(const side of sides)if(side[i])groups.push(side.slice(i,i+entryFlightGroups));
   return groups;
 }
 function migrateLegacyEntries(){const pending=enemies.filter(e=>['entry','boss-entry'].includes(e.phase)&&e.entryV!==ENTRY_REV);if(!pending.length)return;
   const active=pending.filter(e=>e.age>=e.delay),queued=pending.filter(e=>e.age<e.delay).sort((a,b)=>a.delay-b.delay);let next=.15;for(const e of active){prepareEntry(e,{x:e.x,y:e.y},e.heading||0);e.age=0;e.delay=0;next=Math.max(next,e.entryTime+.18);}
   const groups=groupEntryFlights(queued);for(const e of queued)e.age=0;scheduleFlights(groups,next);
 }
 function beginStage(n){
  stage=n;stageAge=0;phase='entry';phaseTimer=1.15;diveClock=2.5;shotClock=2.8;bonusEscaped=stageKills=stageShots=stageHits=stageClearBonus=chain=0;chainTimer=0;hostiles=[];bolts=[];enemies=[];const cfg=STAGES[n-1];
  const add=(id,row,col,index,bonus=false)=>{
   const edge=(bonus?row%2===0:Math.floor(index/4)%2===0)?-26:W+26,hp=bonus?1:id==='crown'?cfg.commanderHp:TYPES[id].hp;
   enemies.push({uid:++uid,id,row,col,hp,maxHp:hp,x:edge,y:-28,phase:bonus?'bonus':'entry',age:0,delay:bonus?.9+row*3.7+index%8*.19:.8+index*.19,entryTime:2.15+(id==='hornet'?.18:0),edge,hit:0,dead:false,cast:2.6,warning:0,captured:false});
  };
  let index=0;
  if(!cfg.bonus){if(waveOf(n)===6)add('crown',-1,Math.floor(cfg.cols/2),index++);else {add('captor',-1,1,index++);add('captor',-1,cfg.cols-2,index++);}}
  for(let r=0;r<cfg.rows;r++)for(let c=0;c<cfg.cols;c++){const col=c%2===0?Math.floor(c/2):cfg.cols-1-Math.floor(c/2);add(formationType(n,r,col),r,col,index++,cfg.bonus);}
  if(!cfg.bonus){
   // Upper ranks arrive first, then fill the lower ranks. Alternate
   // mirrored squads, rather than independently launching from every slot.
   scheduleFlights(groupEntryFlights(enemies));
  }
  if(p){p.inv=Math.max(p.inv,1);p.reload=0;p.capture=null;p.rescue=null;p.bonusGroupKills=Array(5).fill(0);p.bonusTarget=cfg.bonus?cfg.rows*cfg.cols:0;}
  emit(cfg.bonus?'star-bonus-start':waveOf(n)===6?'star-boss-entry':'star-stage');
 }
 function start(s=defaultSeed){if(!available())return false;runSeed=Number(s)||defaultSeed;random=rng(runSeed);stars=starBackdrop(runSeed);score=time=kills=uid=0;shotStats=createStats();lives=3;nextLife=20000;mode='playing';p={x:W/2,y:SHIP_Y,vx:0,reload:0,inv:1.6,respawn:0,lastAction:false,lastSecondary:false,flash:0,pulseCd:0,pulse:0,dual:false,capture:null,rescue:null};fx=[];beginStage(1);notify(true);return true}
 function restart(){return start(defaultSeed)}
 function continueRun(){if(!available()||mode!=='lost')return false;lives=3;mode='playing';Object.assign(p,{x:W/2,y:SHIP_Y,respawn:.66,inv:3,reload:0,vx:0,dual:false,capture:null,rescue:null,lastAction:false});bolts=[];hostiles=[];chain=0;chainTimer=0;notify(true);return true;}
 function setPaused(value=true){if(!available())return false;if(value&&mode==='playing'){mode='paused';p.lastAction=false;notify(true);return true}if(!value&&mode==='paused'){mode='playing';p.lastAction=false;notify(true);return true}return false;}
 function shoot(){
  if(mode!=='playing'||phase==='clear'||p.respawn>0||p.capture||p.rescue||p.reload>0||bolts.length+(p.dual?2:1)>SHOT_CAP)return false;
  for(const off of p.dual?[-8,8]:[0])bolts.push({x:p.x+off,y:p.y-9,vx:0,vy:-252});
  p.reload=.18;p.flash=.09;shotStats=recordShot(shotStats,p.dual?2:1);stageShots+=p.dual?2:1;emit('star-fire');return true;
 }
 function pulse(){
  if(mode!=='playing'||phase==='clear'||p.respawn>0||p.capture||p.rescue||p.pulseCd>0)return false;
  p.pulseCd=PULSE_COOLDOWN;p.pulse=.52;p.inv=Math.max(p.inv,.72);
  // A bounded defensive field, not a screen wipe: reward a well-timed escape.
  for(let i=hostiles.length-1;i>=0;i--){const b=hostiles[i];if(Math.hypot(b.x-p.x,b.y-p.y)<58){burst(b.x,b.y,'#9cd9e7',3);hostiles.splice(i,1);}}
  burst(p.x,p.y,'#b9f4ef',18,'PULSE');emit('star-pulse');return true;
 }
 function hostile(x,y,a,speed=79,color='#f39b88'){if(hostiles.length>=HOSTILE_CAP)return false;hostiles.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,color});return true;}
 function aimShoot(e,spread=0,speed=77){const aim=clamp(Math.atan2(SHIP_Y-e.y,p.x-e.x),.34,Math.PI-.34);if(hostile(e.x,e.y+6,aim+spread,speed,e.id==='crystal'?'#f1a9ff':'#ffab8b'))emit('star-enemy-fire');}
 function hurtShip(){
   if(p.inv>0||p.respawn>0||p.capture||p.rescue||phase==='clear'||mode!=='playing'||STAGES[stage-1].bonus)return false;
   emit('star-player-hit');if(p.dual){p.dual=false;p.inv=1.35;burst(p.x,p.y,'#ffc59e',17,'WING LOST');return true;}
    lives--;burst(p.x,p.y,'#ffc59e',26,'SHIP LOST');bolts=[];hostiles=[];chain=0;chainTimer=0;
   if(lives<=0){finish(false);return true}
   p.respawn=.66;p.inv=2.2;p.reload=0;return true;
 }
 function killEnemy(e){
   if(e.dead)return;emit(e.id==='crown'?'star-boss-explosion':'star-explosion');const fxStart=fx.length,rescuing=!!(e.captured&&e.phase!=='formation'&&!p.dual&&!p.capture&&!p.rescue);
    if(e.captured){if(e.phase!=='formation'&&!p.dual&&!p.capture&&!p.rescue){p.rescue={x:e.x,y:e.y-15,fromX:p.x,age:0};p.vx=0;p.respawn=0;emit('star-rescue');burst(e.x,e.y,'#b7eff5',10);}else burst(e.x,e.y,'#e5b8b2',8,'FIGHTER LOST');e.captured=false;}
    if(p.capture?.boss===e.uid){p.capture=null;p.inv=1.5;}
    e.dead=true;kills++;stageKills++;
    if(STAGES[stage-1].bonus&&(p.bonusGroupKills??=Array(5).fill(0),++p.bonusGroupKills[e.row]===8)){emit('star-bonus-formation');addScore(1000+e.row*250);burst(W/2,SHIP_Y-28,'#f8d98e',8,'FORMATION CLEAR');}
   chain=chainTimer>0?Math.min(8,chain+1):1;chainTimer=1.5;
   const moving=['dive','return','bonus','warning'].includes(e.phase);
   let n=TYPES[e.id].score*(moving?2:1)+Math.max(0,chain-1)*20;
   if(STAGES[stage-1].bonus)n+=70;addScore(n);
   // One persistent native explosion glyph plus bounded drifting debris.
   // Keep logical enemy death immediate; no invisible hazard during the effect.
   const boss=e.id==='crown',duration=boss?.68:.38;
   if(fx.length<FX_CAP)fx.push({x:e.x,y:e.y,vx:0,vy:0,t:duration,max:duration,color:TYPES[e.id].color,explosion:true,boss});
   burst(e.x,e.y,TYPES[e.id].color,boss?32:10,moving?'+'+n:null);
   if(rescuing)for(let i=fxStart;i<fx.length;i++)fx[i].sequence=true;
 }
 function strikeEnemy(e){if(e.dead)return;shotStats=recordHit(shotStats);stageHits++;e.hp--;e.hit=.12;if(e.hp<=0)killEnemy(e);else{emit('star-hit');burst(e.x,e.y,TYPES[e.id].color,4);}}
 function chooseDiver(){
   const avail=enemies.filter(e=>!e.dead&&e.phase==='formation'&&!command(e));
   if(!avail.length)return;const cfg=STAGES[stage-1],active=enemies.filter(e=>e.phase==='dive'||e.phase==='warning'||e.phase==='return').length;
   const wave=waveOf(stage),pair=wave===2?.34:wave>=5?.56:0,limit=Math.min(5,2+Math.floor(wave/2));const count=pair>0&&random()<pair?2:1;if(active>=limit)return;
   for(let i=0;i<Math.min(count,limit-active)&&avail.length;i++){
     // Bias outer edges and lower rows; pairs can challenge opposite lanes.
     const index=Math.floor(random()*avail.length),e=avail.splice(index,1)[0];e.phase='warning';e.age=0;e.warning=wave===1?.71:wave===3?.67:.62-(wave>=5?.12:0);e.fired=false;emit('star-warning');
   }
 }
 function beginReturn(e){e.phase='return';e.age=0;e.delay=.28;e.edge=e.x<W/2?-26:W+26;e.returnX=clamp(e.x,24,W-24);}
 function moveEnemy(e,dt){
  if(e.dead)return;e.hit=Math.max(0,e.hit-dt);e.age+=dt;const v=slot(e),side=e.edge<0?1:-1;
  if(e.phase==='entry'||e.phase==='boss-entry'){
   if(e.entryV!==ENTRY_REV)prepareEntry(e);
   if(e.age<e.delay){e.x=e.entryX;e.y=e.entryY;return;}
   const elapsed=e.age-e.delay;
   Object.assign(e,entryFlight(e,elapsed));if(elapsed>=e.entryTime){e.x=v.x;e.y=v.y;e.heading=0;e.phase='formation';e.age=0;e.cast=2.5+Math.abs(e.col)*.45;}
  }else if(e.phase==='formation'||e.phase==='boss'){
   e.phase='formation';e.x=v.x;e.y=v.y;
   if(command(e)&&phase==='fleet'){
    e.cast=(e.cast??2.6)-dt;
    if(e.cast<=0&&!enemies.some(q=>q!==e&&command(q)&&['beam-approach','beam','capture-lift'].includes(q.phase))){
     const beamTurn=e.id!=='crown'||((e.castCount??0)%2===0);e.castCount=(e.castCount??0)+1;
     if(beamTurn&&!p.dual&&!p.capture&&!p.rescue&&!enemies.some(q=>q.captured)&&!e.captured){e.phase='beam-approach';e.age=0;e.sx=e.x;e.sy=e.y;e.aim=clamp(p.x,45,W-45);e.beamDwell=0;}
     else {e.phase='warning';e.age=0;e.warning=.65;emit('star-warning');}
    }
   }
  }else if(e.phase==='beam-approach'){
   const q=clamp(e.age/1.1,0,1);e.x=curve(e.sx,e.sx,e.aim,e.aim,smooth(q));e.y=curve(e.sy,e.sy+25,83,97,q);
   if(q>=1){e.phase='beam';e.age=0;e.beamDwell=0;emit('star-beam');}
  }else if(e.phase==='beam'){
   const open=clamp(e.age/.38,0,1),span=8+28*open;
   if(!p.dual&&!p.capture&&!p.rescue&&p.respawn<=0&&Math.abs(p.x-e.x)<span&&e.age>.35){
    e.beamDwell=(e.beamDwell||0)+dt;if(e.beamDwell>=.27){
     p.capture={boss:e.uid,x:p.x,y:p.y,age:0,originX:e.x,originY:e.y,spent:false};e.phase='capture-lift';e.age=0;p.vx=0;emit('star-capture');return;
    }
   }else e.beamDwell=0;
   if(e.age>2.4){e.phase='dive';e.age=0;e.sx=e.x;e.sy=e.y;e.aim=e.x;e.side=side;e.dur=1.0;e.fired=true;emit('star-dive');}
  }else if(e.phase==='capture-lift'){
   // Only the sequence clock may move the captor while the entire wave is held.
   if(!p.capture){e.phase='formation';e.age=0;e.x=v.x;e.y=v.y;e.cast=1.8;}
  }else if(e.phase==='warning'){
   e.x=v.x;e.y=v.y+Math.sin(e.age*23)*2;
   if(e.age>=e.warning){e.phase='dive';e.age=0;e.sx=e.x;e.sy=e.y;e.aim=clamp(p.x+(random()-.5)*33,20,W-20);e.side=e.x<e.aim?1:-1;e.dur=(waveOf(stage)>=5?1.75:2.05)+random()*.34;e.fired=false;emit('star-dive');}
  }else if(e.phase==='dive'){
   const q=clamp(e.age/e.dur,0,1),fade=Math.sin(Math.PI*q);
   const weave=e.id==='hornet'?Math.sin(q*TAU*1.35)*43:e.id==='crystal'?Math.sin(q*TAU)*22:e.id==='sentinel'?Math.sin(q*TAU*2)*21:Math.sin(q*Math.PI)*32;
   e.x=curve(e.sx,e.sx+e.side*54,e.aim,e.aim,q)+weave*fade*e.side*Math.min(1,(1-q)*4);e.y=curve(e.sy,e.sy+25,SHIP_Y-42,H+34,q);
   if(q>.31&&!e.fired&&e.y<SHIP_Y-28){e.fired=true;aimShoot(e,0,83+STAGES[stage-1].tier*7);if(e.id==='crown')for(const i of [-2,-1,1,2])aimShoot(e,i*.22,78+(e.hp<e.maxHp*.5?20:0));if(e.id==='sentinel'&&waveOf(stage)>=5)aimShoot(e,e.side*.25,76+STAGES[stage-1].tier*6);}
   if(q>=1)beginReturn(e);
  }else if(e.phase==='return'){
   if(e.age<e.delay){e.x=e.returnX??e.edge;e.y=H+34;return;}
   const q=clamp((e.age-e.delay)/1.05,0,1),t=smooth(q),x=e.returnX??clamp(e.edge,24,W-24);
   e.x=curve(x,x,v.x,v.x,t);e.y=curve(-28,-12,v.y-12,v.y,t);
   if(q>=1){e.phase='formation';e.age=0;e.cast=e.captured?.65:3.1+random()*1.2;}
  }else if(e.phase==='bonus'){
   if(e.age<e.delay){e.x=e.edge;e.y=-28;return;}
   const q=(e.age-e.delay)/2.25;if(q>=1){e.dead=true;bonusEscaped++;return;}
   const X=x=>e.row%2?W-x:x;
   const paths=[ [[-28,55],[77,100],[168,144],[257,116],[W+28,30]], [[-28,-28],[75,75],[139,156],[222,105],[W+28,-28]], [[80,-28],[124,68],[241,108],[285,164],[W+28,67]], [[-28,114],[118,66],[231,148],[291,83],[W+28,20]], [[-28,-26],[106,110],[184,165],[282,100],[W+28,-26]] ];
   Object.assign(e,flight(paths[e.row%5].map(([x,y])=>[X(x),y]),q));
  }
 }
 function clearStage(){
   if(phase==='clear'||mode!=='playing')return;
   const cfg=STAGES[stage-1];hostiles=[];bolts=[];phase='clear';phaseTimer=1.8;
   stageClearBonus=Math.round((waveOf(stage)+(sectorOf(stage)-1)*.4)*350)+Math.round(stageHits/Math.max(1,stageShots)*350)+(cfg.bonus?stageKills*75+(bonusEscaped===0?1800:0):0);
   emit(cfg.bonus?'star-bonus-clear':'star-stage-clear');addScore(stageClearBonus);burst(p.x,SHIP_Y-14,'#e9e8b9',12);
   // Long campaign milestone: one reserve and a three-ship safety floor, capped.
   if(waveOf(stage)===6&&stage<STAR_RUNNER_STAGES&&lives<5){const before=lives;lives=Math.max(3,lives+1);emit('star-extra-life');burst(p.x,SHIP_Y-24,'#b0e4d0',8,'+'+(lives-before)+(lives-before>1?' SHIPS':' SHIP'));}
 }
 function tickSequence(dt,input){
   // These are presentation/placement-only clocks, not world time. No
   // formation, bullet, cooldown, score, PRNG or other entity advances.
   p.lastAction=!!input.action;p.lastSecondary=!!input.secondary;p.vx=0;
   if(p.capture){
    const a=p.capture,e=enemies.find(q=>q.uid===a.boss&&!q.dead);
    if(!e){p.capture=null;p.inv=Math.max(p.inv,1.5);return;}
    const prior=a.age;a.age=Math.min(CAPTURE_TOTAL,a.age+dt);
    if(!a.spent&&a.age>=CAPTURE_LIFT){
     a.spent=true;e.captured=true;lives--;p.reload=0;p.pulse=0;p.flash=0;emit('star-capture-lock');
     if(lives<=0){p.capture=null;finish(false);return;}
    }
    if(a.spent){
     const v=slot(e),q=smooth(clamp((a.age-CAPTURE_LIFT)/CAPTURE_RETURN,0,1));
     e.x=curve(a.originX,a.originX+(v.x-a.originX)*.2,v.x,v.x,q);
     e.y=curve(a.originY,a.originY-10,v.y-8,v.y,q);
     if(prior<CAPTURE_LIFT+CAPTURE_RETURN&&a.age>=CAPTURE_LIFT+CAPTURE_RETURN)emit('star-reserve');
    }
    if(a.age>=CAPTURE_TOTAL){
     const v=slot(e);e.x=v.x;e.y=v.y;e.phase='formation';e.age=0;e.heading=0;e.cast=.85;e.beamDwell=0;
     p.x=W/2;p.respawn=0;p.capture=null;p.inv=Math.max(p.inv,2.4);
    }
    return;
   }
   if(p.rescue){
    for(let i=fx.length-1;i>=0;i--){const f=fx[i];if(!f.sequence)continue;f.t-=dt;if(f.t<=0)fx.splice(i,1);else{f.x+=f.vx*dt;f.y+=f.vy*dt;}}
    const a=p.rescue;a.age=Math.min(RESCUE_TOTAL,a.age+dt);
    p.x=lerp(a.fromX,W/2,smooth(clamp(a.age/.44,0,1)));
    if(a.age>=RESCUE_TOTAL){p.x=W/2;p.dual=true;p.rescue=null;p.inv=Math.max(p.inv,1.35);emit('star-link');const gameplaySeed=random.state();burst(p.x,p.y,'#a7eddf',12,'DUAL FIGHTER');random.restore(gameplaySeed);}
   }
 }
 function step(dt,input){
   if(mode!=='playing')return;
   if(p.capture||p.rescue){tickSequence(dt,input);return;}
   time+=dt;stageAge+=dt;
   p.inv=Math.max(0,p.inv-dt);p.pulseCd=Math.max(0,p.pulseCd-dt);p.pulse=Math.max(0,p.pulse-dt);p.reload=Math.max(0,p.reload-dt);p.flash=Math.max(0,p.flash-dt);
   chainTimer=Math.max(0,chainTimer-dt);if(chainTimer<=0)chain=0;
   if(p.respawn>0){p.respawn=Math.max(0,p.respawn-dt);if(p.respawn===0){p.x=W/2;emit('star-respawn');}}
   let x=Number(input.x)||0;if(!Number.isFinite(x))x=0;x=Math.abs(x)<.14?0:clamp(x,-1,1);
   const activeAction=!!input.action,trigger=!!input.fire||(activeAction&&!p.lastAction);p.lastAction=activeAction;
   const secondary=!!input.secondary;
   if(secondary&&!p.lastSecondary)pulse();p.lastSecondary=secondary;
   p.vx=x*(p.pulse>0?196:154);if(p.respawn<=0&&!p.capture){const wing=p.dual?8:0;p.x=clamp(p.x+p.vx*dt,LEFT+wing,RIGHT-wing);if(trigger)shoot()}
   for(let i=fx.length-1;i>=0;i--){let f=fx[i];f.t-=dt;if(f.t<=0)fx.splice(i,1);else{f.x+=f.vx*dt;f.y+=f.vy*dt;}}
   if(phase==='clear'){
     phaseTimer-=dt;if(phaseTimer<=0){if(stage>=STAR_RUNNER_STAGES)finish(true);else beginStage(stage+1);}
     return;
   }
   if(phase==='entry'){phaseTimer=Math.max(0,phaseTimer-dt);if(phaseTimer<=0&&!enemies.some(e=>e.phase==='entry'||e.phase==='boss-entry'))phase='fleet';}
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
         const e=front[Math.floor(random()*front.length)];if(e){aimShoot(e,0,67+cfg.tier*7);if(waveOf(stage)>=5&&e.id==='sentinel'&&random()<.4)aimShoot(e,.22,72+cfg.tier*7);}
       }
       shotClock=cfg.shot*(.75+random()*.45);
     }
   }
   for(const e of enemies){const ox=e.x,oy=e.y,inEntry=e.phase==='entry'||e.phase==='boss-entry';moveEnemy(e,dt);const dx=e.x-ox,dy=e.y-oy;if(!inEntry&&Math.hypot(dx,dy)>.04){const angle=Math.atan2(dy,dx)-Math.PI/2;if(e.phase==='bonus'){const h=e.heading||0;e.heading=h+clamp(Math.atan2(Math.sin(angle-h),Math.cos(angle-h)),-.18,.18);}else e.heading=quantizeHeading(angle);}if(p.capture)return;}
   // Swept shot/circle intersection prevents fast bullets skipping over
   // eleven-pixel original sprites on low-FPS cabinet ticks.
   for(let i=bolts.length-1;i>=0;i--){const b=bolts[i],ox=b.x,oy=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;let remove=b.y<TOP-5;
     let target=null,bestY=-Infinity;
     if(!remove)for(const e of enemies){if(e.dead||e.x<-16||e.x>W+16||e.y<TOP-10||e.y>H+10)continue;const r=TYPES[e.id].r;
       if(segmentDistance(ox,oy,b.x,b.y,e.x,e.y)<r&&e.y>bestY){target=e;bestY=e.y;}}
     let captured=null;if(!remove)for(const e of enemies){if(e.dead||!e.captured)continue;const cy=e.y-15;if(segmentDistance(ox,oy,b.x,b.y,e.x,cy)<6&&cy>bestY){captured=e;bestY=cy;}}if(captured){captured.captured=false;emit('star-player-hit');burst(captured.x,captured.y-15,'#eba7a7',9,'FIGHTER LOST');remove=true;}else if(target){strikeEnemy(target);remove=true;}
     if(remove)bolts.splice(i,1);
     if(p.rescue){enemies=enemies.filter(e=>!e.dead);return;}
   }
   // Body collisions are only dangerous during a telegraphed dive.
   if(!cfg.bonus)for(const e of enemies){if(e.dead||e.phase!=='dive'||p.capture||p.respawn>0)continue;if((p.dual?Math.min(Math.hypot(e.x-p.x-8,e.y-p.y),Math.hypot(e.x-p.x+8,e.y-p.y)):Math.hypot(e.x-p.x,e.y-p.y))<TYPES[e.id].r+5&&hurtShip()){killEnemy(e);break;}}
   if(mode!=='playing')return;
   if(p.rescue){enemies=enemies.filter(e=>!e.dead);return;}
   for(let i=hostiles.length-1;i>=0;i--){const b=hostiles[i],ox=b.x,oy=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;
      if(b.x<-9||b.x>W+9||b.y>H||b.y<TOP-5){hostiles.splice(i,1);continue}
      if((p.dual?Math.min(segmentDistance(ox,oy,b.x,b.y,p.x-8,p.y),segmentDistance(ox,oy,b.x,b.y,p.x+8,p.y)):segmentDistance(ox,oy,b.x,b.y,p.x,p.y))<6&&hurtShip())break;
   }
   if(mode!=='playing')return;
   enemies=enemies.filter(e=>!e.dead);
   if(enemies.length===0&&!p.rescue&&!p.capture)clearStage();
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
 const spaceMaps=new Map(),spaceCache=new Map();
 function buildSpaceMap(n){
   const d=SECTORS[(n-1)%SECTORS.length],blocks=[];
   // Three stepped color ramps, irregular 2px dust filaments,
   // and quiet negative-space pockets; cached once per sector.
   for(let y=TOP;y<H-13;y+=2)for(let x=0;x<W;x+=2){
    const ridge=86+24*Math.sin(x*.016+n*.86)+16*Math.cos(x*.033+n);
    const broad=1-Math.abs(y-ridge)/45,filament=.14*Math.sin(x*.067-y*.115+n)+.12*Math.sin(y*.071+x*.044);
    const texture=.08*Math.sin(x*.25+y*.13)*Math.cos(y*.19-x*.1),f=broad+filament+texture;
    const band=f>.92?2:f>.58?1:f>.22?0:-1,grain=((x*13+y*37+n*53)%43)/43;
    if(band>=0&&(grain<.78+Math.max(0,f)*.18))blocks.push([x,y,band]);
   }
   return blocks;
 }
 function drawSpace(c,n){
   const d=SECTORS[(n-1)%SECTORS.length];c.fillStyle='#070a15';c.fillRect(0,0,W,H);
   if(!spaceMaps.has(n))spaceMaps.set(n,buildSpaceMap(n));
   c.globalAlpha=.40;for(const [x,y,k] of spaceMaps.get(n)){c.fillStyle=d.cloud[k];c.fillRect(x,y,2,2);}c.globalAlpha=1;
   // Far sector chart, subtle distant stars, then a shaped planet with a
   // terminator, banded strata, two moons and a low-contrast orbital rim.
   const {x,y,r,planet}=d;c.globalAlpha=.45;
   if(d.ring){for(let i=-r-17;i<=r+17;i++){const q=i/(r+17),ry=px(Math.sqrt(Math.max(0,1-q*q))*8);c.fillStyle=d.cloud[2];for(const dy of [ry+px(i*.17),-ry+px(i*.17)])if(i*i+dy*dy>r*r)c.fillRect(x+i,y+dy,1,1);}}
   c.globalAlpha=1;
   // Opaque dark limb, then a restrained native shade pass. Never show rear
   // orbit or nebula through the planet itself.
   for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
    if(dx*dx+dy*dy>r*r)continue;
    const nz=Math.sqrt(Math.max(0,1-(dx*dx+dy*dy)/(r*r)));
    const light=-dx/r*.6-dy/r*.31+nz*.68;
    const stripe=Math.sin(dy*.19+dx*.08+n)+Math.sin(dx*.12-dy*.18)*.32;
    const band=light<.06?0:light>.58&&stripe>-.12?2:1;
    c.fillStyle=planet[0];c.fillRect(x+dx,y+dy,1,1);c.globalAlpha=.48;c.fillStyle=planet[band];c.fillRect(x+dx,y+dy,1,1);c.globalAlpha=1;
   }
   c.globalAlpha=1;
 }
 function background(c,t,n){
   const d=SECTORS[(n-1)%SECTORS.length],{x,y,r}=d;
   // The pixel clusters and planets never change during a sector. Build a
   // native canvas once, so the scene costs one blit instead of thousands of
   // fill calls per frame on low-end touch devices.
   function getCache(n){if(!spaceCache.has(n)){
     let off=null;try{if(typeof OffscreenCanvas!=='undefined')off=new OffscreenCanvas(W,H);else if(canvas?.ownerDocument?.createElement){off=canvas.ownerDocument.createElement('canvas');off.width=W;off.height=H}}catch{}
     if(off){const sc=off.getContext('2d');if(sc){sc.imageSmoothingEnabled=false;drawSpace(sc,n)}else off=null;}
     spaceCache.set(n,off);while(spaceCache.size>3){const key=spaceCache.keys().next().value;spaceCache.delete(key);spaceMaps.delete(key);}
   }
   return spaceCache.get(n);}
   const cached=getCache(n);
   // During the clear celebration the cockpit travels forward. Old space
   // scrolls below the screen while the next sector enters from the top;
   // at the stage boundary the new map already occupies the whole viewport.
   const travel=phase==='clear'&&n<STAR_RUNNER_STAGES?clamp((1.28-phaseTimer)/1.28,0,1):0;
   const shift=px(H*smooth(travel));
   if(cached&&typeof c.drawImage==='function'){
    if(shift>0){const next=getCache(n+1);c.fillStyle='#070a15';c.fillRect(0,0,W,H);if(next)c.drawImage(next,0,shift-H);c.drawImage(cached,0,shift);}
    else c.drawImage(cached,0,0);
   }else drawSpace(c,n);
   // Star drift and far constellation glints animate independently.
   for(const s of stars){let sy=TOP+((s.y+t*s.speed)%(H-TOP));const inside=(sector,yy)=>Math.hypot(s.x-sector.x,yy-sector.y)<sector.r+1;
    if(shift>0?(sy>=shift?inside(d,sy-shift):inside(SECTORS[n],sy+H-shift)):inside(d,sy))continue;
    c.fillStyle=s.layer===2?(Math.sin(t*2+s.phase)>.75?'#b5cbe4':'#6883a1'):s.layer===1?'#506788':'#2b3c63';c.fillRect(s.x,px(sy),s.layer===2?2:1,1);
    if(s.layer===2&&Math.sin(t*1.6+s.phase)>.91){c.fillRect(s.x,px(sy)-1,1,3);}
   }
   // Dark edge rails locate the safe cockpit lane without mimicking bullets.
   c.fillStyle=d.cloud[0];c.fillRect(0,TOP,3,H-TOP-13);c.fillRect(W-3,TOP,3,H-TOP-13);
   c.fillStyle=d.cloud[1];for(let j=TOP+8;j<H-14;j+=14){c.fillRect(0,j,5,1);c.fillRect(W-5,j,5,1);}
 }
 function outline(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,1);c.fillRect(x,y+h-1,w,1);c.fillRect(x,y,1,h);c.fillRect(x+w-1,y,1,h);}
 function panel(c,x,y,w,h){c.fillStyle='#121a30';c.fillRect(x,y,w,h);outline(c,x,y,w,h,'#726f96');}
 function hud(c){
   c.fillStyle='#0b1427';c.fillRect(0,0,W,TOP);c.fillRect(0,H-13,W,13);
   pixText(c,'SCORE',6,3,'#b6c8e0');pixText(c,fmt(score),6,12,'#f4e6b1');
   pixText(c,'SECTOR '+sectorOf(stage)+'/10  STAGE '+waveOf(stage)+'/6',W/2,3,'#edce9d',1,'center');
   pixText(c,GALAXY[sectorOf(stage)-1].title,W/2,12,'#a9c8d7',1,'center');
   pixText(c,'BEST '+fmt(Math.max(hi,score)),W-6,3,'#b7d2dd',1,'right');
   pixText(c,'LEFT '+enemies.filter(e=>!e.dead).length,W-6,12,'#a1cfc5',1,'right');
   for(let i=0;i<lives;i++)drawSprite(c,SHIP,11+i*14,H-7,.65);
   pixText(c,p?.dual?'DUAL':('HIT '+Math.round(hitMissRatio(shotStats))+'%'),92,H-10,p?.dual?'#a7eddf':'#b7d2dd');
   pixText(c,'PULSE',166,H-10,p?.pulseCd>0?'#9faabe':'#a6f1e1');
   c.fillStyle='#39405f';c.fillRect(200,H-8,40,4);c.fillStyle=p?.pulseCd>0?'#86a6b6':'#9ae9d4';c.fillRect(200,H-8,Math.round(40*(1-(p?.pulseCd||0)/PULSE_COOLDOWN)),4);
   pixText(c,chain>1?'CHAIN X'+chain:'HOLD A - FIRE',W-6,H-10,chain>1?'#f4d794':'#90adb9',1,'right');
   const boss=enemies.find(e=>e.id==='crown'&&!e.dead);
   if(boss){c.fillStyle='#4c3155';c.fillRect(102,TOP,180,3);c.fillStyle='#f0ac8a';c.fillRect(102,TOP,Math.ceil(180*boss.hp/boss.maxHp),3);}
 }
 function drawExplosion(c,f){
   const q=clamp(1-f.t/f.max,0,1),x=px(f.x),y=px(f.y),r=px((f.boss?27:12)*(.30+.70*q));
   // Hot core collapses as discrete expanding, irregular pixel clusters.
   if(q<.34){const core=Math.max(1,px((f.boss?11:5)*(1-q*.9)));c.fillStyle='#fdf0c2';c.fillRect(x-core,y-1,core*2+1,3);c.fillRect(x-1,y-core,3,core*2+1);}
   const count=f.boss?16:9;
   for(let i=0;i<count;i++){const a=i*TAU/count,rr=r+(i%3-1)*2,dx=px(Math.cos(a)*rr),dy=px(Math.sin(a)*rr),size=q>.67?1:i%3===0?3:2;
    c.fillStyle=q<.35?(i%2?'#fff4c5':'#f4ad78'):q<.7?(i%2?f.color:'#d37567'):f.color;
    c.globalAlpha=q>.7?Math.max(0,(1-q)/.3):1;c.fillRect(x+dx,y+dy,size,size);}
   c.globalAlpha=1;
 }
 function renderGame(c){
   background(c,time,stage);
   for(const e of enemies){
     if(e.dead||e.x<-24||e.x>W+24||e.y<-22||e.y>H+22)continue;
     const boss=e.id==='crown';
     const lift=e.phase==='capture-lift'&&p.capture?.boss===e.uid&&!p.capture.spent;
     if(e.phase==='beam'||lift){
      const a=lift?p.capture.age:e.age,q=lift?smooth(clamp(a/CAPTURE_LIFT,0,1)):0,openness=lift?1:clamp(e.age/.38,0,1);
      const bottom=lift?lerp(SHIP_Y+10,e.y+10,q):SHIP_Y+9;
      for(let yy=e.y+7;yy<bottom;yy+=2){const half=(5+27*(yy-e.y)/Math.max(1,SHIP_Y+9-e.y))*openness,band=(yy+Math.floor(a*42))%13;
       c.globalAlpha=band<3?.42:.12;c.fillStyle=band<3?'#a3eae9':'#567fb7';c.fillRect(px(e.x-half),px(yy),Math.max(1,px(half*2)),1);
       c.globalAlpha=.73;c.fillStyle='#7cd8d8';c.fillRect(px(e.x-half),px(yy),1,1);c.fillRect(px(e.x+half),px(yy),1,1);
      }c.globalAlpha=1;
     }
     const warning=e.phase==='warning'||(boss&&e.warning>0);
     if(warning){
       // Only a tiny downward red chevron: readable even over a full convoy.
       const wx=px(e.x),wy=px(e.y)+(boss?19:10);c.fillStyle='#ffbd8d';c.fillRect(wx-3,wy,2,1);c.fillRect(wx+2,wy,2,1);c.fillRect(wx-1,wy+1,3,1);
     }
     // Integer-centred hulls preserve the deliberate entry banks, while
     // attachment-only poses animate settled / attacking ships independently.
     const entry=e.phase==='entry'||e.phase==='boss-entry',steady=entry||e.phase==='formation'||e.phase==='boss';
     drawAlien(c,e,time,steady?px(e.x):e.x,steady?px(e.y):e.y,boss?2:1,
      entry||['dive','return','bonus','beam-approach'].includes(e.phase)?e.heading||0:0);
     if(e.phase==='dive'||e.phase==='return'){c.fillStyle='#c6a5ea';c.fillRect(px(e.x)-1,px(e.y)-8,3,2)}
     if(e.captured)drawSprite(c,SHIP,e.x,e.y-15,.75,false,Math.PI);
     if(e.hp<e.maxHp&&!boss){c.fillStyle='#502840';c.fillRect(px(e.x)-5,px(e.y)-8,10,1);c.fillStyle='#e5b9da';c.fillRect(px(e.x)-5,px(e.y)-8,Math.ceil(10*e.hp/e.maxHp),1);}
   }
   for(const b of bolts){c.fillStyle='#4eb6cd';c.fillRect(px(b.x)-1,px(b.y)-4,3,9);c.fillStyle='#e1fff6';c.fillRect(px(b.x),px(b.y)-4,1,6)}
   for(const b of hostiles){const bx=px(b.x),by=px(b.y);c.fillStyle='#57374b';c.fillRect(bx-2,by-2,5,5);
     c.fillStyle=b.color;c.fillRect(bx-1,by-2,3,5);
     if(b.color==='#f1a9ff'){c.fillRect(bx-2,by,5,1);}
     c.fillStyle='#ffedd1';c.fillRect(bx,by-1,1,2);
   }
   if(p?.capture){
    const a=p.capture,e=enemies.find(q=>q.uid===a.boss);
    if(e&&!a.spent){const q=smooth(clamp(a.age/CAPTURE_LIFT,0,1)),x=lerp(a.x,e.x,q),y=lerp(a.y,e.y-15,q);drawSprite(c,SHIP,x,y,1-.25*q,false,q*Math.PI);}
    if(a.age>=CAPTURE_LIFT+CAPTURE_RETURN){const q=smooth(clamp((a.age-CAPTURE_LIFT-CAPTURE_RETURN)/CAPTURE_READY,0,1)),y=lerp(H+9,p.y,q);drawSprite(c,SHIP,W/2,y,1,false,0);c.fillStyle='#8cdadd';c.fillRect(W/2-2,px(y)+8,4,Math.max(1,px(6*(1-q))));}
   }
   if(p?.rescue){
    const a=p.rescue,q=smooth(clamp(a.age/RESCUE_TOTAL,0,1));
    const merge=smooth(clamp((a.age-.44)/(RESCUE_TOTAL-.44),0,1));
    const x=curve(a.x,a.x,p.x+24,p.x+8,q),y=curve(a.y,a.y-20,p.y-30,p.y,q);
    drawSprite(c,SHIP,x,y,1,false,(1-q)*Math.PI);
    c.fillStyle='#94dfdf';c.globalAlpha=.35;c.fillRect(px(p.x-8*merge)-4,p.y+7,2,4);c.globalAlpha=1;
   }
   if(p&&p.respawn<=0&&!p.capture){if(p.inv>0&&Math.floor(time*10)%2)c.globalAlpha=.36;
     // Layered exhaust taper and a banked ship follow actual lateral input.
     c.fillStyle='#345478';c.fillRect(px(p.x)-3,p.y+6,2,4);c.fillRect(px(p.x)+2,p.y+6,2,4);
     c.fillStyle='#6ac4d8';c.fillRect(px(p.x-Math.sign(p.vx)*2)-3,p.y+9,2,Math.floor(time*16)%3+3);c.fillRect(px(p.x-Math.sign(p.vx)*2)+2,p.y+9,2,Math.floor(time*16+1)%3+3);
     if(p.dual){drawSprite(c,SHIP,p.x-8,p.y,1,false,p.vx*.00065);drawSprite(c,SHIP,p.x+8,p.y,1,false,p.vx*.00065);}else drawSprite(c,SHIP,p.x-(p.rescue?8*smooth(clamp((p.rescue.age-.44)/(RESCUE_TOTAL-.44),0,1)):0),p.y,1,false,p.vx*.00065);
     if(p.pulse>0){
       c.globalAlpha=1;const r=9+48*(1-p.pulse/.52);
       for(let i=0;i<84;i++){const a=i*TAU/84,cx=px(p.x+Math.cos(a)*r),cy=px(p.y+Math.sin(a)*r);c.fillStyle=i%4===0?'#e5fff1':'#66bcd2';c.fillRect(cx,cy,i%4===0?2:1,i%4===0?2:1);}
       const shield=12;for(let i=0;i<20;i++){const a=i*TAU/20;c.fillStyle='#8ddcdb';c.fillRect(px(p.x+Math.cos(a)*shield),px(p.y+Math.sin(a)*shield),1,1);}
     }
     c.fillStyle=Math.floor(time*15)%2?'#66b2d4':'#ffbc78';c.fillRect(px(p.x)-3,p.y+7,2,2);c.fillRect(px(p.x)+2,p.y+7,2,2);
     if(p.flash>0){c.fillStyle='#f2fff4';c.fillRect(px(p.x)-1,p.y-10,3,3);}
     c.globalAlpha=1;
   }
   for(const f of fx){if(f.explosion){drawExplosion(c,f);continue;}c.globalAlpha=Math.min(1,f.t/f.max*2);if(f.label)pixText(c,f.label,f.x,f.y,f.color,1,'center');else{c.fillStyle=f.color;c.fillRect(px(f.x),px(f.y),f.size,f.size)}c.globalAlpha=1;}
   hud(c);
   const sequence=capturePhase();
   if(sequence){
    const a=p.capture||p.rescue,anchorX=p.capture?a.originX:a.fromX,cx=anchorX<W/2?W-86:86;
    const labels={'capture-lift':['TRACTOR LOCK','FLEET HELD'],'capture-return':['SHIP CAPTURED','FLEET HELD'],'reserve-ready':['RESERVE LAUNCH','STAND BY'],'rescue-link':['FIGHTER FREED','JOINING WING']},words=labels[sequence];
    panel(c,cx-64,139,128,27);pixText(c,words[0],cx,144,'#bff0e8',1,'center');pixText(c,words[1],cx,155,'#b6c6e1',1,'center');
   }else if(phase==='entry'&&phaseTimer>0){
     panel(c,90,102,204,32);pixText(c,'STAGE '+stage+' - '+STAGES[stage-1].name,W/2,109,'#f5e0ac',1,'center');
     pixText(c,SECTORS[stage-1].hint,W/2,120,'#b2dece',1,'center');
   }else if(phase==='clear'&&phaseTimer>1.05){
     panel(c,87,96,210,36);pixText(c,STAGES[stage-1].bonus?'BONUS RUN COMPLETE':(waveOf(stage)===6?'SECTOR CLEAR':'STAGE CLEAR'),W/2,103,'#f5e0ac',1,'center');
     pixText(c,STAGES[stage-1].bonus?'HITS '+stageKills+' / '+(p.bonusTarget||40)+'  BONUS '+stageClearBonus:'CLEAR BONUS '+stageClearBonus,W/2,117,'#b2dece',1,'center');
   }else if(phase==='clear'&&stage<STAR_RUNNER_STAGES){
     pixText(c,'NEXT: '+SECTORS[stage].title,W/2,154,'#b2dece',1,'center');
   }
 }
 function drawAttract(c){
   drawStarTitleScene(c);
   drawAlien(c,{id:'moth',uid:1,phase:'formation'},attract,70,120,2);drawAlien(c,{id:'hornet',uid:2,phase:'formation'},attract,117,120,2);drawSprite(c,SHIP,W/2,123,2);
   drawAlien(c,{id:'crystal',uid:3,phase:'formation'},attract,267,116,2);drawAlien(c,{id:'sentinel',uid:4,phase:'formation'},attract,313,116,2);
   pixText(c,'10 SECTORS / 60 STAGES',W/2,139,'#c5c6ed',1,'center');
   pixText(c,'HOLD A - FIRE / X - PULSE',W/2,151,'#abdbcf',1,'center');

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
 function exportSave(){
   if(!available()||!p||!['playing','paused'].includes(mode))return null;
   return JSON.parse(JSON.stringify({version:1,game:'star-runner',mode,runSeed,prng:random.state(),score,lives,nextLife,stage,stageAge,time,kills,uid,shotStats,p,enemies,bolts,hostiles,fx,phase,phaseTimer,diveClock,shotClock,bonusEscaped,stageShots,stageHits,stageKills,stageClearBonus,chain,chainTimer}));
 }
 function importSave(raw){
   if(!available()||!raw||raw.version!==1||raw.game!=='star-runner'||!['playing','paused'].includes(raw.mode))return false;
   let d;try{d=JSON.parse(JSON.stringify(raw));}catch{return false;}
   const finite=(o,keys)=>!!o&&keys.every(k=>Number.isFinite(o[k]));
   const within=(a,cap,check)=>Array.isArray(a)&&a.length<=cap&&a.every(check);
   const validEnemy=e=>{
     if(!finite(e,['uid','row','col','hp','maxHp','x','y','age','delay','hit'])||!Object.hasOwn(TYPES,e.id)||e.maxHp<1||e.hp>e.maxHp)return false;
     if(e.phase==='entry')return finite(e,['entryTime','edge'])&&e.entryTime>0&&(e.entryV===undefined||[2,3,ENTRY_REV].includes(e.entryV)&&finite(e,['entryX','entryY'])&&Math.abs(e.entryX)<1000&&Math.abs(e.entryY)<1000&&(e.entryV!==ENTRY_REV||e.entryResume===true||[-1,1].includes(e.entrySide)&&Number.isInteger(e.entryPattern)&&e.entryPattern>=0&&e.entryPattern<=2)&&(e.entryStartBank===undefined||Number.isFinite(e.entryStartBank)&&Math.abs(e.entryStartBank)<=TAU));
     if(e.phase==='beam-approach')return command(e)&&finite(e,['sx','sy','aim']);
     if(e.phase==='beam'||e.phase==='capture-lift')return command(e)&&finite(e,['cast','beamDwell']);
     if(e.phase==='return'||e.phase==='bonus')return finite(e,['edge']);
     if(e.phase==='dive')return finite(e,['sx','sy','aim','dur','side'])&&e.dur>0;
     if(e.phase==='warning')return finite(e,['warning']);
     if(e.phase==='boss'||e.phase==='boss-entry')return e.id==='crown'&&finite(e,['cast','warning']);
     return e.phase==='formation';
   };
   if(!finite(d,['runSeed','prng','score','lives','nextLife','stage','stageAge','time','kills','uid','phaseTimer','diveClock','shotClock','bonusEscaped','stageShots','stageHits','stageKills','stageClearBonus','chain','chainTimer'])||
      !Number.isInteger(d.stage)||d.stage<1||d.stage>STAR_RUNNER_STAGES||d.lives<1||d.lives>5||d.score<0||d.time<0||
      !['entry','fleet','clear'].includes(d.phase)||
      !finite(d.p,['x','y','vx','reload','inv','respawn','flash','pulseCd','pulse'])||d.p.x<LEFT||d.p.x>RIGHT||d.p.y!==SHIP_Y||
      !finite(d.shotStats,['shotsFired','hits'])||
      (d.p.dual!==undefined&&typeof d.p.dual!=='boolean')||
      (d.p.capture!=null&&(!finite(d.p.capture,['boss','x','y','age'])||d.p.capture.age<0||d.p.capture.age>CAPTURE_TOTAL||!Array.isArray(d.enemies)||!d.enemies.some(e=>e.uid===d.p.capture.boss&&e.phase==='capture-lift'&&command(e)&&!!e.captured===!!d.p.capture.spent)||d.p.capture.spent!==undefined&&(typeof d.p.capture.spent!=='boolean'||!finite(d.p.capture,['originX','originY'])||d.p.capture.spent!==(d.p.capture.age>=CAPTURE_LIFT))||d.p.capture.spent===undefined&&d.p.capture.age>1))||
      (d.p.rescue!=null&&(!finite(d.p.rescue,['x','y','age'])||d.p.rescue.age<0||d.p.rescue.age>RESCUE_TOTAL||d.p.rescue.fromX!==undefined&&!Number.isFinite(d.p.rescue.fromX)||d.p.capture!=null||d.p.dual))||
      (d.p.bonusGroupKills!==undefined&&(!Array.isArray(d.p.bonusGroupKills)||d.p.bonusGroupKills.length!==5||!d.p.bonusGroupKills.every(n=>Number.isInteger(n)&&n>=0&&n<=8)))||
      !within(d.enemies,44,validEnemy)||
      !within(d.bolts,SHOT_CAP,b=>finite(b,['x','y','vx','vy']))||
      !within(d.hostiles,HOSTILE_CAP,b=>finite(b,['x','y','vx','vy'])&&typeof b.color==='string')||
      !within(d.fx,FX_CAP,f=>finite(f,['x','y','vx','vy','t','max'])&&typeof f.color==='string'))return false;
   ({mode,runSeed,score,lives,nextLife,stage,stageAge,time,kills,uid,shotStats,p,enemies,bolts,hostiles,fx,phase,phaseTimer,diveClock,shotClock,bonusEscaped,stageShots,stageHits,stageKills,stageClearBonus,chain,chainTimer}=d);
   p.dual=!!p.dual;p.capture??=null;p.rescue??=null;
   if(p.capture&&p.capture.spent===undefined){const e=enemies.find(q=>q.uid===p.capture.boss);Object.assign(p.capture,{spent:false,originX:e.x,originY:e.y});}
   if(p.rescue)p.rescue.fromX??=p.x;
   p.bonusGroupKills??=Array(5).fill(0);p.bonusTarget??=STAGES[stage-1].bonus?stageKills+bonusEscaped+enemies.filter(e=>!e.dead).length:0;for(const e of enemies){if(command(e))e.cast??=3.2;if(e.phase==='boss-entry'){e.edge??=e.col<4?-26:W+26;e.entryTime??=1.7;e.row=-1;}if(e.id==='crown')e.row=-1;}migrateLegacyEntries();random=rng(runSeed);random.restore(d.prng);stars=starBackdrop(runSeed);p.lastAction=p.lastSecondary=false;stateKey='';notify(true);return true;
 }
 function dispose(){if(disposed)return false;disposed=true;enemies=[];bolts=[];hostiles=[];fx=[];spaceCache.clear();spaceMaps.clear();ctx=null;return true;}
 function inspect(){return {state:getState(),player:p?{...p}:null,enemies:enemies.map(e=>({uid:e.uid,id:e.id,x:e.x,y:e.y,hp:e.hp,phase:e.phase,age:e.age,warning:e.warning,captured:!!e.captured,row:e.row,col:e.col,delay:e.delay,entryTime:e.entryTime,heading:e.heading||0,entryV:e.entryV,entryGroup:e.entryGroup,entrySide:e.entrySide,entryPattern:e.entryPattern})),bolts:bolts.map(b=>({...b})),hostiles:hostiles.map(b=>({...b})),counts:{enemies:enemies.length,bolts:bolts.length,hostiles:hostiles.length,effects:fx.length},bonusEscaped,stageClearBonus,disposed}}
 notify(true);
 return Object.freeze({getState,inspect,start,restart,continueRun,setPaused,dispose,draw,update,exportSave,importSave});
}
