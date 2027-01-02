import {drawJungleFern} from './fern-art.mjs';
import {forestHash,forestNoise} from './forest-landscape.mjs';
import {drawForestAsset} from './forest-props.mjs';
import {JUNGLE_APPROACH_BOUNDS,jungleApproachDistance} from './wild-lands-geography.mjs';

const {left,top,right,bottom}=JUNGLE_APPROACH_BOUNDS;
const turf=['#425f3e','#496540','#526b42','#5c7546','#64804a'];
const trail=['#786d51','#84785a','#918365','#9b906c'];
const stone=['#858474','#93927b','#9e9d83','#a9a78b'];
const leaf=['#879053','#62784a','#718950','#a29262'];
const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
const ink=(colors,value)=>colors[clamp(Math.floor(value*colors.length),0,colors.length-1)];
const step=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};

function trailEdge(distance,x,y){
 return distance-49-5*Math.sin(y*.052)-2.4*Math.sin(x*.083-y*.037);
}

function paintMaterials(c){
 for(let y=top;y<bottom;y+=4)for(let x=left;x<right;x+=4){
  const wx=x+2,wy=y+2,d=jungleApproachDistance(wx,wy);
  if(d>222)continue;
  const yfade=clamp(Math.min((wy-top)/58,(bottom-wy)/92),0,1);
  c.globalAlpha=yfade*clamp((222-d)/81,0,1);
  const edge=trailEdge(d,wx,wy);
  const broad=forestNoise(wx/126,wy/104,831),local=forestNoise(wx/17,wy/13,917),cluster=broad*.66+local*.34;
  const trackTone=forestNoise(wx/36,wy/37,245)*.7+forestNoise(wx/7,wy/8,88)*.3;
  const soil=edge<5||(edge<13&&trackTone>.46+edge*.025);
  const color=soil?ink(trail,trackTone-(edge>0?.13:0)):ink(turf,cluster);
  step(c,x,y,4,4,color);
  if(!soil&&forestHash(wx,wy)>.87)step(c,x,y+1,3,2,ink(leaf,local));
 }
 c.globalAlpha=1;
}

function flagstones(c){
 for(let y=top+43,row=0;y<bottom-53;y+=13,row++){
  for(let x=left+(row%2)*9;x<right;x+=20){
   const n=forestHash(x,y),stoneX=x+Math.floor(n*6),stoneY=y+Math.floor(forestHash(y,x)*5);
   const margin=trailEdge(jungleApproachDistance(stoneX+7,stoneY+4),stoneX+7,stoneY+4);
   const bunch=forestNoise(x/77,y/53,23),width=9+Math.floor(n*10),depth=5+Math.floor(n*4);
   if(margin>-(width/2)-2||bunch<.38||n>.88)continue;
   const tone=ink(stone,n*.45+bunch*.55);
   step(c,stoneX+1,stoneY+2,width,depth+1,'#676354');
   step(c,stoneX,stoneY+1,width-1,depth,tone);
   step(c,stoneX+2,stoneY,width-4,2,tone);
   step(c,stoneX+2,stoneY+1,width-5,1,'#b5ad8d');
   if(n<.27)step(c,stoneX+width*.53,stoneY+depth-1,Math.floor(width*.42),2,'#78814d');
  }
 }
}

function trailLitter(c){
 for(let y=top+38;y<bottom-38;y+=7)for(let x=left;x<right;x+=11){
  const d=jungleApproachDistance(x,y),n=forestHash(x+87,y+21);
  if(n>.82&&d<199&&d>43)step(c,x,y,n>.93?4:2,2,ink(leaf,forestHash(y+17,x)));
  if(n<.14&&d<46)step(c,x,y,3+Math.floor(forestHash(y,x)*4),2,n<.07?'#afa182':'#695f49');
 }
}

const banks=[
 [2933,2049,24,12],[3127,2056,24,13],[2939,2122,23,20],[3099,2134,21,17],
 [2862,2206,27,16],[3122,2206,24,17],[2940,2249,20,12],[3115,2311,26,19],
 [2901,2365,24,19],[3113,2434,22,17],[2943,2525,24,16],[3181,2562,27,14],
 [2966,2640,19,14],[3225,2644,31,17],[3012,2697,21,16],
];
function shoulderPlants(c){
 for(const [i,[x,y,spread,depth]] of banks.entries()){
  const asset=i%3===2?'forest_limestone_stone':'forest_moss_rock_pair';
  const prop={x,y:y-5,rootY:y,size:28+i%4*3,forestAsset:asset};
  c.globalAlpha=.35;
  step(c,x-11,y-2,25,5,'#273b2b');
  c.globalAlpha=1;
  drawForestAsset(c,prop);
  for(let j=0;j<5;j++){
   const px=x+(forestHash(i,j+51)*2-1)*spread,py=y+(forestHash(j+77,i)*2-1)*depth;
   if(jungleApproachDistance(px,py)<62)continue;
   c.save();c.translate(px,py);c.scale(j%3===1?.78:1,j%3===1?.78:1);
   drawJungleFern(c,{x:0,y:0,seed:i*3+j},0,0);c.restore();
  }
 }
}

let ground;
export function drawJungleApproachGround(c,bounds){
 if(bounds.left>=right||bounds.right<=left||bounds.top>=bottom||bounds.bottom<=top)return;
 if(!ground){
  ground=document.createElement('canvas');ground.width=(right-left)/2;ground.height=(bottom-top)/2;
  const pen=ground.getContext('2d');pen.scale(.5,.5);pen.translate(-left,-top);
  paintMaterials(pen);flagstones(pen);trailLitter(pen);shoulderPlants(pen);
 }
 c.imageSmoothingEnabled=false;
 c.drawImage(ground,left,top,right-left,bottom-top);
}
