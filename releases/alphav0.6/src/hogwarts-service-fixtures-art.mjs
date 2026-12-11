import {createHogwartsFineSlices,drawHogwartsNativeStack,finishHogwartsSlices} from './hogwarts-native-stack.mjs';

const models=new Map();
const supported=new Set(['washroomBasin','privacyScreen','linenTrolley','coldChest','scullerySink','signalChest','animalPen']);
const timber=['#453337','#634739','#8b6247','#ab8158'];
const metal=['#373f42','#58646a','#869193','#b5b6a0'];
const glaze=['#54666a','#809293','#b4bead','#dbd8bd'];
const brass=['#61533c','#997048','#c2955b','#dfba76'];

function buildFixture(kind,w,d,variant){
 const {ink,disc,layers}=createHogwartsFineSlices();
 const left=-w/2,top=-d/2,front=top+d;
 const plank=(z,x,y,width,depth,height,colors)=>{
  ink(z,x,y,width,depth,colors[1],height);
  ink(z,x,y+depth-.5,width,.5,colors[0],height);
  ink(z+height,x,y,width,depth,colors[2]);
  ink(z+height,x+.5,y+.5,width-1,.5,colors[3]);
 };
 const base=colors=>{
  for(const x of [left+.5,-left-2])for(const y of [top+.7,front-2])ink(0,x,y,1.5,1.3,colors[0],5);
 };
 if(kind==='washroomBasin'||kind==='scullerySink'){
  const washroom=kind==='washroomBasin',counter=washroom?glaze:timber;
  base(metal);
  plank(5,left,top,w,d,3,counter);
  plank(9,left-.4,top-.2,w+.8,d+.4,1.1,counter);
  for(const x of washroom&&w>=17?[-w*.24,w*.24]:[0]){
   disc(10.5,x,.35,w*(washroom?.17:.31),d*.34,glaze,.5);
   disc(11,x,.5,w*(washroom?.12:.25),d*.22,['#3f6970','#5c8083','#76a09e','#97b7ae'],.5);
   ink(11.5,x-.4,.5,1.2,.5,metal[0],.5);
   ink(11,x-.45,top+1.15,1,1.1,brass[1],2.4);
   ink(13,x-.45,top+1.5,1,1.9,brass[2],.5);
   ink(13.5,x-.3,top+1.4,.5,1.2,brass[3],.5);
  }
  if(!washroom){
   for(const x of [left+1,-left-3]){
    disc(11,x,-.3,1.25,.9,glaze,.5);
    disc(11.5,x,-.45,1,.72,glaze,.5);
   }
  }
 }else if(kind==='privacyScreen'){
  const panels=variant?['#344853','#446474','#6f8988','#9da996']:timber;
  const frameDepth=Math.min(2.6,d);
  for(const x of [left,-left-1.5])plank(0,x,top,1.5,frameDepth,15,panels);
  plank(3,left+1,top+.2,w-2,1.4,11,panels);
  for(let x=left+3;x<-left-1;x+=2.7){
   ink(4,x,top+1.65,.45,.48,panels[0],9.4);
   ink(13.5,x,top+.48,1.7,1.15,panels[3],.5);
  }
  plank(14.5,left,top-.3,w,2.5,1,panels);
  ink(9,left+2,top+1.4,1.4,.8,brass[2],.7);
 }else if(kind==='linenTrolley'){
  base(timber);
  plank(4,left,top,w,d,2,timber);
  for(const [x,y,runner] of [[left+1,top+1,w*.34],[left+w*.47,top+1.3,w*.42]]){
   ink(7,x,y,runner,d-2,'#9ea898',2.6);
   ink(8,x+.5,y+1,runner-.8,d-3,'#ced0b3',2);
   ink(10,x+.7,y+2,runner-1.4,d-4,variant?'#b6c4b1':'#e0d7bd',.55);
   ink(9,x,y+d-2,runner,.55,variant?'#507f83':'#898079',1);
  }
  for(const x of [left+4,-left-4])disc(1,x,front-.5,1.45,1,metal,.8);
 }else if(kind==='coldChest'||kind==='signalChest'){
  const cold=kind==='coldChest',colors=cold?metal:timber;
  plank(0,left,top,w,d,7,colors);
  plank(7,left-.25,top,w+.5,d,1.7,colors);
  for(const x of [left+2.2,-left-3.1]){
   ink(1,x,front-.9,1,1,brass[0],5.8);
   ink(8.6,x,top+.25,1,d-.5,brass[1],.52);
  }
  ink(4,-.8,front-.65,1.7,.9,brass[1],1.2);
  ink(5.1,-.4,front-.65,.45,.6,brass[3],.65);
  if(cold){
   for(let i=0;i<6;i++){
    const x=left+1+i*(w-3)/6,y=top+1+(i*3%5)*.68;
    ink(9,x,y,1.6,.65,i%3===0?'#bccfcc':'#849eaa',.5);
   }
  }else{
   ink(9.2,-w*.2,-d*.18,w*.4,d*.38,'#354956',.55);
   ink(9.8,-.5,-1,1,2.4,brass[3],.55);
   ink(9.8,-1.3,-.25,2.6,.6,brass[2],.55);
  }
 }else{
  plank(0,left,top,w,d,2,timber);
  ink(2,left+1,top+1,w-2,d-2,'#a58b4c',.7);
  for(let i=0;i<9;i++){
   const x=left+1+i*(w-3)/9,y=top+1+(i*5%7)*.42;
   ink(2.7,x,y,1.5,.5,i%3===0?'#d7b66d':'#bd9f54',.5);
  }
  for(const x of [left,left+w-1.4])plank(2,x,top,1.35,d,6,timber);
  plank(5,left,top,w,1.1,2,timber);
  plank(4,left,front-1,w,1.1,1.2,timber);
 }
 return finishHogwartsSlices(layers);
}

export function paintHogwartsServiceFixture(c,prop){
 if(!supported.has(prop.kind))return false;
 const {kind,x,y,w,h,variant}=prop,key=[kind,w,h,variant].join(':');
 if(!models.has(key))models.set(key,buildFixture(kind,w,h,variant));
 drawHogwartsNativeStack(c,x+w/2,y+h/2,models.get(key));
 return true;
}
