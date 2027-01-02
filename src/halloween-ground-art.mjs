import {drawForestTree} from './forest-tree-art.mjs';
import {HALLOWEEN_PATHS} from './halloween-town-layout.mjs';
import {pixelPolygon} from './pixel-shapes.mjs';

import {HOLIDAY_FIELD as map} from './holiday-size.mjs';
const scale=2;
const ink='#2a2736';
const ramp={
 forest:['#3e3544','#493a47','#55454b','#60494e','#6c514f'],
 woodland:['#373449','#403952','#4a4257','#544958','#5c4f5d'],
 verge:['#58464b','#6a5253','#745b57','#83645b','#8d705f'],
 plaza:['#604f57','#6a5960','#776366','#806b6b','#8b7571'],
 trail:['#584b54','#645560','#6f5e63','#7b6667','#876d67'],
};
const lamps=[[7840,5141],[7950,5142],[7780,5070],[8015,5070],[7938,4948],[7900,5102],[7851,5250],
 [7949,5250],[7683,4870],[8151,4874],[7877,4917],[7922,4911]];
const paths=HALLOWEEN_PATHS.flatMap(({w,points})=>points.slice(1).map(([bx,by],i)=>{
 const [x,y]=points[i],dx=bx-x,dy=by-y;
 return {x,y,dx,dy,w,reciprocal:1/(dx*dx+dy*dy),minX:Math.min(x,bx)-w-28,maxX:Math.max(x,bx)+w+28,
  minY:Math.min(y,by)-w-28,maxY:Math.max(y,by)+w+28};
}));

let ground;
const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const shape=(c,points,color)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
function hash(x,y){
 const n=Math.imul(x+18067,675223)^Math.imul(y+251,95825213);
 return ((Math.imul(n^(n>>>16),2246822519)^(n>>>5))>>>0)/4294967296;
}

function paverDistance(x,y){
 let distance=350;
 for(const path of paths){
  if(x<path.minX||x>path.maxX||y<path.minY||y>path.maxY)continue;
  const rx=x-path.x,ry=y-path.y;
  const t=clamp((rx*path.dx+ry*path.dy)*path.reciprocal);
  distance=Math.min(distance,Math.hypot(rx-path.dx*t,ry-path.dy*t)-path.w);
 }
 const square=55*(Math.hypot((x-7900)/82,(y-5102)/50)-1);
 const chapel=50*(Math.hypot((x-7900)/66,(y-4913)/37)-1);
 const gate=46*(Math.hypot((x-7900)/74,(y-5257)/40)-1);
 const shop=38*(Math.hypot((x-7707)/88,(y-5070)/39)-1);
 const bakery=44*(Math.hypot((x-8083)/85,(y-5073)/33)-1);
 return Math.min(distance,square,chapel,gate,shop,bakery);
}

function tileField(c){
 const width=map.width/scale,height=map.height/scale;
 for(let row=0;row<height;row++)for(let col=0;col<width;col++){
  const x=map.x+col*scale,y=map.y+row*scale;
  const coarse=Math.sin(x*.023+y*.019)*.57+Math.sin(y*.063-x*.024)*.25+Math.cos(y*.11+x*.099)*.18;
  const seed=hash(col,row),p=paverDistance(x,y)+Math.sin(x*.16+y*.131)*3+Math.cos(y*.186-x*.08)*2;
  const edge=Math.min(x-map.x,map.x+map.width-x,y-map.y,map.y+map.height-y);
  const darkEdge=edge+Math.sin(x*.07+y*.041)*5;
  const clear=1-(darkEdge/40);
  let shade=2.1+coarse*1.15+(hash(col>>2,row>>2)-.5)*1.18+(seed-.5)*.73-clamp(clear)*2.8;
  const palette=p<0?(y>4930?ramp.plaza:ramp.trail):p<13?ramp.verge:y<4902?ramp.woodland:ramp.forest;
  if(darkEdge<7)continue;
  if(p<0){
   const rowNo=Math.floor(y/10),unitX=x+(rowNo%2?7:0),gridX=unitX%16,gridY=y%10;
   const split=hash(unitX>>4,rowNo);
   shade+=split>.8?.48:split<.18?-.64:0;
   if((gridY<2&&split>.09)||(gridX<2&&gridY>2&&split>.16))shade-=1.15;
   if(gridY===2&&gridX>3&&gridX<12&&split>.35)shade+=.63;
  }else if(p<9&&seed>.85){
   shade+=.54;
  }
  rect(c,col,row,1,1,palette[Math.round(clamp(shade,0,4))]);
 }
}

