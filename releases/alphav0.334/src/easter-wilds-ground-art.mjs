import {EASTER_PATHS,easterCreekDistance,easterCreekHalfWidth,easterCreekY} from './easter-wilds-layout.mjs';

import {HOLIDAY_FIELD as region} from './holiday-size.mjs';
const pigments={
 meadow:[[69,91,65],[83,107,76],[94,120,85],[107,130,94],[124,145,103]],
 orchard:[[72,87,64],[95,109,79],[108,123,85],[125,136,96],[144,151,109]],
 verge:[[91,104,76],[108,119,85],[127,133,93],[144,144,103],[156,151,109]],
 clay:[[116,99,75],[137,116,84],[158,134,97],[177,154,110],[191,170,127]],
 bank:[[68,100,86],[87,119,101],[103,130,109],[121,138,112],[139,151,115]],
 water:[[45,90,102],[53,106,114],[65,121,125],[79,140,139],[103,161,150]],
};
const base='#233632';
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const clamp=(x,min=0,max=1)=>Math.min(max,Math.max(min,x));
const hash=(x,y)=>{
 let seed=Math.imul(x+2303,731591)^Math.imul(y+47,563677);
 seed=Math.imul(seed^(seed>>>13),1274126177);
 return ((seed^(seed>>>16))>>>0)/4294967296;
};
const trails=EASTER_PATHS.flatMap(trail=>trail.slice(1).map(([bx,by],i)=>{
 const [x,y]=trail[i],dx=bx-x,dy=by-y;
 return {x,y,dx,dy,reciprocal:1/(dx*dx+dy*dy)};
}));

function trailDistance(x,y){
 let near=6000;
 for(const p of trails){
  if(Math.abs(p.x-x)>145||Math.abs(p.y-y)>145)continue;
  const t=clamp(((x-p.x)*p.dx+(y-p.y)*p.dy)*p.reciprocal);
  near=Math.min(near,(x-p.x-p.dx*t)**2+(y-p.y-p.dy*t)**2);
 }
 return Math.sqrt(near);
}

const soilBeds=[
 [7711,5052,94,81],[7780,4863,137,61],[7910,4841,99,75],[8091,5050,100,84],
 [7968,5169,77,70],[8182,4816,86,87],[7640,5202,104,67],[8189,5197,90,75],
];
const root=2;
let raster;

function paintGround(c){
 const {width,height}=c.canvas,layer=c.createImageData(width,height),out=layer.data;
 for(let row=0;row<height;row++)for(let col=0;col<width;col++){
  const x=region.x+col*root,y=region.y+row*root,p=trailDistance(x,y),stream=easterCreekDistance(x,y);
  const d=Math.min(x-region.x,region.x+region.width-x,y-region.y,region.y+region.height-y);
  const high=Math.sin(x*.026+y*.018)*.57+Math.sin(y*.039-x*.014)*.29+Math.sin(x*.089+y*.139)*.14;
  let field=0;
  for(const [cx,cy,rx,ry] of soilBeds)field=Math.max(field,1-((x-cx)/rx)**2-((y-cy)/ry)**2);
  const roughness=Math.sin(y*.168-x*.043)*3.5+Math.sin(x*.207+y*.092)*2;
  const trail=p+roughness;
  const color=stream<0?pigments.water:stream<8?pigments.bank:trail<14?pigments.clay:
   trail<22?pigments.verge:field+high*.21>.5?pigments.orchard:pigments.meadow;
  const seed=hash(col>>1,row>>1),grain=hash(col,row);
  let tone=2+high*1.25+(seed-.5)*1.15;
  if(stream<0)tone+=Math.max(-2.2,stream/9)+.7;
  if(d<47)tone-=1.8*(1-d/47);
  const [r,g,b]=color[Math.round(clamp(tone,0,4))],fleck=grain>.925?10:grain<.07?-7:0,i=(row*width+col)*4;
  out[i]=r+fleck;out[i+1]=g+fleck;out[i+2]=b+fleck*.65;out[i+3]=Math.round(255*clamp(d/23));
 }
 c.putImageData(layer,0,0);
 for(let i=0;i<156;i++){
  const x=20+hash(i,100)*360,y=21+hash(i,101)*280;
  const wx=x*root+region.x,wy=y*root+region.y;
  if(trailDistance(wx,wy)<22||easterCreekDistance(wx,wy)<11)continue;
  rect(c,x-2,y+1,5,1,'#496950');
  rect(c,x,y-2,1,3,'#739568');
  rect(c,x-1,y-2,1,2,i%7===0?'#e9c899':'#9aaf85');
  if(i%3===0)rect(c,x+1,y-3,2,1,i%2?'#e0b7bf':'#edcea1');
 }
}

export function drawEasterGround(c,bounds,time){
 if(!raster){
  raster=typeof OffscreenCanvas==='function'?new OffscreenCanvas(region.width/root,region.height/root):document.createElement('canvas');
  raster.width=region.width/root;raster.height=region.height/root;paintGround(raster.getContext('2d'));
 }
 c.fillStyle=base;c.fillRect(bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top);
 c.save();c.imageSmoothingEnabled=false;
 c.drawImage(raster,region.x,region.y,region.width,region.height);c.restore();
 for(let i=0;i<64;i++){
  const x=region.x+((((time*(8+i%3)+i*53)%region.width)+region.width)%region.width),center=easterCreekY(x);
  if(x<bounds.left-20||x>bounds.right+20||center<bounds.top-25||center>bounds.bottom+25)continue;
  const y=center+easterCreekHalfWidth(x)*(hash(i,37)*1.61-.805),w=3+i%6;
  rect(c,x,y,w,1,i%5?'#a2ccc380':'#c7d8bc8a');
  if(i%7===0)rect(c,x+3,y+2,w-1,1,'#448d9b70');
 }
}
