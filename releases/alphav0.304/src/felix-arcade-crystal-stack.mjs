// Crystal Stack — an original, host-clocked falling-block cabinet in Felix's Arcade.
// Original crystal art, typography, cabinet integration, effects, timing, bag, hold and scoring.
// Core bitmask tetromino definitions, block iteration, occupied check and row removal
// are adapted from Jake Gordon and contributors, javascript-tetris, MIT.
// Pinned source: https://github.com/jakesgordon/javascript-tetris/tree/e5c0c42f7dac0f3514a55eff656c6e22e95d68ed
/*
Copyright (c) 2011, 2012, 2013, 2014, 2015, 2016 Jake Gordon and contributors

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
// The cabinet owns the clock, controls, player isolation, persistence and dismissal.
// No network calls, music, listeners, timers, or independent animation frame loop.
export const CRYSTAL_STACK_WIDTH = 384, CRYSTAL_STACK_HEIGHT = 216;
export const CRYSTAL_STACK_COLS = 10, CRYSTAL_STACK_ROWS = 20;
const W=CRYSTAL_STACK_WIDTH,H=CRYSTAL_STACK_HEIGHT,COLS=CRYSTAL_STACK_COLS,ROWS=CRYSTAL_STACK_ROWS;
const BASE_FALL=.82, SOFT_FALL=.045, LOCK_DELAY=.42, DAS=.15, ARR=.045, MAX_RESETS=12, CLEAR_TIME=.145;
const CELL=9, BX=147, BY=25;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const finite=n=>Number.isFinite(Number(n))?Number(n):0;
const palette=[
 null,
 {name:'Quartz',shadow:'#16416a',mid:'#4da5cf',light:'#bce9ff',spark:'#fff4cb'},
 {name:'Carnelian',shadow:'#742739',mid:'#dc674d',light:'#ffc49a',spark:'#fff0c2'},
 {name:'Celestite',shadow:'#40295f',mid:'#ab80ce',light:'#e7c8ff',spark:'#f6eaff'},
 {name:'Jade',shadow:'#135847',mid:'#49a67d',light:'#a6edd0',spark:'#e5f6ad'},
 {name:'Sunstone',shadow:'#78512e',mid:'#d7a04d',light:'#ffe1a3',spark:'#fff4d2'},
 {name:'Rhodonite',shadow:'#633055',mid:'#c25788',light:'#ffb9d4',spark:'#fce7bd'},
 {name:'Lazuli',shadow:'#26396e',mid:'#6769cc',light:'#c0c8ff',spark:'#e9edff'}
];
const IDS=['I','O','T','S','Z','J','L'];
// From jakesgordon/javascript-tetris: a 16-bit row-major 4x4 bitmask for
// every quarter-turn. Standard geometry; all colors and rendering below original.
const shapes=Object.freeze({
 I:Object.freeze([0x0F00,0x2222,0x00F0,0x4444]),
 J:Object.freeze([0x44C0,0x8E00,0x6440,0x0E20]),
 L:Object.freeze([0x4460,0x0E80,0xC440,0x2E00]),
 O:Object.freeze([0xCC00,0xCC00,0xCC00,0xCC00]),
 S:Object.freeze([0x06C0,0x8C40,0x6C00,0x4620]),
 T:Object.freeze([0x0E40,0x4C40,0x4E00,0x4640]),
 Z:Object.freeze([0x0C60,0x4C80,0xC600,0x2640])
});
const value=id=>IDS.indexOf(id)+1;
// MIT upstream eachblock, adapted to immutable shape masks/current state and
// no DOM coupling. This one function supplies movement, collision, lock,
// preview and ghost geometry, so they cannot disagree on occupied cells.
function eachBlock(type,x,y,dir,fn){
 let row=0,col=0;const blocks=shapes[type]?.[dir]||0;
 for(let bit=0x8000;bit>0;bit=bit>>1){
  if(blocks&bit)fn(x+col,y+row);
  if(++col===4){col=0;++row;}
 }
}
export function crystalStackCells(type,rotation=0){
 const out=[];eachBlock(type,0,0,((rotation%4)+4)%4,(x,y)=>out.push([x,y]));return out;
}
function pieceCells(p){const out=[];eachBlock(p.type,p.x,p.y,p.rotation,(x,y)=>out.push([x,y]));return out;}
function emptyBoard(){return Array.from({length:ROWS},()=>new Uint8Array(COLS))}
function canPlace(board,p){
 let result=false;
 eachBlock(p.type,p.x,p.y,p.rotation,(x,y)=>{
  if(x<0||x>=COLS||y<-4||y>=ROWS||(y>=0&&board[y][x]))result=true;
 });
 return !result;
}
function rng(seed){let n=seed>>>0;const next=()=>{n=(n+0x6d2b79f5)>>>0;let t=n;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};next.state=()=>n;return next;}
function shuffledBag(random){
 const a=IDS.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;
}
export function crystalStackBag(seed){
 const random=rng(finite(seed)>>>0);
 return shuffledBag(random);
}
// Quarter-turn checks distinguish the long piece and the three-wide pivot.
// Lateral rescue is rotation-specific and uses one coordinate convention (y down).
// Candidate ordering is deterministic; failed rotation leaves the piece untouched.
const NORMAL_KICKS=Object.freeze({
 '0>1':[[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],
 '1>0':[[0,0],[1,0],[1,1],[0,-2],[1,-2]],
 '1>2':[[0,0],[1,0],[1,1],[0,-2],[1,-2]],
 '2>1':[[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],
 '2>3':[[0,0],[1,0],[1,-1],[0,2],[1,2]],
 '3>2':[[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],
 '3>0':[[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],
 '0>3':[[0,0],[1,0],[1,-1],[0,2],[1,2]]
});
const LONG_KICKS=Object.freeze({
 '0>1':[[0,0],[-2,0],[1,0],[-2,1],[1,-2]],
 '1>0':[[0,0],[2,0],[-1,0],[2,-1],[-1,2]],
 '1>2':[[0,0],[-1,0],[2,0],[-1,-2],[2,1]],
 '2>1':[[0,0],[1,0],[-2,0],[1,2],[-2,-1]],
 '2>3':[[0,0],[2,0],[-1,0],[2,-1],[-1,2]],
 '3>2':[[0,0],[-2,0],[1,0],[-2,1],[1,-2]],
 '3>0':[[0,0],[1,0],[-2,0],[1,2],[-2,-1]],
 '0>3':[[0,0],[-1,0],[2,0],[-1,-2],[2,1]]
});
function kickedRotation(board,p,step){
 if(p.type==='O')return {...p};
 const rotation=(p.rotation+step+4)%4,tests=(p.type==='I'?LONG_KICKS:NORMAL_KICKS)[p.rotation+'>'+rotation];
 for(const [dx,dy] of tests){const q={...p,x:p.x+dx,y:p.y+dy,rotation};if(canPlace(board,q))return q;}
 return null;
}
const letters={
 A:'01110/10001/10001/11111/10001/10001/10001', B:'11110/10001/10001/11110/10001/10001/11110',
 C:'01111/10000/10000/10000/10000/10000/01111', D:'11110/10001/10001/10001/10001/10001/11110',
 E:'11111/10000/10000/11110/10000/10000/11111', F:'11111/10000/10000/11110/10000/10000/10000',
 G:'01111/10000/10000/10111/10001/10001/01111', H:'10001/10001/10001/11111/10001/10001/10001',
 I:'111/010/010/010/010/010/111', J:'00111/00010/00010/00010/10010/10010/01100',
 K:'10001/10010/10100/11000/10100/10010/10001', L:'10000/10000/10000/10000/10000/10000/11111',
 M:'10001/11011/10101/10101/10001/10001/10001', N:'10001/11001/10101/10011/10001/10001/10001',
 O:'01110/10001/10001/10001/10001/10001/01110', P:'11110/10001/10001/11110/10000/10000/10000',
 Q:'01110/10001/10001/10001/10101/10010/01101', R:'11110/10001/10001/11110/10100/10010/10001',
 S:'01111/10000/10000/01110/00001/00001/11110', T:'11111/00100/00100/00100/00100/00100/00100',
 U:'10001/10001/10001/10001/10001/10001/01110', V:'10001/10001/10001/10001/10001/01010/00100',
 W:'10001/10001/10001/10101/10101/11011/10001', X:'10001/10001/01010/00100/01010/10001/10001',
 Y:'10001/10001/01010/00100/00100/00100/00100', Z:'11111/00001/00010/00100/01000/10000/11111',
 '0':'01110/10001/10011/10101/11001/10001/01110','1':'010/110/010/010/010/010/111',
 '2':'01110/10001/00001/00010/00100/01000/11111','3':'11110/00001/00001/01110/00001/00001/11110',
 '4':'00010/00110/01010/10010/11111/00010/00010','5':'11111/10000/10000/11110/00001/00001/11110',
 '6':'01110/10000/10000/11110/10001/10001/01110','7':'11111/00001/00010/00100/01000/01000/01000',
 '8':'01110/10001/10001/01110/10001/10001/01110','9':'01110/10001/10001/01111/00001/00001/01110',
 ':':'0/1/1/0/1/1/0','/':'00001/00001/00010/00100/01000/10000/10000','-':'000/000/000/111/000/000/000',
 '+':'000/010/010/111/010/010/000','!':'1/1/1/1/1/0/1','.':'0/0/0/0/0/1/1',
 "'":'1/1/0/0/0/0/0','?':'11110/00001/00010/00100/00100/00000/00100',' ':'000/000/000/000/000/000/000'
};
const font=Object.fromEntries(Object.entries(letters).map(([k,v])=>[k,v.split('/')]));
function textWidth(s,size=1){return Math.max(0,[...String(s).toUpperCase()].reduce((n,c)=>n+((font[c]||font['?'])[0].length+1)*size,0)-size);}
function text(ctx,s,x,y,color='#e5ecda',size=1,align='left'){
 s=String(s).toUpperCase();if(align==='center')x-=textWidth(s,size)/2;else if(align==='right')x-=textWidth(s,size);
 x=Math.round(x);y=Math.round(y);ctx.fillStyle=color;
 for(const c of s){const g=font[c]||font['?'];for(let r=0;r<7;r++)for(let j=0;j<g[r].length;j++)if(g[r][j]==='1')ctx.fillRect(x+j*size,y+r*size,size,size);x+=(g[0].length+1)*size;}
}
function rect(ctx,x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function poly(ctx,points,color){ctx.fillStyle=color;ctx.beginPath();for(let i=0;i<points.length;i++){const p=points[i];if(i)ctx.lineTo(Math.round(p[0]),Math.round(p[1]));else ctx.moveTo(Math.round(p[0]),Math.round(p[1]));}ctx.closePath();ctx.fill();}
function tile(ctx,x,y,v,size=CELL,phase=0){
 const p=palette[v];if(!p)return;
 // A chipped octagonal mineral silhouette with stepped facets. Every tile gets
 // a consistent dark seam, directional highlight and tiny glint.
 const s=size-1, r=Math.max(1,Math.floor(size*.22)),q=Math.max(1,Math.floor(size*.34));
 poly(ctx,[[x+r,y],[x+s-r,y],[x+s,y+r],[x+s,y+s-r],[x+s-r,y+s],[x+r,y+s],[x,y+s-r],[x,y+r]],p.shadow);
 poly(ctx,[[x+r,y+1],[x+s-r,y+1],[x+s-1,y+r],[x+s-q,y+s-q],[x+r,y+s-1],[x+1,y+s-r],[x+1,y+r]],p.mid);
 poly(ctx,[[x+r,y+1],[x+s-r,y+1],[x+s-q,y+q],[x+q,y+s-q],[x+1,y+r]],p.light);
 poly(ctx,[[x+q,y+s-q],[x+s-q,y+q],[x+s-1,y+s-r],[x+s-r,y+s-1]],p.shadow);
 rect(ctx,x+r,y+r,1,1,p.spark);
 if(phase===1){rect(ctx,x+s-r-1,y+r,1,1,'#fffff3');rect(ctx,x+s-r,y+r-1,1,1,'#fffff3');}
}
function ghostTile(ctx,x,y,v){
 const p=palette[v];ctx.globalAlpha=.42;
 rect(ctx,x+1,y+1,7,1,p.light);rect(ctx,x+1,y+7,7,1,p.light);rect(ctx,x+1,y+2,1,5,p.light);rect(ctx,x+7,y+2,1,5,p.light);
 ctx.globalAlpha=1;
}
// Preview-only quarter-turn for tall J/L pieces; the active piece keeps its
// original spawn orientation and all gameplay still uses crystalStackCells.
export function crystalStackPreview(type,w,h,maxSize=8){
 if(!IDS.includes(type))return null;
 const rotation=type==='J'||type==='L'?1:0,raw=crystalStackCells(type,rotation),xs=raw.map(v=>v[0]),ys=raw.map(v=>v[1]);
 const left=Math.min(...xs),top=Math.min(...ys),cw=Math.max(...xs)-left+1,ch=Math.max(...ys)-top+1;
 const size=Math.max(1,Math.min(maxSize,Math.floor((w-2)/cw),Math.floor((h-2)/ch)));
 return {rotation,size,x:Math.round((w-cw*size)/2),y:Math.round((h-ch*size)/2),cells:raw.map(([a,b])=>[a-left,b-top]),width:cw*size,height:ch*size};
}
function displayPiece(c,type,x,y,w,h,size=8,held=false){
 if(!type){text(c,'-',x+w/2,y+h/2-3,'#799295',1,'center');return}
 const preview=crystalStackPreview(type,w,h,size);if(!preview)return;
 for(const [cx,cy] of preview.cells)tile(c,x+preview.x+cx*preview.size,y+preview.y+cy*preview.size,value(type),preview.size,held?1:0);
}
function crystalLandmark(c,x,y,s,v,lean=0){
 const p=palette[v];const w=s*.6;
 poly(c,[[x-w,y],[x-w*.8,y-s*.65],[x+lean,y-s],[x+w*.85,y-s*.48],[x+w,y]],p.shadow);
 poly(c,[[x-w*.75,y-2],[x-w*.58,y-s*.62],[x+lean,y-s+2],[x+lean,y-s*.25]],p.mid);
 poly(c,[[x+lean,y-s+2],[x+w*.68,y-s*.45],[x+lean,y-s*.25]],p.light);
 poly(c,[[x+lean,y-s*.25],[x+w*.78,y-2],[x-w*.75,y-2]],p.mid);
}
function panel(c,x,y,w,h,title,accent='#79a4a2',theme=CRYSTAL_STACK_STRATA[0]){
 // Recessed slate, carved metal edge, chamfered brass-like corner facets.
 poly(c,[[x+3,y],[x+w-3,y],[x+w,y+3],[x+w,y+h-2],[x+w-3,y+h],[x+3,y+h],[x,y+h-3],[x,y+3]],'#0b1620');
 rect(c,x+3,y+1,w-6,1,theme.edge);rect(c,x+1,y+4,1,h-8,theme.edge);rect(c,x+w-2,y+4,1,h-8,theme.shadow);
 c.save();c.globalAlpha=.78;rect(c,x+2,y+2,w-4,h-4,'#101c2a');c.restore();
 rect(c,x+3,y+3,w-6,12,theme.face);rect(c,x+3,y+15,w-6,1,theme.edge);
 text(c,title,x+w/2,y+6,accent,1,'center');rect(c,x+3,y+3,4,1,theme.edge);rect(c,x+w-7,y+3,3,1,theme.edge);
 for(const xx of [x+3,x+w-5]){rect(c,xx,y+h-4,2,2,theme.edge);rect(c,xx,y+h-4,1,1,'#d0cdb2');}
}
// Five depth strata; each borrows the original crystalline color ramps but
// has its own stone, geological silhouette, and milestone. No noisy overlay.
export const CRYSTAL_STACK_STRATA=Object.freeze([
 {name:'MOSS VAULT',base:'#111e27',shadow:'#142a30',face:'#1d363d',edge:'#496d65',gem:4},
 {name:'AMBER MINE',base:'#241d27',shadow:'#32252a',face:'#493429',edge:'#946a41',gem:5},
 {name:'FROST HALL',base:'#121c34',shadow:'#162b48',face:'#254660',edge:'#6493a5',gem:1},
 {name:'AMETHYST',base:'#21172e',shadow:'#322341',face:'#47335c',edge:'#896197',gem:3},
 {name:'PRISM CORE',base:'#141e35',shadow:'#222b48',face:'#344c5e',edge:'#91a8a9',gem:6}
]);
function stratum(level){return CRYSTAL_STACK_STRATA[Math.min(4,Math.floor(Math.max(0,level-1)/2))]}
function background(c,depth=1){
 const a=stratum(depth);rect(c,0,0,W,H,a.base);
 // Cavern arch and hewn masonry with a deliberate foreground/back plane.
 for(const side of [0,1]){
  const cx=side?W-1:0,u=side?-1:1;
  poly(c,[[cx,1],[cx+u*125,1],[cx+u*111,27],[cx+u*95,49],[cx+u*93,154],[cx+u*122,216],[cx,216]],a.shadow);
  poly(c,[[cx,1],[cx+u*55,1],[cx+u*70,17],[cx+u*33,36],[cx+u*21,93],[cx+u*31,176],[cx+u*60,215],[cx,215]],a.face);
  for(let y=17;y<213;y+=21){const x=side?W-8-(y%3)*3:4+(y%3)*3;rect(c,x,y,5,1,a.edge);}
  for(let j=0;j<4;j++){const x=cx+u*(21+j*18),size=24+(j*13)%33;crystalLandmark(c,x,211,size,a.gem,u*(j-2)*3);}
  // Silhouette of stalactites and side wall ribs away from the drop space.
  for(let j=0;j<5;j++){const xx=cx+u*(13+j*21),yy=8+j%3*5,drop=18+(j*19)%41;
   poly(c,[[xx-7,yy],[xx+7,yy],[xx+u*2,yy+drop]],a.face);
   poly(c,[[xx-7,yy],[xx,yy],[xx+u*2,yy+drop]],a.shadow);
  }
  for(let y=32;y<199;y+=29){rect(c,cx+u*(8+(y%3)),y,2,12,a.face);rect(c,cx+u*(7+(y%3)),y,1,9,a.edge);}

 }
 rect(c,0,0,W,3,a.edge);rect(c,0,H-3,W,3,a.shadow);
}
function bevelWell(c,a){
 rect(c,139,21,106,189,'#091421');rect(c,141,22,102,187,a.edge);
 rect(c,144,24,96,182,a.shadow);rect(c,BX,BY,COLS*CELL,ROWS*CELL,'#071321');
 for(const x of [141,241])for(let y=26;y<205;y+=31){rect(c,x,y,2,3,'#a3d0b6');rect(c,x,y+3,2,1,a.face);}
}

// Eighties engraved mineral marquee: deliberately authored wide, thick glyphs,
// stepped pixel bevels and clustered crystals in three separate depth planes.
const titleGlyphs={C:['0111110','1111111','1100000','1100000','1100000','1100000','1100000','1111111','0111110'],R:['1111100','1111110','1100011','1100011','1111110','1111100','1101100','1100110','1100011'],Y:['1100011','1100011','0110110','0110110','0011100','0011100','0011100','0011100','0011100'],S:['0111110','1111111','1100000','1100000','0111110','0000011','0000011','1111111','0111110'],T:['1111111','1111111','0011100','0011100','0011100','0011100','0011100','0011100','0011100'],A:['0011100','0111110','1100011','1100011','1111111','1111111','1100011','1100011','1100011'],L:['1100000','1100000','1100000','1100000','1100000','1100000','1100000','1111111','1111111'],K:['1100011','1100110','1101100','1111000','1110000','1111000','1101100','1100110','1100011']};
function titleWord(c,word,y,scale,ramp){
 const cols=word.length*8-1,ox=Math.round((W-cols*scale)/2),pixels=[];
 for(let i=0;i<word.length;i++)for(let row=0;row<9;row++)for(let col=0;col<7;col++)if(titleGlyphs[word[i]][row][col]==='1')pixels.push([i*8+col,row]);
 const set=new Set(pixels.map(([a,b])=>a+':'+b));
 for(const [a,b] of pixels)rect(c,ox+a*scale+2,y+b*scale+4,scale,scale,ramp[0]);
 for(const [a,b] of pixels){const x=ox+a*scale,yy=y+b*scale;
   const v=b<3?ramp[3]:b<6?ramp[2]:ramp[1];rect(c,x,yy,scale,scale,v);
   if(!set.has(a+':'+(b-1)))rect(c,x,yy,scale,1,ramp[4]);
   if(!set.has((a-1)+':'+b))rect(c,x,yy,1,scale,ramp[3]);
   if(!set.has(a+':'+(b+1)))rect(c,x,yy+scale-1,scale,1,ramp[0]);
 }
}
function titlePrism(c,x,y,h,v,lean,width){
 const p=palette[v],w=width||Math.round(h*.25),tip=x+lean,shoulder=y-Math.round(h*.68),join=y-Math.round(h*.22);
 // One connected pointed prism, lateral facets share exact vertex joins.
 poly(c,[[x-w,y],[x-w,shoulder],[tip,y-h],[x+w-1,shoulder+7],[x+w,y],[x+2,y+3]],'#101927');
 poly(c,[[x-w+2,y-2],[x-w+2,shoulder],[tip,y-h+2],[tip,join],[x+1,y+1]],p.mid);
 poly(c,[[tip,y-h+2],[x+w-3,shoulder+7],[x+w-2,y-2],[x+1,y+1],[tip,join]],p.shadow);
 poly(c,[[x-w+2,shoulder],[tip,y-h+2],[tip,join],[x-w+2,y-5]],p.light);
 poly(c,[[tip,y-h+2],[tip+Math.sign(lean||1)*2,y-h+8],[x+w-3,shoulder+7],[tip,join]],p.mid);
 rect(c,tip-1,y-h+5,2,4,p.spark);rect(c,x-w+3,shoulder+5,1,Math.max(2,Math.round(h*.2)),p.spark);
}
function drawCrystalAttract(c,clock,high,targetLines){
 rect(c,0,0,W,H,'#10202b');
 // Broad stone arch with stepped ribs. The center retains a darker quiet field.
 for(const [k,s] of [[0,1],[W-1,-1]]){
   poly(c,[[k,0],[k+134*s,0],[k+103*s,25],[k+83*s,60],[k+77*s,116],[k+85*s,170],[k+125*s,215],[k,215]],'#182e3a');
   poly(c,[[k,0],[k+65*s,0],[k+47*s,35],[k+31*s,70],[k+35*s,153],[k+68*s,216],[k,216]],'#24424b');
   poly(c,[[k,0],[k+23*s,0],[k+12*s,45],[k+19*s,83],[k,106]],'#294e56');
   for(let j=0;j<5;j++){const xx=k+s*(9+j*15),yy=2+j%2*4,h=12+(j*13)%28;poly(c,[[xx-5,yy],[xx+7,yy],[xx+s*2,yy+h]],'#1b3441');}
   for(let j=0;j<19;j++){const x=k+s*(8+(j*13)%56),y=46+(j*17)%133;rect(c,x,y,3+(j%3),1,j%4?'#31565b':'#476873');}
 }
 // A shallow rear cluster and stone ledge, then taller middle prisms, then
 // small foreground crystals/gravel. Nothing draws over the central logo.
 for(const [k,s] of [[0,1],[W-1,-1]]){
   poly(c,[[k,163],[k+33*s,152],[k+65*s,172],[k+83*s,216],[k,216]],'#1a3037');
   poly(c,[[k,193],[k+47*s,183],[k+75*s,197],[k+84*s,216],[k,216]],'#0b1922');
   const group=s===1?[[22,180,77,3,5,15],[48,189,56,7,-7,13],[11,196,46,1,-2,10],[38,203,39,4,7,12],[59,210,29,1,-5,9],[18,212,21,5,2,7]]:[[22,180,80,1,-4,15],[48,191,58,4,7,14],[9,195,43,7,-2,10],[33,203,45,6,6,12],[55,210,29,5,4,10],[16,212,22,3,-4,7]];
   for(const [dx,y,h,v,l,w] of group)titlePrism(c,k+s*dx,y,h,v,l*s,w);
   for(let j=0;j<17;j++){const x=k+s*(4+(j*23)%70),y=204+(j*7)%10;rect(c,x,y,2+j%3,1,j%3?'#385051':'#57797a');}
   // Floating stack-shaped minerals above clusters use actual tile art, with
   // no rectangular frame or text obscuring them.
   for(const [id,dx,yy,v] of (s===1?[['T',24,48,3],['S',47,86,4]]:[['L',25,46,7],['O',50,90,2]])){
     const bob=Math.round(Math.sin(clock*1.35+dx*.1)*2);for(const [a,b] of crystalStackCells(id,id==='L'?1:0))tile(c,k+s*dx+s*a*7,yy+b*7+bob,v,7,0);
   }
 }
 // Carved central gemstone shield; dimensional rim is drawn behind lettering.
 const slab=[[91,35],[113,19],[166,19],[192,12],[218,19],[271,19],[293,35],[303,55],[303,130],[288,149],[96,149],[81,130],[81,55]];
 poly(c,slab.map(([x,y])=>[x+2,y+5]),'#07131e');poly(c,slab,'#244854');
 poly(c,[[94,36],[115,22],[167,22],[192,16],[217,22],[269,22],[290,37],[300,55],[300,128],[286,145],[98,145],[84,128],[84,55]],'#56828a');
 poly(c,[[97,39],[116,26],[168,26],[192,21],[216,26],[268,26],[287,39],[296,57],[296,127],[284,141],[100,141],[88,127],[88,57]],'#142938');
 rect(c,106,138,14,1,'#385b68');rect(c,264,138,14,1,'#385b68');
 for(const x of [93,289])for(const y of [53,124]){rect(c,x-2,y,5,1,'#8eafb0');rect(c,x,y-2,1,5,'#8eafb0');}
 // Small center gem crest and pendant gold underlining.
 titlePrism(c,192,39,19,4,0,7);
 text(c,"FELIX'S ARCADE",192,42,'#9bc1bc',1,'center');
 titleWord(c,'CRYSTAL',51,4,['#264f62','#669aab','#8fcabb','#c6ead4','#f3f3bc']);
 titleWord(c,'STACK',92,4,['#6a492d','#cf9949','#e0ba73','#f1daa0','#fff1cb']);
 text(c,'BUILD. CLEAR. DESCEND.',192,135,'#a8c7c6',1,'center');
 text(c,'BEST '+fmt(high)+' / '+targetLines+' LINES',192,153,'#acccc9',1,'center');
 rect(c,0,0,W,2,'#547982');rect(c,0,H-2,W,2,'#26444c');
}

function fmt(n){return String(Math.floor(n)).padStart(6,'0');}
function timeFmt(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(Math.floor(s%60)).padStart(2,'0')}
export function createCrystalStackGame({canvas=null,seed=0x4c6a3351,highScore=0,onStateChange=null,onSound=null,rules={}}={}){
 let c=canvas?.getContext?.('2d')||null;
 if(canvas){canvas.width=W;canvas.height=H;if(c)c.imageSmoothingEnabled=false;}
 const baseSeed=finite(seed)>>>0, targetLines=clamp(Math.floor(finite(rules.targetLines)||100),1,10000);
 let high=Math.max(0,Math.floor(finite(highScore))),random=rng(baseSeed),disposed=false,mode='title',resumeMode='playing',clock=0,elapsed=0;
 let board=emptyBoard(),active=null,queue=[],held=null,holdUsed=false,score=0,lines=0,level=1,pieces=0,combo=-1,bestCombo=0,lastClear=0,quads=0,streak=0,spinClears=0,perfectClears=0,rotatedLast=false,spinPending=false,dropTrace=null,impact=null,prismBurst=null,ripple=null;
 let fallClock=0,lockClock=0,resets=0,clearClock=0,pendingRows=[],fx=[],banner='',bannerTime=0,prev={up:false,action:false,secondary:false,fire:false,drop:false},hDir=0,hClock=0,didRepeat=false,sig='';
 const sound=id=>{try{onSound?.(id)}catch{}};
 function getState(){return {title:'CRYSTAL STACK',mode,score,highScore:high,lines,level,pieces,combo:Math.max(0,combo),bestCombo,lastClear,quads,time:elapsed,targetLines,stratum:stratum(level).name,streak,spinClears,perfectClears,hold:held,holdLabel:held?'SWAP':'HOLD',next:queue.slice(0,3),canHold:!holdUsed,paused:mode==='paused'};}
 function notify(force=false){if(disposed||!onStateChange)return;const s=getState();const key=JSON.stringify([s.mode,s.score,s.highScore,s.lines,s.level,s.pieces,s.combo,s.bestCombo,s.lastClear,s.quads,s.streak,s.spinClears,s.perfectClears,s.hold,s.canHold,s.next,Math.floor(s.time)]);if(force||key!==sig){sig=key;onStateChange(s);}}
 function addScore(n){score+=n;high=Math.max(high,score);}
 function fillQueue(){while(queue.length<7)queue.push(...shuffledBag(random));}
 function spawn(type=null,used=false){
  if(disposed||mode!=='playing')return false;
  fillQueue();const id=type||queue.shift();active={type:id,rotation:0,x:id==='O'?4:3,y:-1};fillQueue();
  holdUsed=used;fallClock=lockClock=resets=0;rotatedLast=false;
  if(!canPlace(board,active)){mode='lost';active=null;banner='STACK FULL';bannerTime=2.5;sound('lose');notify(true);return false}
  return true;
 }
 function start(newSeed=baseSeed){
  if(disposed)return false;random=rng(finite(newSeed)>>>0);mode='playing';resumeMode='playing';elapsed=score=lines=pieces=lastClear=quads=bestCombo=0;level=1;combo=-1;streak=spinClears=perfectClears=0;rotatedLast=spinPending=false;dropTrace=null,impact=null,prismBurst=null,ripple=null;
  board=emptyBoard();queue=[];active=null;held=null;holdUsed=false;fallClock=lockClock=resets=clearClock=0;pendingRows=[];fx=[];banner='';bannerTime=0;prev={up:false,action:false,secondary:false,fire:false,drop:false};hDir=hClock=0;didRepeat=false;sig='';sound('start');spawn();notify(true);return true;
 }
 function restart(){return start();}
 function setPaused(value=true){
  if(disposed)return false;
  if(value&&mode==='playing'){resumeMode=mode;mode='paused';sound('stop');hDir=hClock=0;didRepeat=false;notify(true);return true;}
  if(!value&&mode==='paused'){mode=resumeMode;hDir=hClock=0;didRepeat=false;notify(true);return true;}
  return false;
 }
 function grounded(){return !!active&&!canPlace(board,{...active,y:active.y+1});}
 function move(dx,dy,manual=false){
  if(!active)return false;const was=grounded(),p={...active,x:active.x+dx,y:active.y+dy};
  if(!canPlace(board,p))return false;active=p;if(manual&&dx){rotatedLast=false;sound('move');}
  if(dy>0)lockClock=0;
  else if(manual&&was&&resets<MAX_RESETS){lockClock=0;resets++;}
  return true;
 }
 function rotate(step){
  if(!active)return false;const was=grounded(),p=kickedRotation(board,active,step);
  if(!p)return false;
  if(p.rotation===active.rotation&&p.x===active.x&&p.y===active.y)return false;
  active=p;rotatedLast=true;sound('rotate');if(was&&resets<MAX_RESETS){resets++;lockClock=0;}
  return true;
 }
 function ghost(){
  if(!active)return null;const q={...active};while(canPlace(board,{...q,y:q.y+1}))q.y++;return q;
 }
 function landing(cells,v,locked=true,strength=1){
  impact={cells:cells.map(([x,y])=>[x,y]),v,locked,t:0,duration:.18,strength};
  // Trace pressure through existing occupied support columns. Visual only:
  // no mutation to board, occupied cells, placement, or score.
  const points=new Map(),has=(x,y)=>cells.some(([a,b])=>a===x&&b===y);
  for(const [x,y] of cells){
   if(has(x,y+1)||!board[y+1]?.[x])continue;
   for(let depth=0;depth<4&&board[y+1+depth]?.[x];depth++){
    const row=y+1+depth;const put=(cx,cy,d,scale)=>{const key=cy*COLS+cx,old=points.get(key);if(!old||scale>old.scale)points.set(key,{x:cx,y:cy,delay:d*.028,scale});};
    put(x,row,depth,strength*Math.pow(.65,depth));
    if(depth<2)for(const dx of [-1,1])if(board[row]?.[x+dx]&&!has(x+dx,row))put(x+dx,row,depth+1,strength*.45*Math.pow(.65,depth));
   }
  }
  if(points.size)ripple={cells:[...points.values()],t:0,duration:.31,strength};
 }
 function drawContact(x,y,v,contact){
  const k=clamp((ripple.t-contact.delay)/.20,0,1);
  if(k<=0||k>=1){tile(c,BX+x*CELL,BY+y*CELL,v,CELL);return;}
  // Two native pixels of compression on hard contact, then a small rebound.
  const pulse=k<.30?Math.sin(k/.30*Math.PI/2):k<.63?Math.cos((k-.30)/.33*Math.PI)*.75+.25:-.5*Math.sin((1-k)/.37*Math.PI/2);
  const sy=1-.25*contact.scale*pulse,sx=1+.12*contact.scale*pulse;
  const px=BX+x*CELL,py=BY+y*CELL;c.save();c.beginPath();c.rect(BX,BY,COLS*CELL,ROWS*CELL);c.clip();c.translate(px+CELL/2,py+CELL);c.scale(sx,sy);c.translate(-px-CELL/2,-py-CELL);tile(c,px,py,v,CELL);c.restore();
 }
 function drawImpact(p){
  const k=clamp(p.t/p.duration,0,1),raw=k<.38?1-.25*(k/.38):k<.72?.75+.37*((k-.38)/.34):1.12-.12*((k-.72)/.28),squash=1+(raw-1)*(p.strength??1);
  const sx=1+(1-squash)*.6,xMid=(Math.min(...p.cells.map(([x])=>x))+Math.max(...p.cells.map(([x])=>x))+1)*CELL/2+BX;
  const bottom=BY+(Math.max(...p.cells.map(([,y])=>y))+1)*CELL;
  c.save();c.beginPath();c.rect(BX,BY,COLS*CELL,ROWS*CELL);c.clip();
  c.translate(xMid,bottom);c.scale(sx,squash);c.translate(-xMid,-bottom);
  for(const [x,y] of p.cells)if(y>=0)tile(c,BX+x*CELL,BY+y*CELL,p.v,CELL,1);
  c.restore();
 }
 function shatter(rows){
  const quad=rows.length===4;
  prismBurst={rows:rows.slice(),quad,t:0,duration:quad?.66:.36};
  const old=rows.map(y=>Array.from(board[y]));for(let j=0;j<rows.length;j++)for(let x=0;x<COLS;x++){
   if(fx.length>=180)break;
   for(let k=0;k<(quad?4:3);k++)fx.push({x:BX+x*CELL+4,y:BY+rows[j]*CELL+4,vx:(x-4.5)*(quad?15:8)+(k-1.5)*13+(x*j*7+k*3)%11-5,vy:-18-(x*17+j*11+k*13)%48,t:(quad?.62:.38)+(x%4)*.05,max:quad?.78:.53,color:k===0?'#fff1b7':quad&&k===2?'#d6b0ff':quad&&k===3?'#9debd5':palette[old[j][x]]?.light||'#d5f0e3',shape:(x+j+k)%3});
  }
 }
 function isCornerSpin(p){
  if(p.type!=='T'||!rotatedLast)return false;
  // T pivot is at (1,1) in these local masks for all four turns.
  const filled=(x,y)=>x<0||x>=COLS||y>=ROWS||(y>=0&&!!board[y][x]);
  return [[0,0],[2,0],[0,2],[2,2]].filter(([x,y])=>filled(p.x+x,p.y+y)).length>=3;
 }
 function finishClear(){
  if(!pendingRows.length)return;
  const num=pendingRows.length;
  shatter(pendingRows);impact=null;ripple=null;
  // MIT source removeLine's gravity-preserving row shift, adapted to collect
  // all complete rows before clearing (flash phase), then compact bottom-up.
  // Sequential write/read pointers preserve the exact order of uncleared rows.
  let write=ROWS-1;const clearSet=new Set(pendingRows);
  for(let y=ROWS-1;y>=0;y--)if(!clearSet.has(y)){board[write]=board[y];write--;}
  for(let y=write;y>=0;y--)board[y]=new Uint8Array(COLS);
  pendingRows=[];clearClock=0;lastClear=num;combo++;bestCombo=Math.max(bestCombo,combo);
  if(num===4)quads++;
  const points=[0,120,340,620,1040][num]??1040;
  const special=num===4||spinPending,backToBack=special&&streak>0,perfect=board.every(row=>!row.some(Boolean));
  if(special)streak++;else streak=0;
  if(spinPending)spinClears++;if(perfect)perfectClears++;
  addScore((points+(spinPending?240*num:0)+(backToBack?Math.floor(points*.45):0)+(perfect?1500:0))*level+Math.max(0,combo)*75*level);
  const prevDepth=stratum(level).name,priorLevel=level;lines+=num;level=1+Math.floor(lines/10);sound(num===4?'quad':'clear');if(level!==priorLevel)sound('level');
  banner=num===4?'PRISM BREAK!':num===3?'TRIPLE CLEAR':num===2?'DOUBLE CLEAR':'LINE CLEAR';
  if(spinPending)banner='T SPIN '+num+'!';else if(backToBack)banner='PRISM CHAIN!';else if(combo>0)banner='COMBO '+(combo+1)+'!';
  if(num===4)banner=perfect?'PURE PRISM X4!':'PRISM BREAK X4!';else if(perfect)banner='PURE PRISM!';else if(prevDepth!==stratum(level).name)banner=stratum(level).name;
  spinPending=false;bannerTime=1.6;
  if(lines>=targetLines){mode='won';active=null;sound('win');notify(true);return;}
  spawn();notify(true);
 }
 function lock(hard=false){
  if(!active)return false;
  const cells=pieceCells(active);if(impact&&(!impact.locked||!impact.cells.every(([x,y])=>cells.some(([a,b])=>a===x&&b===y))))impact=null;
  if(cells.some(([,y])=>y<0)){mode='lost';active=null;banner='STACK FULL';bannerTime=2.5;sound('lose');notify(true);return false;}
  spinPending=isCornerSpin(active);const v=value(active.type);eachBlock(active.type,active.x,active.y,active.rotation,(x,y)=>{board[y][x]=v;});
  sound(hard?'drop':'lock');pieces++;active=null;pendingRows=board.map((row,y)=>row.every(Boolean)?y:-1).filter(y=>y>=0);
  if(pendingRows.length){clearClock=CLEAR_TIME;notify(true);}
  else{combo=-1;lastClear=0;spinPending=false;spawn();notify(true);}
  return true;
 }
 function hardDrop(){
  if(!active)return false;const q=ghost();dropTrace={cells:pieceCells(active),distance:q.y-active.y,color:palette[value(active.type)].light,t:.14};addScore(Math.max(0,q.y-active.y)*2);active=q;landing(pieceCells(q),value(q.type),true);lock(true);return true;
 }
 function holdPiece(){
  if(!active||holdUsed)return false;
  const current=active.type,old=held;held=current;sound('hold');spawn(old,true);notify(true);return true;
 }
 function stepHorizontal(dt,dir){
  if(dir!==hDir){hDir=dir;hClock=0;didRepeat=false;if(dir)move(dir,0,true);return;}
  if(!dir)return;
  hClock+=dt;let interval=didRepeat?ARR:DAS;
  while(hClock>=interval){hClock-=interval;move(dir,0,true);didRepeat=true;interval=ARR;}
 }
 function advanceStep(dt,soft,slow){
  if(pendingRows.length){clearClock-=dt;if(clearClock<=0)finishClear();return;}
  if(!active)return;
  const interval=soft?Math.min(SOFT_FALL,Math.max(.055,BASE_FALL*Math.pow(.82,level-1))):Math.max(.055,BASE_FALL*Math.pow(.82,level-1));
  fallClock+=dt*(slow&&!soft?.75:1);
  while(fallClock>=interval&&active){
   fallClock-=interval;if(move(0,1)){if(soft)addScore(1);if(grounded())landing(pieceCells(active),value(active.type),false,soft?.72:.48);}
   else{fallClock=0;break;}
  }
  if(active&&grounded()){lockClock+=dt;if(lockClock>=LOCK_DELAY)lock();}
  else if(active)lockClock=0;
 }
 function animateFx(dt){if(ripple&&(ripple.t+=dt)>=ripple.duration)ripple=null;if(impact&&(impact.t+=dt)>=impact.duration)impact=null;if(prismBurst&&(prismBurst.t+=dt)>=prismBurst.duration)prismBurst=null;for(const p of fx){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=90*dt;}fx=fx.filter(p=>p.t>0);bannerTime=Math.max(0,bannerTime-dt);if(dropTrace){dropTrace.t-=dt;if(dropTrace.t<=0)dropTrace=null;}}
 function update(delta=0,input={}){
  if(disposed)return false;const dt=clamp(finite(delta),0,.25);clock+=dt;
  const x=finite(input.x),y=finite(input.y),up=y<-.55,dir=Math.abs(x)>.45?Math.sign(x):0,soft=y>.48;
  const keys={up,action:!!input.action,secondary:!!input.secondary,fire:!!input.fire,drop:!!input.drop};
  const edge=k=>keys[k]&&!prev[k];
  if(mode!=='playing'){prev=keys;return true;}
  elapsed+=dt;animateFx(dt);
  // Menu/hold/rotation/hard drop use edges; repeat is only for translation/down.
  if(active&&edge('secondary'))holdPiece();
  if(active&&edge('action'))rotate(1);
  else if(active&&edge('fire'))rotate(-1);
  const dropped=active&&edge('drop')&&hardDrop();
  prev=keys;
  if(!dropped&&active)stepHorizontal(dt,dir);
  else if(!dir){hDir=hClock=0;didRepeat=false;}
  // Deterministic fixed substep for lock delay, gravity and row clearing.
  let left=dt;while(left>1e-7&&mode==='playing'){const step=Math.min(left,1/120);advanceStep(step,soft&&!dropped,up&&!dropped);left-=step;}
  notify();return true;
 }
 function drawGame(){
  background(c,level);const a=stratum(level);
  // Narrow HUD framing keeps the full-height 20-row field large on phones.
  rect(c,10,6,364,15,a.edge);rect(c,11,7,362,13,'#10202c');
  for(const x of [17,362]){tile(c,x,9,a.gem,8,1);}
  text(c,'CRYSTAL STACK',192,10,'#c4f1d8',1,'center');
  bevelWell(c,a);
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++){
   const px=BX+x*CELL,py=BY+y*CELL;rect(c,px+1,py+1,CELL-1,CELL-1,(x+y)%2?'#12202c':'#0e1b28');
   if(board[y][x]&&!(impact?.locked&&impact.cells.some(([a,b])=>a===x&&b===y))){const contact=ripple?.cells.find(q=>q.x===x&&q.y===y);if(contact)drawContact(x,y,board[y][x],contact);else tile(c,px,py,board[y][x],CELL);}
  }
  if(impact?.locked)drawImpact(impact);if(dropTrace){c.save();c.globalAlpha=Math.min(.25,dropTrace.t*1.9);for(const [x,y] of dropTrace.cells)rect(c,BX+x*CELL+3,BY+Math.max(0,y)*CELL,3,Math.min((ROWS-Math.max(0,y))*CELL,dropTrace.distance*CELL),dropTrace.color);c.restore();}
  if(pendingRows.length)for(const y of pendingRows){
   const q=1-clamp(clearClock/CLEAR_TIME,0,1),w=Math.round(COLS*CELL*Math.min(1,q*2)),center=BX+(COLS*CELL-w)/2;
   c.save();c.globalAlpha=.32+.46*Math.sin(q*Math.PI);rect(c,center,BY+y*CELL,w,CELL,pendingRows.length===4?'#ffdd8f':'#a9efdb');
   c.restore();
   rect(c,center,BY+y*CELL+4,w,1,'#fff8bd');
  }
  if(active){
   const q=ghost();if(q&&q.y!==active.y)for(const [x,y] of pieceCells(q))if(y>=0)ghostTile(c,BX+x*CELL,BY+y*CELL,value(active.type));
   if(impact&&!impact.locked&&impact.cells.every(([x,y])=>pieceCells(active).some(([a,b])=>a===x&&b===y)))drawImpact(impact);else for(const [x,y] of pieceCells(active))if(y>=0)tile(c,BX+x*CELL,BY+y*CELL,value(active.type),CELL,1);
   if(grounded()&&lockClock>0){const extent=1-clamp(lockClock/LOCK_DELAY,0,1);for(const [x,y] of pieceCells(active))if(y>=0)rect(c,BX+x*CELL+1,BY+y*CELL+7,Math.max(1,Math.round(7*extent)),1,'#fff4bb');}
  }
  if(prismBurst){
   const {quad,rows,t,duration}=prismBurst,u=t/duration,alpha=(1-u)*.72;
   c.save();c.globalAlpha=alpha;
   for(const y of rows){const cy=BY+y*CELL+4,spread=Math.round(u*(quad?49:28));
    for(const sign of [-1,1]){const xx=BX+COLS*CELL/2+sign*spread;rect(c,xx-2,cy-1,4,2,quad?'#ffedb0':'#bef3db');}
   }
   if(quad){const cy=BY+(rows[0]+rows.at(-1)+1)*CELL/2,rx=Math.round(7+u*45),ry=Math.round(4+u*24);
    for(const color of ['#ffbf7d','#d6b0ff','#9debd5']){const n=color==='#ffbf7d'?0:color==='#d6b0ff'?3:6;
     for(const sign of [-1,1]){rect(c,BX+45+sign*(rx+n),cy-ry,1,ry*2,color);rect(c,BX+45-rx,cy+sign*(ry+n),rx*2,1,color);}
    }
    c.globalAlpha=(1-u)*.9;
    for(const x of [140,242])rect(c,x,22,2,187,'#f7d897');
   }
   c.restore();
  }
  if(fx.length){
   c.save();c.beginPath();c.rect(BX-1,BY-1,COLS*CELL+2,ROWS*CELL+2);c.clip();
   for(const p of fx){c.globalAlpha=clamp(p.t*2.6,0,1);if(p.t>.3&&p.shape===0){rect(c,p.x+1,p.y-1,1,3,p.color);rect(c,p.x,p.y,3,1,p.color);}else if(p.t>.3&&p.shape===1){rect(c,p.x,p.y,2,2,p.color);rect(c,p.x+1,p.y-1,2,1,p.color);}else rect(c,p.x,p.y,p.t>.3?2:1,1,p.color);}
   c.restore();c.globalAlpha=1;
  }
  panel(c,14,28,122,56,'SCORE','#cce4d5',a);
  text(c,fmt(score),75,49,'#e4f7cf',2,'center');
  text(c,'BEST '+fmt(high),75,70,'#8aaea9',1,'center');
  panel(c,14,89,122,58,a.name,'#d4e1c7',a);
  text(c,'LEVEL',22,108,'#a5bdc0',1);text(c,level,126,108,'#f0ddb1',1,'right');
  text(c,'LINES',22,121,'#a5bdc0',1);text(c,lines+'/'+targetLines,126,121,'#d2f3d3',1,'right');
  rect(c,22,132,106,7,'#172630');
  for(let k=0;k<5;k++){const seg=Math.min(1,Math.max(0,(lines/targetLines)*5-k));rect(c,23+k*21,133,19,5,'#293d48');if(seg)rect(c,23+k*21,133,Math.round(19*seg),5,palette[CRYSTAL_STACK_STRATA[k].gem].mid);rect(c,23+k*21,133,Math.round(19*seg),1,palette[CRYSTAL_STACK_STRATA[k].gem].light);}
  panel(c,14,152,122,45,'RECORD','#cce4d5',a);
  text(c,'TIME '+timeFmt(elapsed),22,172,'#c9dedf');
  text(c,'CHAIN '+streak+'  T '+spinClears+'  Q '+quads,22,185,'#c9dedf');
  panel(c,250,28,120,50,held?'SWAP':'HOLD',holdUsed?'#829a9b':'#abdcc4',a);
  displayPiece(c,held,256,45,108,29,8,!holdUsed);
  panel(c,250,83,120,77,'NEXT','#cce4d5',a);
  for(let i=0;i<3;i++){
   const y=100+i*18;rect(c,258,y,104,16,(i===0?'#1a3b43':'#152933'));text(c,String(i+1),263,y+5,'#65858e');displayPiece(c,queue[i],277,y,77,16,7,i===0);
  }
  panel(c,250,165,120,45,'CONTROLS','#cce4d5',a);
  text(c,held?'A TURN / X SWAP':'A TURN / X HOLD',310,183,'#becfd0',1,'center');
  text(c,'Y DROP / DOWN SOFT',310,191,'#8fabb4',1,'center');
  text(c,'UP SLOW FALL',310,201,'#a6d9d3',1,'center');
  if(bannerTime>0&&banner){const bw=Math.max(98,textWidth(banner)+8);rect(c,192-bw/2,8,bw,12,'#173c45');text(c,banner,192,10,'#fff0b8',1,'center');}
  // Corner highlights and serial grid ticks.
  for(let j=0;j<ROWS;j+=5){rect(c,141,BY+j*CELL,2,1,'#d0e8bc');rect(c,241,BY+j*CELL,2,1,'#d0e8bc');}
 }
 function drawTitle(){
   drawCrystalAttract(c,clock,high,targetLines);
 }
 function draw(){
  if(disposed||!c)return false;
  if(mode==='title'){drawTitle();return true;}
  drawGame();
  if(mode==='paused'||mode==='lost'||mode==='won'){
   c.globalAlpha=.7;rect(c,0,0,W,H,'#080f1c');c.globalAlpha=1;
   rect(c,89,71,206,77,'#85b5a7');rect(c,91,73,202,73,'#1b3440');rect(c,95,77,194,65,'#10212e');
   const title=mode==='paused'?'PAUSED':mode==='won'?'PRISM MASTER':'STACK FULL';
   text(c,title,192,84,'#e5f7d3',2,'center');
   text(c,mode==='paused'?'TAKE A BREATH':mode==='won'?'ALL LAYERS CLEARED':('SCORE '+fmt(score)),192,108,'#a3c9c6',1,'center');
   text(c,mode==='paused'?'START TO RESUME':'START TO PLAY AGAIN',192,126,'#f6db9e',1,'center');
  }
  return true;
 }
 function exportSave(){
  if(disposed||!['playing','paused'].includes(mode))return null;
  return {v:1,kind:'crystal-stack',targetLines,random:random.state(),board:board.map(row=>Array.from(row)),active:active?{...active}:null,queue:queue.slice(),held,holdUsed,score,high,lines,level,pieces,combo,bestCombo,lastClear,quads,streak,spinClears,perfectClears,rotatedLast,spinPending,elapsed,clock,fallClock,lockClock,resets,clearClock,pendingRows:pendingRows.slice(),banner,bannerTime};
 }
 function importSave(save,validateOnly=false){
  const validNum=(v,max=1e9,min=0)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
  const int=(v,max,min=0)=>Number.isInteger(v)&&validNum(v,max,min);
  if(disposed||!save||save.v!==1||save.kind!=='crystal-stack'||save.targetLines!==targetLines||!int(save.random,0xffffffff)||!Array.isArray(save.board)||save.board.length!==ROWS||save.board.some(row=>!Array.isArray(row)||row.length!==COLS||row.some(n=>!int(n,7))))return false;
  if(!Array.isArray(save.queue)||save.queue.length<3||save.queue.length>14||save.queue.some(id=>!IDS.includes(id))||!(save.held===null||IDS.includes(save.held))||!Array.isArray(save.pendingRows)||save.pendingRows.length>4||save.pendingRows.some(y=>!int(y,ROWS-1))||new Set(save.pendingRows).size!==save.pendingRows.length)return false;
  if(['score','high','pieces','bestCombo','lastClear','quads','streak','spinClears','perfectClears'].some(k=>!int(save[k],1e9))||!int(save.lines,targetLines-1)||save.level!==1+Math.floor(save.lines/10)||!int(save.combo,1e9,-1)||!int(save.resets,MAX_RESETS)||['elapsed','clock','fallClock','lockClock','clearClock','bannerTime'].some(k=>!validNum(save[k])))return false;
  if(['holdUsed','rotatedLast','spinPending'].some(k=>typeof save[k]!=='boolean')||typeof save.banner!=='string'||save.banner.length>40)return false;
  const nextBoard=save.board.map(row=>Uint8Array.from(row)),q=save.active;
  if(q){if(!IDS.includes(q.type)||!int(q.x,COLS,-4)||!int(q.y,ROWS,-4)||!int(q.rotation,3)||save.pendingRows.length||!canPlace(nextBoard,q))return false;}
  else if(!save.pendingRows.length||save.pendingRows.some(y=>!nextBoard[y].every(Boolean)))return false;
  if(validateOnly)return true;
  board=nextBoard;active=q?{type:q.type,x:q.x,y:q.y,rotation:q.rotation}:null;queue=save.queue.slice();held=save.held;holdUsed=save.holdUsed;random=rng(save.random);
  ({score,lines,level,pieces,combo,bestCombo,lastClear,quads,streak,spinClears,perfectClears,rotatedLast,spinPending,elapsed,clock,fallClock,lockClock,resets,clearClock,banner,bannerTime}=save);
  high=Math.max(high,save.high,score);pendingRows=save.pendingRows.slice();fx=[];dropTrace=null,impact=null,prismBurst=null,ripple=null;prev={up:false,action:false,secondary:false,fire:false,drop:false};hDir=hClock=0;didRepeat=false;mode='paused';resumeMode='playing';notify(true);return true;
 }
 function inspect(){return {state:getState(),board:board.map(row=>Array.from(row)),active:active?{...active,cells:pieceCells(active)}:null,ghost:ghost(),held,holdUsed,queue:queue.slice(),pendingRows:pendingRows.slice(),lockClock,fallClock,resets,disposed,effects:{ripple:ripple?{t:ripple.t,strength:ripple.strength,cells:ripple.cells.map(v=>({...v}))}:null,impact:impact?{t:impact.t,locked:impact.locked}:null,burst:prismBurst?{quad:prismBurst.quad,t:prismBurst.t}:null,shards:fx.length}};}
 function dispose(){if(disposed)return false;sound('stop');disposed=true;active=null;queue=[];board=emptyBoard();fx=[];pendingRows=[];c=null;return true;}
 notify(true);return Object.freeze({getState,start,restart,setPaused,dispose,draw,update,inspect,exportSave,importSave,validateSave:save=>importSave(save,true),assetsReady:Promise.resolve([])});
}
