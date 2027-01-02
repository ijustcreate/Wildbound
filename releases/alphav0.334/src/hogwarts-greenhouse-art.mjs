import {greenhouseMoistureForBed,greenhouseWateringForBed} from './hogwarts-greenhouse-water.mjs';
import {drawWaterPlantTarget} from './watering-can-art.mjs';
import {pixelPolygon} from './pixel-shapes.mjs';

const layers=new WeakMap();
const palettes={
 seed:{glass:'#547d72',floor:'#586957',leaf:'#74a65d',light:'#a9c779',accent:'#d9c280'},
 herb:{glass:'#53756d',floor:'#626c50',leaf:'#638d57',light:'#a5bf76',accent:'#d7a268'},
 fern:{glass:'#4c7569',floor:'#4f6651',leaf:'#4e8c64',light:'#93b46d',accent:'#b7c789'},
 flower:{glass:'#5b7380',floor:'#656675',leaf:'#547c64',light:'#8aaa86',accent:'#d8c9ec'},
 water:{glass:'#4b7481',floor:'#526971',leaf:'#538e82',light:'#86b5a1',accent:'#b8d9cf'},
 restricted:{glass:'#72696a',floor:'#696254',leaf:'#776247',light:'#a58853',accent:'#eac06e'},
};
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const poly=(c,shape,color)=>pixelPolygon(c,shape.map(([x,y])=>({x,y})),color);
const hash=(x,y)=>{const n=Math.sin(x*19.7+y*47.31)*26417;return n-Math.floor(n);};

function paintRoom(c,map){
 const {width:w,species}=map,p=palettes[species],bottom=277;
 rect(c,17,19,w-34,279,'#101b1a');
 rect(c,24,28,w-48,267,'#253b36');
 rect(c,29,55,w-58,bottom-50,p.floor);
 const slabs=[p.floor,'#ffffff09','#26383432','#1f302720'];
 for(let y=62;y<bottom;y+=13)for(let x=34-(y%2)*5;x<w-35;x+=17){
  const tone=hash(x,y),length=Math.min(16,w-33-x);
  rect(c,x,y,length,12,slabs[Math.floor(tone*slabs.length)]);
  if(tone>.5)rect(c,x+2,y+2,Math.min(12,length-2),1,'#c8cb9e27');
  if(tone>.72)rect(c,x+3,y+8,3,1,'#263f38');
 }
 rect(c,28,40,w-56,18,'#3a4c44');
 rect(c,31,43,w-62,12,'#899d81');
 rect(c,29,26,w-58,19,'#314e47');
 for(let x=35;x<w-46;x+=35){
  rect(c,x,26,31,19,p.glass);rect(c,x+1,27,29,3,'#bccbb179');
  poly(c,[[x+3,28],[x+13,28],[x+24,43],[x+21,43]],'#d0e1bd45');
  rect(c,x+14,30,1,13,'#d5dab349');
  rect(c,x+30,26,2,19,'#abc4a278');
 }
 // Only the floor receives the shafts from the clerestory.
 const jamb=34;
 c.save();c.beginPath();c.rect(jamb,58,w-2*jamb,bottom-58);c.clip();
 for(let x=35;x<w-46;x+=35){
  poly(c,[[x+2,56],[x+21,56],[x+55,118],[x+29,109]],'#d8e5b117');
 }
 c.restore();
 for(const x of [25,w-34]){
  rect(c,x,37,9,244,'#263e37');
  for(let y=60;y<273;y+=24){rect(c,x+2,y,5,20,p.glass);rect(c,x+1,y+18,7,2,'#8e9c7f');}
 }
 rect(c,25,277,w-50,16,'#243c37');
 for(const x of [29,w/2+22]){
  rect(c,x,278,w/2-53,5,'#778477');rect(c,x,289,w/2-53,3,'#1a2c28');
  for(let dx=8;dx<w/2-60;dx+=16)rect(c,x+dx,282,1,7,'#121f22');
 }
 const gate=w/2;
 rect(c,gate-23,274,46,20,'#6e7260');rect(c,gate-23,276,46,2,'#acaf88');
 rect(c,gate-20,287,40,4,'#94957b');rect(c,gate-18,292,36,3,'#4b6158');
 for(const x of [gate-25,gate+20]){rect(c,x,267,5,27,'#293d36');rect(c,x+1,265,3,7,p.accent);}
 if(species==='restricted')for(const x of [gate-25,gate+20]){
  rect(c,x-2,263,9,5,'#3d392f');rect(c,x-1,264,7,3,'#ae9156');
  rect(c,x,264,5,1,'#edcb81');rect(c,x-1,273,7,2,'#ae9156');
 }
 const sign=species==='restricted'?'AUTHORISED STUDY ONLY':map.name.toUpperCase();
 rect(c,gate-51,31,102,17,'#273d36');rect(c,gate-49,33,98,1,p.accent);
 c.fillStyle='#e7e0c1';c.font='bold 8px system-ui';c.textAlign='center';c.fillText(sign,gate,43,94);
}

