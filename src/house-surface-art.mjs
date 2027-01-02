import {drawCastleStack} from './wild-castle-stack.mjs';

const props=new Map();
const ceramic=['#4a605b','#7f9a8c','#dedbbb'];
const metal=['#364c50','#77918f','#c5d5bb'];
const wood=['#5e4535','#a87548','#d7ab72'];
const wax=['#a99460','#e4c88b','#fff0bd'];

function stack(kind,lit){
 const layers=[];
 const rect=(z,x,y,w,d,color)=>{(layers[z]??=[]).push([x,y,w,d,color]);};
 const oval=(z,x,y,rx,ry,color)=>{
  for(let row=-ry;row<=ry;row++){
   const half=Math.max(1,Math.floor(rx*Math.sqrt(1-(row/(ry+.4))**2)));
   rect(z,x-half,y+row,half*2,1,color);
  }
 };
 const vessel=(rx,ry,height,ramp)=>{
  for(let z=0;z<height;z++)oval(z,0,0,rx,ry,ramp[z===height-1?2:z<2?0:1]);
  oval(height-1,0,0,Math.max(1,rx-2),Math.max(1,ry-1),ramp[0]);
 };
 switch(kind){
  case 'recipe_book':
   rect(0,-8,-5,16,10,wood[0]);
   for(const x of [-7,1]){
    rect(1,x,-5,6,10,'#cbc49e');rect(2,x,-5,6,9,'#eadfb4');
    for(const y of [-3,0,2])rect(2,x+1,y,4,1,'#a9946d');
   }
   rect(2,-1,-5,2,10,wood[1]);
   break;
  case 'cutting_board':
  case 'bread_board':
   rect(0,-9,-5,18,10,wood[0]);rect(1,-9,-4,18,8,wood[1]);rect(1,-8,-4,16,1,wood[2]);
   rect(1,8,-1,4,3,wood[2]);rect(1,10,0,1,1,wood[0]);
   if(kind==='bread_board'){
    oval(2,-1,0,5,3,wood[1]);oval(3,-1,0,5,3,wood[2]);rect(3,-3,-1,4,1,wax[1]);
   }else{
    rect(2,-5,-1,8,2,metal[2]);rect(2,3,-1,4,2,wood[0]);
   }
   break;
  case 'fruit_bowl':
   vessel(7,4,4,ceramic);
   for(const [x,y,ramp] of [[-4,1,['#934638','#d57a48']], [1,-1,['#998247','#dfbc59']], [4,1,['#5e7049','#a0af61']]]){
    oval(3,x,y,2,2,ramp[0]);oval(4,x,y,2,2,ramp[1]);rect(5,x,y,1,1,wax[1]);
   }
   break;
  case 'kettle':
   vessel(6,4,7,metal);
   oval(7,0,0,5,3,metal[1]);rect(8,-1,-1,2,2,metal[0]);
   for(let z=3;z<9;z++){
    rect(z,-7,-2,2,2,metal[0]);rect(z,-7,1,2,2,metal[0]);
    rect(z,4+Math.floor(z/2),-1,2,2,metal[1]);
   }
   rect(9,-7,-2,2,5,metal[2]);
   break;
  case 'mug':
   vessel(4,3,6,ceramic);
   oval(5,0,0,2,2,'#664a37');
   for(let z=1;z<5;z++)rect(z,4,-1,1,2,ceramic[1]);
   rect(1,3,-1,2,2,ceramic[2]);rect(5,3,-1,2,2,ceramic[2]);
   break;
  case 'plate':
   oval(0,0,0,8,4,ceramic[0]);oval(1,0,0,8,4,ceramic[2]);oval(1,0,0,5,2,'#acb9a0');
   break;
  case 'candle':
   oval(0,0,0,5,3,wood[0]);oval(1,0,0,5,3,wood[2]);
   for(let z=2;z<10;z++)oval(z,0,0,2,2,wax[z<4?0:1]);
   oval(10,0,0,2,2,wax[2]);rect(11,0,0,1,1,wood[0]);
   if(lit){
    rect(12,-1,0,3,1,'#e59a48');rect(13,0,0,2,1,'#ffc875');
    rect(14,0,0,1,1,'#ffe8ab');
   }
   break;
  case 'vase':
   vessel(4,3,5,['#35564f','#568b84','#b5cabb']);
   oval(5,0,0,3,2,ceramic[1]);oval(6,0,0,2,2,ceramic[0]);
   for(let z=6;z<13;z++){
    rect(z,-1,-1,1,1,'#688b52');rect(z,1,1,1,1,'#799751');
   }
   rect(9,-3,-1,2,1,'#96ab64');rect(11,1,1,3,1,'#aab876');
   oval(13,-1,-1,2,1,'#c89262');oval(14,1,1,2,1,'#d7ad75');
   break;
 }
 return Array.from(layers,layer=>layer||[]);
}

export function drawHouseSurfaceModel(c,item,x,y,turn=0){
 const key=item.kind+':'+!!item.lit;
 let layers=props.get(key);
 if(!layers){
  layers=stack(item.kind,!!item.lit);
  if(!layers.length)return;
  props.set(key,layers);
 }
 c.save();
 c.fillStyle='#263a334b';c.fillRect(Math.round(x-5),Math.round(y+1),10,3);
 drawCastleStack(c,x,y,layers,{angle:turn*Math.PI/2});
 c.restore();
}