function layLeaves(c){
 const colors=['#744d51','#905544','#a96447','#ba744b','#cf935a'];
 for(let i=0;i<1890;i++){
 const x=14+hash(i,8)*(map.width/scale-28),y=14+hash(i,9)*(map.height/scale-28);
  const wx=map.x+x*scale,wy=map.y+y*scale,p=paverDistance(wx,wy);
  const density=(Math.sin(wx*.042+wy*.036)+Math.cos(wy*.058-wx*.022))*.25+.45;
  if(hash(i,10)>density*(p<0?.32:1))continue;
  const leaf=colors[Math.floor(hash(i,11)*colors.length)];
  rect(c,x,y,i%8===0?3:1,1,leaf);
  if(i%5===0)rect(c,x+1,y-1,1,2,leaf);
  if(p>13&&i%11===0){
   rect(c,x-3,y+1,5,1,'#352f42');
   rect(c,x-2,y-2,1,3,'#726059');rect(c,x,y-3,1,4,'#8b7260');
   rect(c,x+1,y-1,1,2,'#665263');
  }
 }
}

function lampPool(c,x,y,time){
 const glow=(.94+Math.sin(time*3.4+x*.07)*.06);
 c.save();
 c.globalAlpha=glow*.76;
 shape(c,[[x-26,y-1],[x-18,y-9],[x+16,y-11],[x+27,y-1],[x+21,y+8],[x+8,y+13],[x-17,y+10]],'#cf804334');
 shape(c,[[x-19,y-3],[x-10,y-9],[x+13,y-7],[x+18,y],[x+13,y+7],[x-12,y+7]],'#edaa5533');
 shape(c,[[x-11,y],[x-5,y-7],[x+7,y-6],[x+12,y+1],[x+5,y+6],[x-8,y+4]],'#eeb8683d');
 c.restore();
}

export function drawHalloweenGround(c,bounds,time){
 if(!ground){
  ground=new OffscreenCanvas(map.width/scale,map.height/scale);
  const pen=ground.getContext('2d');
  tileField(pen);layLeaves(pen);
 }
 rect(c,bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top,ink);
 c.save();c.imageSmoothingEnabled=false;
 c.drawImage(ground,map.x,map.y,map.width,map.height);
 for(const [x,y] of lamps)if(x+36>bounds.left&&x-36<bounds.right&&y+20>bounds.top&&y-20<bounds.bottom)lampPool(c,x,y,time);
 c.restore();
}

export function drawHalloweenTree(c,tree,time,party){
 const {x,y,size}=tree;
 shape(c,[[x-size*.23,y],[x-size*.13,y-size*.09],[x+size*.24,y-size*.08],[x+size*.28,y+size*.08],
  [x+size*.09,y+size*.13],[x-size*.13,y+size*.1]],'#241e3058');
 const covering=party.some(p=>p.y<y&&p.y>y-size*.71&&Math.abs(p.x-x)<size*.38);
 c.save();
 if(covering)c.globalAlpha*=.60;
 drawForestTree(c,tree,time,{generatedEnvironment:'forest'});
 c.restore();
}

export function drawHalloweenRock(c,{x,y,r}){
 c.save();c.translate(x,y);c.scale(r/17,r/17);
 shape(c,[[-22,1],[-17,-4],[16,-6],[22,1],[18,7],[-9,8]],'#221d3069');
 shape(c,[[-17,3],[-17,-6],[-10,-14],[-2,-17],[10,-15],[15,-9],[18,1],[11,5],[-5,6]],'#3a3549');
 shape(c,[[-17,-6],[-10,-14],[-2,-17],[10,-15],[15,-9],[11,-6],[-1,-3],[-9,-1]],'#69606e');
 shape(c,[[-15,-7],[-9,-12],[-1,-15],[6,-14],[2,-11],[-6,-8]],'#90828a');
 shape(c,[[4,-11],[12,-11],[16,-6],[15,2],[9,4],[6,-1]],'#514959');
 shape(c,[[-13,-3],[-4,-4],[-1,1],[-5,4],[-14,2]],'#585061');
 rect(c,-8,-13,4,1,'#b1a098');rect(c,5,-10,4,1,'#463e55');rect(c,-9,-2,3,1,'#8c7468');
 c.restore();
}
