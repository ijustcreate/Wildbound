import {oceanArrivalPhase,shoreArrival} from '../../ocean-swell.mjs';
import {railwaySurface} from '../../railway-water.mjs';
import {REEDWATCH_BANKS as banks,REEDWATCH_BASIN as bounds,REEDWATCH_LANDING as landing,REEDWATCH_PLANKS,REEDWATCH_RETURN} from '../../reedwatch-layout.mjs';
import {drawCastleFlagstones} from '../../wild-castle-interior-art.mjs';
import {box,line,oval,raster,pick,noise,relief,glow,gem} from '../sister-temple/sister-pixels.mjs';
import {paintWetland,paintMarshPaths,plant as drawBayouPlant} from './reedwatch-wetland.mjs';
import {mosaic} from '../sister-temple/sister-inlay.mjs';

const decks=[REEDWATCH_RETURN,...REEDWATCH_PLANKS];
const wood=['#251f26','#402e30','#5a3e34','#74513d','#8d6547','#a88057','#c6a372','#dbc18a'];
const turf=['#1d352e','#324937','#465c3b','#647942','#86934a','#a8af65'];
const slate=['#212936','#354148','#465457','#5b6867','#73807a','#8e9989','#b1b6a2'];
const paving=['#414d50','#697575','#707b79','#79847f','#6e7a75','#7f8880'];
const inside=(r,x,y,k=0)=>x>=r.x-k&&x<r.x+r.w+k&&y>=r.y-k&&y<r.y+r.h+k;
const onDeck=(x,y,k)=>decks.some(r=>inside(r,x,y,k));

