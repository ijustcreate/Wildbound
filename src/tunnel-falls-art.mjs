// Surveyed suspension-bridge waterfall chamber. All coordinates are the
// original tunnel plan pixels: no second hit map or imaginary raised floor.
import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';

export const TUNNEL_FRONT_FALL=Object.freeze({x:1070,head:388,width:24,base:639});
export const TUNNEL_FALL_IMPACTS=Object.freeze([
 Object.freeze({x:855,y:581,w:20}),Object.freeze({x:877,y:559,w:8}),
 Object.freeze({x:985,y:588,w:20}),Object.freeze({x:1082,y:639,w:20}),
]);
const crystalContacts=[[817,667,11],[870,685,17],[985,692,10],[1048,644,13]];
const wall=[[790,465],[794,446],[805,432],[820,421],[838,416],[853,413],[867,405],[882,394],[904,393],[932,398],[948,406],[963,415],[977,433],[997,444],[1017,451],[1037,467],[1055,487],[1018,493],[974,501],[924,504],[876,504],[830,494],[797,483]];
const poly=(c,a,col)=>pixelPolygon(c,a.map(([x,y])=>({x,y})),col);
const line=(c,x,y,u,v,col)=>pixelLine(c,{x,y},{x:u,y:v},col);
const box=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
const hash=(x,y)=>{let n=Math.imul((x|0)+71,374761393)^Math.imul((y|0)+159,668265263);n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967296;};
function clip(c,points){c.beginPath();for(const [i,[x,y]] of points.entries())i?c.lineTo(x,y):c.moveTo(x,y);c.closePath();c.clip();}
function ellipseArc(c,x,y,rx,ry,from,to,color,phase=0){
 let a=[x+Math.cos(from)*rx,y+Math.sin(from)*ry];
 for(let k=1;k<=12;k++){
  const f=from+(to-from)*k/12,w=1+.055*Math.sin(f*5+phase),b=[x+Math.cos(f)*rx*w,y+Math.sin(f)*ry*w];
  line(c,a[0],a[1],b[0],b[1],color);a=b;
 }
}
function splash(c,x,y,w,time=0,quiet=false){
 const phase=(time*.81+hash(x,y))%1;
 // Bright broken contact foam follows the *actual* foot of the water.
 ellipseArc(c,x,y+1,w,quiet?3:4,.10,Math.PI*.90,'#a8e3df',phase*6.28);
 ellipseArc(c,x,y+1,w,quiet?3:4,Math.PI*1.10,Math.PI*1.78,'#71bdc3',phase*6.28);
 ellipseArc(c,x,y+2,w*.62,quiet?2:3,.22,Math.PI*.76,'#e1f4eb',phase*6.28);
 if(!quiet){
  c.save();c.globalAlpha*=.36*(1-phase);
  ellipseArc(c,x,y+4,w*(1+phase*.42),5+phase*2,.13,Math.PI*.94,'#9ee0dc',phase*6);c.restore();
  for(let i=0;i<7;i++){const q=(phase+i/7)%1,r=hash(x,i),dx=(r-.5)*w*1.6;box(c,x+dx*(1+q*.52),y-8*Math.sin(Math.PI*q)-q*2,1+(i%3===0),1,i%3===0?'#e5f6eb':'#88c9ca');}
 }
}
export function paintTunnelBackWall(c,rockFace,seed){
 // The upper pool's water plane becomes a visible rear cliff, descending
 // behind the suspension deck. Native rocky rim remains behind this mass.
 c.save();
 poly(c,wall,'#25313b');
 clip(c,wall);
 poly(c,[[785,456],[843,423],[890,401],[950,411],[989,448],[1055,475],[1055,493],[790,500]],'#39434b');
 poly(c,[[788,477],[848,449],[909,438],[973,454],[1034,476],[1057,488],[1057,505],[785,510]],'#303a43');
 // Interlocking stratified ledges: irregular faces and cracks, not a flat
 // noise wallpaper. Reuse the tunnel's own rock-face palette and geometry.
 for(let row=0;row<5;row++)for(let i=0;i<13;i++){
  const x=793+i*22+(row%2)*10+(hash(i,row)-.5)*9,y=421+row*19+Math.sin(i*.78+row*.7)*6;
  const w=15+hash(x,y)*10,h=12+hash(y,x)*10;
  rockFace(c,x,y,w,h,seed(x,y),false);
  if(hash(x+81,y)>.62)line(c,x-6,y-h*.42,x+4,y-3,'#24313b');
 }
 for(let i=0;i<8;i++){const x=805+i*31,y=461+Math.sin(i*.75)*11;line(c,x-9,y-8,x+5,y-13,'#879193');line(c,x+5,y-13,x+13,y-10,'#505b61');}
 c.restore();
 // Connected stone source lips with shallow inlet water just above the drop.
 for(const [x,y,w] of [[844,411,24],[974,399,23]]){
  for(const [dx,dy,h] of [[-15,2,18],[-4,-5,20],[14,-3,15],[w+2,5,17]])rockFace(c,x+dx,y+dy,16,h,seed(x+dx,y),false);
  poly(c,[[x-7,y-5],[x+4,y-10],[x+w-2,y-8],[x+w+3,y-1],[x+w-1,y+4],[x+4,y+3]],'#214b5a');
  poly(c,[[x+1,y-5],[x+w-5,y-6],[x+w,y],[x+3,y+1]],'#4a8f99');
  line(c,x+3,y-2,x+w-4,y-2,'#89c3c5');
 }
 // Third cascade emerges from a higher wet fissure in the east wall.
 const f=TUNNEL_FRONT_FALL;
 poly(c,[[1054,410],[1062,393],[1070,377],[1084,377],[1098,387],[1112,390],[1129,391],[1136,402],[1125,415],[1113,423],[1095,419],[1070,421]],'#28313b');
 for(const [x,y,w,h] of [[1058,411,17,16],[1068,395,17,20],[1080,388,17,16],[1096,399,15,21],[1114,399,21,16],[1128,406,18,14],[1104,416,19,19]])rockFace(c,x,y,w,h,seed(x,y),false);
 poly(c,[[1068,386],[1077,380],[1089,382],[1099,389],[1091,394],[1072,393]],'#1d4d5d');
 line(c,1073,386,1091,388,'#69a6aa');
}
export function paintTunnelBridgeBanks(c,scene,rockFace,seed){
 const {gridWidth:w,gridHeight:h,step,left,cells,water,shallows,floor}=scene,wet=v=>v===water||v===shallows;
 const value=(x,y)=>cells[Math.floor(y/step)*w+Math.floor((x-left)/step)]||0;
 // Survey existing wet/dry and wet/void contours. A thin decorative
 // rock lip rounds the corners without inventing a walkable platform.
 for(const side of [-1,1]){
  const from=side<0?750:1138,to=side<0?850:1038;
  for(let y=516;y<=604;y+=9)for(let x=from;side<0?x<=to:x>=to;x-=side*2){
   if(wet(value(x,y))||!wet(value(x-side*4,y)))continue;
   const n=hash(x,y),r=4+n*5;rockFace(c,x+side*1.5,y,r,3+n*3,seed(x,y),value(x,y)===floor);
   if(n>.53)line(c,x-side*2,y+1,x-side*5,y+2,'#77a6a3');
   break;
  }
 }
}
export function paintTunnelWaterContacts(c){
 for(const [x,y,w] of crystalContacts)splash(c,x,y+1,w,0,true);
 for(const {x,y,w} of TUNNEL_FALL_IMPACTS.slice(0,3))splash(c,x,y,w,0,false);
}
export function drawTunnelFallImpactMotion(c,time,bounds){
 for(const {x,y,w} of TUNNEL_FALL_IMPACTS.slice(0,3)){
  if(bounds&&(x+w<bounds.left||x-w>bounds.right||y-18>bounds.bottom||y+12<bounds.top))continue;
  splash(c,x,y,w,time);
 }
}
let frontRaster;
function frontMask(){
 if(frontRaster)return frontRaster;
 const {x,head,width:w,base}=TUNNEL_FRONT_FALL,H=base-head,R=typeof OffscreenCanvas==='function'?new OffscreenCanvas(w+16,H+14):document.createElement('canvas');R.width=w+16;R.height=H+14;
 const c=R.getContext('2d');c.translate(7,2);
 poly(c,[[-2,1],[w-3,0],[w+2,H*.18],[w-1,H*.37],[w+2,H*.63],[w-1,H*.87],[w+4,H-3],[w+1,H+2],[2,H+2],[-3,H-4],[1,H*.74],[-2,H*.43]],'#286879b5');
 poly(c,[[3,2],[w*.62,2],[w*.76,H*.25],[w*.55,H*.50],[w*.73,H*.78],[w*.59,H-2],[3,H-2],[6,H*.68],[2,H*.33]],'#5caab5a0');
 for(let i=0;i<20;i++){
  const a=hash(i,head),b=hash(x,i),xx=2+a*(w-4),yy=4+b*(H-12);
  box(c,xx,yy,1+(i%5===0),5+Math.floor(a*10),i%4===0?'#b2e2e080':'#7bbdc18a');
 }
 frontRaster=R;return R;
}
// This is deliberately a *foreground* draw after bridge rails and actors.
// Low-opacity water body allows the player and deck to remain legible.
export function drawTunnelForegroundFall(c,time,bounds){
 const {x,head,width,base}=TUNNEL_FRONT_FALL,span=base-head;
 if(bounds&&(x+width+15<bounds.left||x-12>bounds.right||head>bounds.bottom||base+20<bounds.top))return;
 c.save();c.imageSmoothingEnabled=false;c.globalAlpha*=.81;c.drawImage(frontMask(),x-7,head-2);
 for(let i=0;i<17;i++){
  const a=hash(i,x),v=(time*(38+a*21)+(hash(i,head)*span))%span,xx=x+3+a*(width-6);
  c.globalAlpha=.35+(i%4)*.12;box(c,xx,head+v,1+(i%5===0),Math.min(5+i%7,base-head-v),i%4===0?'#b8e9e8':'#7cc5cc');
 }
 c.restore();splash(c,x+width*.5,base,20,time);
}