export function drawHogwartsGreenhouseGround(c,map,time){
 let image=layers.get(map);
 if(!image){image=document.createElement('canvas');image.width=map.width;image.height=map.height;
  paintRoom(image.getContext('2d'),map);layers.set(map,image);}
 c.imageSmoothingEnabled=false;c.drawImage(image,0,0);
 if(map.species==='water'){
  const x=map.width/2;
  rect(c,x-5,90,10,147,'#39484a');rect(c,x-3,91,6,145,'#233034');
  for(let y=92;y<236;y+=4){rect(c,x-4,y,8,2,'#747d75');rect(c,x-4,y,5,1,'#959e91');}
  for(let y=91;y<235;y+=36)rect(c,x-5,y,10,2,'#484f4b');
 }
 for(let i=0;i<18;i++){
  const x=43+hash(i,8)*(map.width-94)+3*Math.sin(time*.31+i),y=59+hash(8,i)*154-3*Math.sin(time*.48+i);
  const flicker=Math.sin(i*.67+time*1.1);
  if(flicker>.25)rect(c,x,y,i%4===0?2:1,1,i%3?'#e3dfaa65':'#f2e9bf88');
 }
}

function pot(c,x,y,tone){
 poly(c,[[x-8,y-8],[x+9,y-8],[x+6,y+2],[x-5,y+2]],'#704b3b');
 rect(c,x-9,y-9,18,4,tone);rect(c,x-6,y-8,12,1,'#573d32');rect(c,x-4,y-5,2,6,'#b47551');
}

const fernFrames=new Map();
function fern(c,x,y,p,time,seed,wide){
 const lean=Math.round(Math.sin(time*.95+seed*1.6));
 const key=(seed*2+Number(wide))*3+lean;
 let frame=fernFrames.get(key);
 if(!frame){
  frame=document.createElement('canvas');frame.width=33;frame.height=34;
  paintFern(frame.getContext('2d'),16,33,p,seed,wide,lean);
  fernFrames.set(key,frame);
 }
 c.drawImage(frame,Math.round(x)-16,y-33);
}
function paintFern(c,x,y,p,seed,wide,lean){
 const height=21+Math.round(6*hash(seed,3));
 rect(c,x,y-height+2,1,height-2,'#335c3d');
 for(const side of [-1,1])for(let tier=0;tier<3;tier++){
  const span=(wide?12:9)-tier*2,base=y-6-tier*4;
  for(let i=0;i<=span;i++){
   const t=i/span,u=x+side*i+Math.round(t*lean);
   const v=base-Math.round((height-13)*t*(2.6-1.95*t)+side*t);
   rect(c,u,v,1,2,'#264e3c');
   if(i%2===0){
    rect(c,u,v-1,2,3,tier===0?'#397652':p.leaf);
    rect(c,u,v-1,1,1,tier===2?p.light:seed%3===0?'#87ac60':'#70a36a');
   }
  }
 }
 rect(c,x,y-height,2,4,p.leaf);
 rect(c,x+lean,y-height-1,2,2,p.light);
}

function foliage(c,x,y,p,species,time,seed){
 const height=species==='flower'?20:species==='seed'?9:14;
 const lean=Math.round(Math.sin(time*.95+seed*1.6)*1.4);
 rect(c,x,y-height+4,2,height-4,'#2e5949');
 for(const sign of [-1,1])for(let i=0;i<2;i++){
  const branch=y-i*6-4,span=12-i*2,end=x+sign*span+lean;
  poly(c,[[x,branch],[x+sign*5,branch-6],[end,branch-7-i],[end+sign,branch-5],[x+sign*8,branch-1]],p.leaf);
  rect(c,end-sign*2,branch-7-i,3,1,p.light);
 }
 if(species==='flower'){
  const tip=x+lean;
  rect(c,tip-3,y-height-1,7,3,p.accent);rect(c,tip-1,y-height-3,3,7,p.accent);rect(c,tip,y-height,2,2,'#e9cd90');
 }
}