export function moss(c,x,y,w,drop=4){
 for(let i=0;i<w;i+=2){
  const d=pick(drop+1,x+i,y),h=1+pick(3,i,y);
  box(c,x+i,y-h,2,d+h+1,turf[0]);
  box(c,x+i,y-h,2,d+h-1,turf[2]);
  box(c,x+i,y-h,2,h,turf[3+pick(2,x+i,y)]);
  if(d>4)box(c,x+i,y+d-3,1,3,turf[3]);
 }
}
function shore(c){
 for(const land of banks){
  const {x,y,w,h}=land;
  // Lay all the wet roots first, then broken moss and leaf tufts on top.
  for(let layer=0;layer<3;layer++)for(let a=0;a<2*(w+h);a+=3){
   const u=a<w?x+a:a<w+h?x+w:a<2*w+h?x+2*w+h-a:x;
   const v=a<w?y:a<w+h?y+a-w:a<2*w+h?y+h:y+2*w+2*h-a;
   if(onDeck(u,v,6))continue;
   if(land===banks[0]&&(u===x&&Math.abs(v-2444)<24||v===y&&u>13211&&u<13260))continue;
   const k=pick(9,u,v),dx=pick(9,a,5)-4,dy=pick(7,6,a)-3;
   if(!layer){
    oval(c,u,v+3,8+k,6,'#182d3363');
    oval(c,u+dx,v+dy,6+k,4,turf[1]);
   }else if(layer===1){
    oval(c,u+dx,v-2+dy,5+k,3,turf[2+k%2]);
    box(c,u+dx-4,v+dy-4,5,1,turf[4]);
    if(k===5)moss(c,u+dx-3,v+dy+1,6,4);
   }else if(k<5){
    drawBayouPlant(c,['arrowhead','sedge','iris','fern','sedge'][k],u+dx,v+dy+3,u+v);
   }
  }
 }
}
function clearing(c){
 const {x,y,w,h}=banks[0];
 // Worn earth runs from the counter into the two bridge mouths.
 for(let v=0;v<h;v+=3)for(let u=0;u<w;u+=4){
  const n=noise(u,v),a=Math.hypot((u-72)/68,(v-83)/61);
  const path=u>78&&Math.min(Math.abs(v-48),Math.abs(v-106))<14+n*8;
  if(a>1+n*.21&&!path){
   if(n>.9)drawBayouPlant(c,n>.99?'fern':'sedge',x+u,y+v,v);
   continue;
  }
  const k=Math.sin(u*.09+v*.05)+Math.sin(v*.14)+n*.9;
  box(c,x+u,y+v,5,4,k>1.6?'#96845e':k<-.5?'#75674c':'#887551');
  if(n>.9)box(c,x+u,y+v,3,1,'#b09b6c');
 }
 for(let i=0;i<45;i++){
  const u=x+11+pick(w-20,42,i),v=y+68+pick(76,33,i);
  if(u>x+116||Math.abs(u-13171)<19)continue;
  oval(c,u,v,3,1,'#5e5643');box(c,u-2,v-1,4,1,'#a2a07e');
 }
 for(let row=0;row<6;row++){
  for(let j=0;j<3;j++){
   const u=13146+j*18+pick(4,j,row),v=2399+row*11;
   if(row>2&&pick(4,j,row)===0)continue;
   const w=15+pick(4,row,j);
   box(c,u,v+1,w,8,slate[2]);box(c,u+1,v,w-2,8,slate[4]);
   box(c,u+1,v,w-3,1,slate[5]);box(c,u+2+pick(6,j,row),v+3,5,1,slate[5]);
   if(row>2)moss(c,u+3,v+8,6,1);
  }
 }
 for(const [u,v] of [[13140,2418],[13228,2354],[13149,2477],[13205,2480],[13253,2468],[13450,2370],[13385,2383],[13559,2365],[13728,2455],[13731,2361]]){
  for(let i=0;i<10;i++){
   const a=u+pick(28,u,i)-14,b=v+pick(18,v,i)-9;
   if(!onDeck(a,b,1))drawBayouPlant(c,['fern','sedge','sedge','iris','arrowhead'][i%5],a,b,i);
  }
 }
}
function court(c){
 const {x,y,w,h}=landing;
 for(let i=0;i<w;i+=14){
  const u=x+i,v=y+h;
  relief(c,u,v-5,Math.min(15,w-i+1),11,slate,2+i%2);
  if(pick(4,i,y))moss(c,u,v-3,7,6);
 }
 drawCastleFlagstones(c,x,y,w,h,paving,21,15);
 drawCastleFlagstones(c,13573,2316,143,65,paving,19,13);
 for(let i=0;i<250;i++){
  const u=x+pick(w-6,i,16),v=y+pick(h-3,i,80);
  box(c,u,v,1+i%5,1,i%3?'#2c37413b':'#cdd6b73d');
  if(i%22===0)line(c,'#37404391',[[u,v],[u+3,v+2],[u+3,v+4],[u+6,v+6]]);
 }
 for(const side of [-1,1]){
  const edge=side<0?x:x+w-10;
  for(let i=0;i<9;i++){
   const b=y+i*12;
   if(side<0&&(i<3||i>=5))continue;
   relief(c,edge,b,10,13,slate,3);if(i%3===1)moss(c,edge,b+4,8);
  }
  for(let j=0;j<4;j++){
   const u=13646+side*(56+j*3),v=2361+j*5;
   relief(c,u-7,v,15,8,slate,3);
   if(j===0)gem(c,u,v+3);
  }
 }
 for(let j=0;j<5;j++){
  const u=13600-j*3,v=2358+j*5;
  relief(c,u,v,92+j*6,7,slate,4);
  box(c,u+2,v+1,87+j*6,1,slate[6]);
  for(let k=0;k<4;k++)box(c,u+10+(j%2)*8+22*k,v+1,1,4,slate[2]);
 }
 c.save();c.translate(13635,2430);c.globalAlpha=.76;
 mosaic(c,44,28);
 // Three spiral channels are cut into the yard, one for each trial.
 for(let k=0;k<3;k++){
  const a=k*Math.PI*2/3-Math.PI/2,points=[[0,0]];
  for(let i=0;i<=32;i++){
   const r=15-i*.41,t=a+Math.PI+i*.245;
   points.push([Math.round(19*Math.cos(a)+r*Math.cos(t)),Math.round(.84*(19*Math.sin(a)+r*Math.sin(t)))]);
  }
  line(c,'#9b9b82',points,5);line(c,'#273c40',points,4);line(c,'#2d6559',points,2);
  gem(c,Math.round(44*Math.cos(a)),Math.round(37*Math.sin(a)),5);
 }
 gem(c,0,0,6);c.restore();
}
function piling(c,x,y,cloth){
 oval(c,x,y+2,6,2,'#1d22266e');
 box(c,x-4,y-10,8,13,wood[0]);box(c,x-3,y-9,5,11,wood[2]);box(c,x-3,y-9,2,10,wood[4]);
 for(const v of [-6,-4]){
  box(c,x-5,y+v,10,2,cloth?'#561f32':wood[1]);
  box(c,x-4,y+v,6,1,cloth?'#c35558':wood[6]);
 }
 oval(c,x,y-10,4,2,wood[0]);oval(c,x,y-10,3,1,wood[6]);box(c,x-1,y-10,3,1,wood[4]);
 if(cloth)line(c,'#84223a',[[x+2,y-3],[x+5,y+1],[x+5,y+5]],2);
}
function deck(c,r){
 const horizontal=r.axis==='x',length=horizontal?r.w:r.h,width=horizontal?r.h:r.w;
 const place=(u,v,a,b,tone)=>horizontal?box(c,r.x+u,r.y+v,a,b,tone):box(c,r.x+v,r.y+u,b,a,tone);
 place(0,0,length,width,wood[0]);
 for(let u=1;u<length-1;){
  const n=noise(r.x+u,r.y),w=Math.min(length-u,6+Math.floor(n*5));
  const tone=n<.22?3:n>.78?5:4;
  place(u,1,w-1,width-2,wood[tone]);
  place(u,2,1,width-5,wood[tone+1]);
  place(u,1,w-1,2,wood[2]);place(u,width-5,w-1,3,wood[2]);
  place(u+1,3,w-2,1,wood[tone+1]);
  for(let j=0;j<5;j++){
   const q=4+pick(width-15,j+u,r.y);
   place(u+1+pick(w-2,u,j),q,1,3+pick(7,j,r.x+u),wood[tone+(j%2?1:-1)]);
  }
  for(const v of [5,width-8]){
   place(u+2,v,2,2,wood[1]);place(u+2,v,1,1,wood[6]);
  }
  if(n>.86)place(u+2,1,1,6+pick(8,r.y,u),wood[1]);
  u+=w;
 }
 for(const v of [0,width-3]){
  place(0,v,length,3,wood[1]);place(0,v,length,1,wood[5]);
 }
}
function boardwalk(c){
 for(const {x,y,w,h} of decks){
  for(let j=0;j<4;j++)box(c,x-6+j,y+3+j,w+13-2*j,h+12-j*2,'#12242f27');
  box(c,x,y+h-2,w,8,wood[0]);box(c,x+1,y+h,w-2,3,wood[2]);
  for(let u=6;u<w-3;u+=13)box(c,x+u,y+h,1,4,wood[1]);
  for(let v=0;v<h;v+=7)box(c,x+w,y+v,3,6,wood[1]);
  for(let u=0;u<w;u+=23){
   box(c,x+u,y+h+6,6,5,'#172e31');box(c,x+u+1,y+h+6,2,4,'#555342');
   box(c,x+u-1,y+h+11,11,1,'#6ba08a90');
  }
 }
 for(const r of decks)deck(c,r);
 for(const r of decks){
  const across=r.axis==='x',length=across?r.w:r.h;
  for(const side of [0,1])for(let i=10;i<length-6;i+=33){
   const x=across?r.x+i:r.x+r.w*side,y=across?r.y+r.h*side:r.y+i;
   if(decks.some(a=>a!==r&&inside(a,x,y,8)))continue;
   if(pick(4,x,y)===1)moss(c,x-6,y,10,3);
   piling(c,x,y,i%2);
  }
 }
}
// The boardwalk floor is baked. Animate only actual exposed waterline feet,
// following identical front-timber and edge-piling spacing as boardwalk().
export function drawMarshBoardwalkWakes(c,g,view){
 const water=(x,y)=>railwaySurface(g.trainTest.design,x,y),wet=(x,y)=>water(x,y)!=='grass';
 let count=0;c.save();c.globalAlpha*=.58;
 // Marsh planks have closely spaced little feet; three short pale contacts
 // and one broken leeward ripple per wet post give calm water, not ocean surf.
 const wake=(x,y,r,allowed)=>{
  if(x+12<view.left||x-12>view.right||y+12<view.top||y-12>view.bottom||!allowed)return;
  const phase=shoreArrival(oceanArrivalPhase(x,y),g.time),drift=Math.round(phase*2);
  for(const [u,v,w,color] of [
   [-r-3,1,4,'#a6cfc28f'],[r,2,4,'#afdbcb9f'],
   [-r+drift,4,4,'#c4e4d6a8'],[1+drift,6+Math.round(phase*3),3,'#8ab6ac89']]){
   const a=x+u,b=y+v;if(!wet(a,b)||!wet(a+w-1,b))continue;
   c.fillStyle=color;c.fillRect(a,b,w,1);count++;
  }
 };
 for(const r of decks){
  const {x,y,w,h}=r;
  if(x+w+20<view.left||x-20>view.right||y+h+20<view.top||y-20>view.bottom)continue;
  for(let u=0;u<w;u+=23){const px=x+u+3,py=y+h+11;wake(px,py,3,wet(px,py));}
  const across=r.axis==='x',length=across?w:h;
  for(const side of [0,1])for(let i=10;i<length-6;i+=33){
   const px=across?x+i:x+w*side,py=across?y+h*side:y+i;
   if(decks.some(a=>a!==r&&inside(a,px,py,8)))continue;
   const edge=side?8:-8;
   wake(px,py+3,4,wet(px+(across?0:edge),py+3+(across?edge:0)));
  }
 }
 c.restore();return count;
}
let floor,work,queued=false;
function* build(design){
 const {x,y,w,h}=bounds;
 const pen=raster(w,h);pen.translate(-x,-y);
 yield* paintWetland(pen,design);
 yield;shore(pen);
 yield;clearing(pen);paintMarshPaths(pen);
 yield;court(pen);
 yield;boardwalk(pen);
 for(const [u,v,r] of [[13168,2384,62],[13423,2360,49],[13493,2527,67],[13645,2342,103]]){
  glow(pen,u,v,r,'#141326bd',.59);
 }
 floor=pen.canvas;
 work=null;
}
// Use the temple's idle preparation pattern. A fast-travel arrival can
// finish any remaining strips immediately, without drawing a partial floor.
export function prepareMarshFloor(design){
 if(floor||queued||typeof requestIdleCallback!=='function')return;
 queued=true;
 requestIdleCallback(deadline=>{
  queued=false;
  const until=performance.now()+4;
  while(!floor&&deadline.timeRemaining()>1&&performance.now()<until)(work??=build(design)).next();
  prepareMarshFloor(design);
 });
}
export function marshFloor(c,design={wildLands:true}){
 while(!floor)(work??=build(design)).next();
 c.drawImage(floor,bounds.x,bounds.y);
}
