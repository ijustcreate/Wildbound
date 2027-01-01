import {goldPileTier} from './ground-gold.mjs';
// Native-world pixel palette: umber under-rim, bronze ridges, warm metal,
// pale reflected rim. No soft neon or vector strokes.
const P={O:'#4f3524',D:'#794b29',S:'#9c622e',R:'#b87932',G:'#d9a53f',M:'#e8bc56',H:'#f4d67a',L:'#fff1bd'};
const FACE=[
 '..OOOOOOO..',
 '.OHHHHHHHO.',
 'OHLLMMMGMSO',
 'OLHMGHMGGRO',
 'OGMMHHMMGSO',
 'ORSGMMGRSDO',
 '.ODRDRDRDO.',
 '..OOOOOOO..'
];
const LEAN=[
 '..OOOO..',
 '.OHHHHO.',
 'OHLMMGRO',
 'OHMGHGSO',
 'OGHHMGDO',
 'OGMGGRDO',
 'OSRDRSDO',
 '.ODRDOO.',
 '..OOOO..'
];
// Position is the face center (rather than its top-left). Frontmost
// stacks are painted by their foot. Low coins remain inside their existing
// world pickup radius, and the larger pile never covers its quantity label.
const layouts=[
 [[0,-2,0]],
 [[-4,-4,0],[4,-1,0]],
 [[-5,-4,0],[4,-5,0],[0,0,0]],
 [[-8,-5,0],[0,-9,2],[8,-4,0],[-5,-1,1],[4,0,0]],
 [[-11,-6,0],[0,-13,3],[9,-8,1],[-5,-9,2],[4,-7,2],[-13,-1,0],[13,-1,0],[-7,-1,1],[2,-3,2],[8,1,0],[-2,1,0]]
];
const W=44,H=30,X=22,Y=23;
const colors=['.',...Object.keys(P)],index=Object.fromEntries(colors.map((n,i)=>[n,i]));
function build(layout,jostle=0){
 const data=new Uint8Array(W*H);
 const stamp=(rows,x,y)=>{
  const left=x-Math.floor(rows[0].length/2)+X,top=y-3+Y;
  for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;i++){
   const c=index[rows[j][i]],tx=left+i,ty=top+j;
   if(c&&tx>=0&&tx<W&&ty>=0&&ty<H)data[ty*W+tx]=c;
  }
 };
 const sorted=layout.slice().sort((a,b)=>a[1]+a[2]*2-b[1]-b[2]*2);
 for(let n=0;n<sorted.length;n++){
  const [px,py,stack]=sorted[n],front=n===sorted.length-1,x=px+(front?jostle*2:0),y=py-(front&&jostle?1:0);
  // Each additional coin is a genuinely overlapping metal rim; fixed top
  // face highlights and alternating ridges give the pile weight.
  for(let i=stack;i>=0;i--)stamp(FACE,x,y+i*2);
 }
 // A tilted coin peeks out of the largest heap, without increasing its foot.
 if(layout===layouts[4])stamp(LEAN,10,-7);
 // Run-length cache serves both the locally owned raster and environments
 // without a canvas factory. At runtime each normal pile is one bitmap draw.
 const runs=[];
 for(let yy=0;yy<H;yy++)for(let xx=0;xx<W;){
  const color=data[yy*W+xx];let end=xx+1;
  while(end<W&&data[yy*W+end]===color)end++;
  if(color)runs.push([xx,yy,end-xx,P[colors[color]]]);xx=end;
 }
 const glints=sorted.map(([x,y])=>[x-2,y-2]);
 return {runs,glints,canvas:null};
}
const sprites=layouts.map(l=>build(l));
const brushSprites=new Map();
function paintRuns(c,runs,x,y){
 for(const [dx,dy,w,color] of runs){c.fillStyle=color;c.fillRect(x+dx,y+dy,w,1);}
}
function cacheSprite(sprite){
 if(sprite.canvas)return sprite.canvas;
 let cv=null;
 try{cv=globalThis.document?.createElement?.('canvas')??(typeof OffscreenCanvas==='function'?new OffscreenCanvas(W,H):null);}catch{}
 if(!cv)return null;
 cv.width=W;cv.height=H;const c=cv.getContext?.('2d');if(!c)return null;
 paintRuns(c,sprite.runs,0,0);sprite.canvas=cv;return cv;
}
export function goldGroundRadius(q){return [8,13,19][goldPileTier(q)];}
export function drawGroundGold(c,x,y,q,time=0,id=0,{twinkle=true,jostle=null}={}){
 x=Math.round(x);y=Math.round(y);const tier=goldPileTier(q),key=tier===0?Math.max(0,Math.min(2,q-1)):tier+2;
 let sprite=sprites[key];
 const brushing=jostle&&jostle.age>=0&&jostle.age<.26;
 if(brushing&&jostle.age<.15){
  const dir=jostle.dir<0?-1:1,poseKey=key*2+(dir>0?1:0);
  if(!brushSprites.has(poseKey))brushSprites.set(poseKey,build(layouts[key],dir));
  sprite=brushSprites.get(poseKey);
 }

 // Static local raster (five tiny sprites total), no per-drop sorting or
 // temporary arrays, no extra blend/glow surface.
 const image=cacheSprite(sprite);c.save();
 if(image)c.drawImage(image,x-X,y-Y);else paintRuns(c,sprite.runs,x-X,y-Y);
 const phase=((time+(Number(id)||0)*.713)%3.7+3.7)%3.7;
 if(brushing||twinkle&&phase<.20){
  const glint=sprite.glints[brushing?sprite.glints.length-1:(Math.abs(Number(id)||0)%sprite.glints.length)|0],sx=x+glint[0],sy=y+glint[1],spark=brushing?jostle.age:phase;
  c.fillStyle=P.H;
  if(spark>.035&&spark<.145){c.fillRect(sx-2,sy,5,1);c.fillRect(sx,sy-2,1,5);}
  c.fillStyle=P.L;c.fillRect(sx,sy,1,1);
 }
 c.restore();
}
export function drawGoldIcon(c,x,y,size=48,qty=3){
 c.save();c.translate(Math.round(x),Math.round(y));const s=Math.max(1,Math.floor(size/24));c.scale(s,s);
 drawGroundGold(c,0,2,qty,1,0,{twinkle:false});c.restore();
}