function paintBed(c,b,map,time,index){
 const p=palettes[map.species],left=b.x-b.w/2,top=b.y-b.d;
 rect(c,left-3,b.y-1,b.w+10,6,'#12262678');rect(c,left+4,b.y-5,5,8,'#38372a');rect(c,left+b.w-9,b.y-5,5,8,'#38372a');
 rect(c,left,top,b.w,b.d-2,'#4e4234');rect(c,left+2,top+2,b.w-4,b.d-8,'#8c6d4b');
 rect(c,left+3,top+3,b.w-6,2,'#b68e5d');rect(c,left+1,b.y-7,b.w-2,4,'#60533c');
 for(let x=left+7;x<left+b.w-4;x+=14)rect(c,x,b.y-7,2,2,'#c3a77a');
 if(map.species==='herb'&&index===4){
  rect(c,left+7,top+5,36,11,'#c49d68');rect(c,left+8,top+6,34,1,'#efd59d');
  for(let i=0;i<3;i++){
   const x=left+13+i*6;
   rect(c,x,top+8,1,6,'#577445');rect(c,x-3,top+7,4,2,'#44693f');rect(c,x+1,top+9,3,2,'#87a552');
  }
  rect(c,left+36,top+7,2,6,'#dce1cb');rect(c,left+36,top+12,2,4,'#543728');
  pot(c,left+55,top+15,'#a57b56');rect(c,left+51,top+7,9,2,'#342f24');
  return;
 }
 if(map.species==='seed'){
  for(let tray=0;tray<3;tray++){
   const px=left+8+tray*(b.w-21)/3,py=top+6;
   rect(c,px-2,py-1,18,10,'#5a5038');rect(c,px-1,py,16,1,'#b98e5c');
   for(let cell=0;cell<6;cell++){
    const x=px+cell%3*5,y=py+1+Math.floor(cell/3)*4;
    rect(c,x,y,4,3,'#342f24');const stage=(index*7+cell*3+tray)%5;
    if(!stage){rect(c,x+2,y+1,1,1,'#b99967');continue;}
    rect(c,x+1,y-stage+2,1,stage,p.leaf);
    rect(c,x+(stage%2?0:2),y-stage+1,2,1,p.light);
    if(stage>2)rect(c,x-1,y-1,2,1,'#659b48');
   }
  }
  return;
 }
 if(map.species==='water'){
  rect(c,left+5,top+4,b.w-10,b.d-12,'#385866');rect(c,left+6,top+5,b.w-12,b.d-15,'#54938e');
  for(let i=0;i<4;i++){const x=left+13+i*18,y=top+7+(i%2)*3;
   rect(c,x-3,y+3,9,1,'#335a56');rect(c,x-5,y+4,4,1,'#91c7ac');
   rect(c,x,y,1,5,'#436c43');
   poly(c,[[x-5,y],[x-1,y-3],[x+5,y-2],[x+3,y],[x+5,y+2],[x-2,y+3]],'#86ab73');
   rect(c,x-3,y-2,4,1,'#bdce83');rect(c,x+1,y,3,1,'#50764c');
   rect(c,x-2+Math.round(Math.sin(time+i)*2),y-4,3,2,'#dbbdce');}
  return;
 }
 for(let i=0;i<3;i++){
  const x=left+15+i*(b.w-30)/2,y=top+14+(i%2)*2;
  if(map.species==='restricted'){
   const glass=i%2===0;
   rect(c,x-5,y-9,10,11,glass?'#736852':'#675241');rect(c,x-4,y-11,8,2,'#c79f60');
   rect(c,x-4,y-7,3,7,glass?'#b79b6b':'#a97857');
   continue;
  }
  if(map.species==='fern')fern(c,x,y-4,p,time,index*3+i,b.w>=90);
  else foliage(c,x,y-4,p,map.species,time,index*3+i);
  pot(c,x,y, index%2?'#a57b56':'#b38354');
 }
}

export function hogwartsGreenhouseSubjects(map,time,g=null){
 return map.beds.map((bed,i)=>({depth:bed.y,paint:c=>{
  paintBed(c,bed,map,time,i);
  if(!g)return;
  for(const p of greenhouseWateringForBed(g,map,i))drawWaterPlantTarget(c,p,p.age);
  for(const p of greenhouseMoistureForBed(g,map,i)){
   c.save();c.globalAlpha*=p.alpha;
   rect(c,p.x-5,p.y+1,10,2,'#334d45a0');
   rect(c,p.x-3,p.y,2,1,'#9bbdb1');rect(c,p.x+3,p.y+2,1,1,'#b9d8cb');c.restore();
  }
 }}));
}

export function drawHogwartsGreenhouseMinimap(c,map){
 rect(c,28,48,map.width-56,231,'#7e8e72');
 for(const bed of map.beds)rect(c,bed.x-bed.w/2,bed.y-bed.d,bed.w,bed.d,'#526b54');
 if(map.species==='restricted')rect(c,map.width/2-12,100,24,68,'#dcb66b');
}
