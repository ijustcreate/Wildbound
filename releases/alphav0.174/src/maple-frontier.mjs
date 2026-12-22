import {drawPixelChatText,pixelChatTextWidth} from './pixel-chat-font.mjs';
import {roads,trace} from './maple-ground.mjs';
import {court,unit,X,Y} from './maple-court.mjs';
import {carProject} from './car-projection.mjs';
import {WAGON_COVER_FRONT,WAGON_FLOOR} from './maple-wagon.mjs';

const dark='#392432',wood='#80402c',honey='#ce8745',gold='#ffd580';
function box(c,color,x,y,w,h){
 c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
}

// Retain the native paving and meadow clusters. Only the static ground is cached.
export function frontierGround(source,grassAt){
 const canvas=document.createElement('canvas');
 canvas.width=source.width;canvas.height=source.height;
 const c=canvas.getContext('2d');
 c.drawImage(source,0,0);
 const im=c.getImageData(0,0,canvas.width,canvas.height),d=im.data;
 for(let i=0;i<d.length;i+=4){
  const grass=d[i+1]>d[i]+6;
  d[i]=grass?d[i+1]*1.43:d[i]*1.08;
  d[i+1]*=grass?1.07:.85;
  d[i+2]*=.69;
 }
 c.putImageData(im,0,0);
 c.scale(unit/2,unit/2);c.translate((X(0)-court.left)/unit,(Y(0)-court.top)/unit);
 paintClay(c);
 c.resetTransform();
 // Short ochre chips and clay clods break up the ruts without striping the road.
 const clay=c.getImageData(0,0,canvas.width,canvas.height),data=clay.data;
 let seed=1701;
 for(let i=0;i<data.length;i+=4){
  if(data[i+1]<62||data[i+1]>114||data[i+2]>65||data[i]-data[i+1]<54)continue;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const tone=(seed>>>28)-7;
  for(let k=0;k<3;k++)data[i+k]+=tone;
  if((seed&31)===0){
   const n=1+(seed>>>30),shade=seed&32?24:-18;
   for(let j=0;j<n*4;j++)data[i+j]+=shade;
  }
 }
 // Place clumps only in prairie pixels. Bake the shadows and flowers once per map.
 c.putImageData(clay,0,0);
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<16500;i++){
  const x=Math.floor(random()*canvas.width),y=Math.floor(random()*canvas.height);
  const at=(y*canvas.width+x)*4;
  if(!grassAt(court.left+x*2+14,court.top+y*2,17)||data[at+1]<117||data[at+2]>89||data[at]<data[at+1]*1.18)continue;
  const bloom=random()<.11;
  for(let j=0;j<5;j++){
   const u=x+Math.floor(random()*15),v=y+Math.floor(random()*7),h=2+Math.floor(random()*4);
   box(c,'#63372063',u-2,v,6,1);box(c,'#796723',u,v-h,2,h);
   box(c,'#d6af43',u-1,v-h,1,h-1);box(c,'#fccc67',u-1,v-h,1,1);
   if(bloom&&j%2){box(c,'#984529',u-1,v-h-1,3,2);box(c,j===1?'#ffeea3':'#f3a381',u,v-h-2,2,2);}
  }
 }
 return canvas;
}
export function paintClay(c){
 c.lineJoin=c.lineCap='round';
 const paths=roads.map(trace);
 for(const [width,color] of [[16.6,'#865032'],[16,'#ecad68'],[15.3,'#b06b40'],[14.8,'#88472e'],[14,'#a76037'],[12,'#ad673b']]){
  c.lineWidth=width;c.strokeStyle=color;
  for(const p of paths)c.stroke(p);
 }
 // Follow the road curves with paired wheel ruts and worn, broken edges.
 for(const p of paths){
  for(const [width,color] of [[11,'#78382265'],[10.5,'#c37c47'],[10,'#975032'],[9.4,'#ad673b'],[5,'#884126'],[4.4,'#ca8049'],[4,'#a25b36']]){
   c.lineWidth=width;c.strokeStyle=color;c.stroke(p);
  }
 }
 for(const [x,y,vertical] of [[95,64,false],[174,111,true],[62,297,true]]){
  c.save();c.translate(x,y);if(vertical)c.rotate(Math.PI/2);c.scale(1/unit,1/unit);
  for(let j=-7;j<=7;j++){
   const v=j*14;
   box(c,dark,-35,v-7,70,14);box(c,j%2?honey:'#bb753d',-33,v-6,66,12);
   box(c,'#f1b66e',-33,v-6,66,2);
   for(const u of [-29,26])box(c,wood,u,v,3,3);
  }
  c.restore();
 }
}

export function windmill(c,time){
 for(let y=0;y<156;y+=3){
  const r=Math.round(y/6)+4;
  for(const s of [-1,1]){
   box(c,dark,s*r-5,y-156,10,3);box(c,honey,s*r-3,y-156,4,3);
   box(c,wood,s*Math.round(r*((y%39)/19-1))-2,y-156,5,3);
  }
  if(y%39===0)box(c,dark,-r-4,y-156,r*2+8,5);
 }
 c.save();c.translate(0,-156);c.rotate(Math.floor(time*12)*Math.PI/96);
 for(let i=0;i<12;i++){
  c.rotate(Math.PI/6);box(c,dark,-2,-66,5,66);
  for(let j=0;j<14;j++){
   box(c,dark,-10+j*.5,-66+j*3,20-j,4);
   box(c,j<3?'#af4d2e':'#dbc296',-8+j*.5,-65+j*3,16-j,3);
   box(c,'#997357',2,-65+j*3,4,3);
  }
 }
 box(c,dark,-10,-10,20,20);box(c,honey,-7,-7,14,14);box(c,gold,-4,-4,6,6);
 c.restore();
}

export function lantern(c,x,y){
 box(c,dark,x-9,y-18,18,19);box(c,honey,x-6,y-16,12,12);
 box(c,'#fff4af',x-4,y-15,7,10);
 for(let i=0;i<5;i++)box(c,dark,x-11+2*i,y-19-i*2,22-4*i,2);
 box(c,gold,x-8,y-19,15,2);
}
export function gasLamp(c){
 box(c,dark,-5,-103,10,104);box(c,honey,-3,-103,3,98);
 box(c,dark,-10,-9,20,10);box(c,wood,-8,-7,13,5);
 c.scale(1.5,1.5);lantern(c,0,-65);
}

// Use the street fleet's own heading, depth anchor and chassis footprint.
export function prairieWagon(c,v,{layer='all',occupied=false}={}){
 const point=(x,y,z)=>carProject(v,x,y,z);
 function plane(color,...points){
  c.beginPath();
  for(const args of points){
   const p=point(...args);c.lineTo(Math.round(p.x),Math.round(p.y));
  }
  c.closePath();c.fillStyle=color;c.fill();
 }
 const side=Math.sin(v.heading)>0?1:-1,end=Math.cos(v.heading)>0?1:-1;
 if(layer==='rim'){
  const x=side*31;
  for(let z=28;z<44;z+=7){
   plane(dark,[x,WAGON_COVER_FRONT,z],[x,64,z],[x,64,Math.min(44,z+7)],[x,WAGON_COVER_FRONT,Math.min(44,z+7)]);
   plane('#a7552c',[x,WAGON_COVER_FRONT,z+1],[x,64,z+1],[x,64,Math.min(44,z+6)],[x,WAGON_COVER_FRONT,Math.min(44,z+6)]);
  }
  plane(honey,[x-2,WAGON_COVER_FRONT,44],[x+2,WAGON_COVER_FRONT,44],[x+2,64,44],[x-2,64,44]);
  if(end>0)plane(wood,[-31,64,26],[31,64,26],[31,64,29],[-31,64,29]);
  return;
 }
 function wheels(s){
  for(const y of [-43,43]){
   const center=point(s*34,y,20);
   c.save();c.translate(center.x,center.y);
   c.transform(-Math.sin(v.heading),.72*Math.cos(v.heading),0,1,0,0);
   for(const [color,r] of [[dark,20],[honey,17],['#472723',14]]){
    c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();
   }
   c.rotate(v.wheelRotation||0);
   for(let i=0;i<8;i++){box(c,honey,-1,-16,2,16);c.rotate(Math.PI/4);}
   box(c,gold,-4,-4,8,8);box(c,wood,-2,-2,4,4);c.restore();
  }
 }
 if(layer!=='cover'){
  plane('#36202455',[-38,-67],[38,-67],[38,67],[-38,67]);
  wheels(-side);
  // The floor and far wall remain visible through the open ends and cutaway.
  for(const s of [-side,side]){
   if(s===side){
    plane(dark,[-31,-64,WAGON_FLOOR],[31,-64,WAGON_FLOOR],[31,64,WAGON_FLOOR],[-31,64,WAGON_FLOOR]);
    for(let y=-63;y<64;y+=8)plane(y%3?'#ad6537':'#be7840',[-29,y,26],[29,y,26],[29,y+7,26],[-29,y+7,26]);
    // Two places on one front bench, entirely outside the shortened canvas.
    plane(wood,[-29,-58,35],[29,-58,35],[29,-36,35],[-29,-36,35]);
    plane(honey,[-28,-57,36],[28,-57,36],[28,-37,36],[-28,-37,36]);
    plane(dark,[-29,-35,35],[29,-35,35],[29,-35,49],[-29,-35,49]);
    plane(wood,[-27,-35,37],[27,-35,37],[27,-35,47],[-27,-35,47]);
    plane(gold,[-29,-36,49],[29,-36,49],[29,-33,49],[-29,-33,49]);
   }
   const x=s*31;
   for(let z=14;z<44;z+=7){
    plane(dark,[x,-64,z],[x,64,z],[x,64,Math.min(44,z+7)],[x,-64,Math.min(44,z+7)]);
    plane(s===side?'#a7552c':wood,[x,-64,z+1],[x,64,z+1],[x,64,Math.min(44,z+6)],[x,-64,Math.min(44,z+6)]);
   }
   plane(honey,[x-2,-64,44],[x+2,-64,44],[x+2,64,44],[x-2,64,44]);
  }
  // A low rear sill leaves a clear firing opening above the cargo floor.
  const y=end*64,top=end>0?29:35;
  plane(wood,[-31,y,14],[31,y,14],[31,y,top],[-31,y,top]);
  plane(honey,[-30,y-2,top],[30,y-2,top],[30,y+2,top],[-30,y+2,top]);
  wheels(side);
 }
 if(layer==='body')return;
 const arch=[[-32,44],[-31,65],[-26,77],[-16,85],[0,88],[16,85],[26,77],[31,65],[32,44]];
 const shades=['#cb8c52','#ecc184','#ffe0a5','#fff0c5','#ffe1a3','#eab274','#c28348','#a46139'];
 c.save();if(occupied)c.globalAlpha*=.22;
 for(let i=0;i<8;i++){
  const [a,b]=arch[i],[d,e]=arch[i+1];
  const strip=(u,v,color)=>plane(color,[a,u,b],[d,u,e],[d,v,e],[a,v,b]);
  strip(WAGON_COVER_FRONT,64,shades[i]);
  for(const j of [WAGON_COVER_FRONT,6,34,61]){
   strip(j,j+2,'#864929');strip(j+2,j+3,'#f6d59e');
  }
 }
 c.restore();
}

const names=['MAPLE HOTEL','GENERAL STORE','SHERIFF','POST OFFICE','ASSAY OFFICE','BARBER','BANK','SALOON'];
export function frontierFront(c,f,index){
 const w=f.w;
 c.save();c.translate(f.x,f.y+f.h);
 const hue=['#873927','#365457','#74412d','#5e3740'][index%4];
 const high=index%2?128:148;
 box(c,dark,-4,-high,w+8,high-52);
 for(let y=-high+4;y<-60;y+=10){
  box(c,hue,0,y,w,9);box(c,'#ffcf833d',0,y,w,2);
 }
 for(const y of [-high,-high+9,-65]){
  box(c,dark,-9,y,w+18,9);box(c,honey,-7,y,w+14,5);box(c,gold,-7,y,w+14,2);
 }
 for(const x of [4,w-17]){
  box(c,dark,x,-high-10,14,high+10);box(c,honey,x+2,-high-8,8,high+6);
  box(c,gold,x+2,-high-8,2,high+5);
  box(c,wood,x-3,-high-12,20,8);box(c,gold,x-3,-high-12,20,3);
  lantern(c,x===4?32:w-32,-32);
 }
 const name=names[index],width=pixelChatTextWidth(name)*3,left=Math.floor((w-width)/2);
 box(c,dark,left-20,-high-8,width+40,60);
 box(c,gold,left-16,-high-4,width+32,52);
 box(c,hue,left-13,-high-1,width+26,46);
 c.translate(left,-high+10);c.scale(3,3);
 drawPixelChatText(c,name,0,1,dark);drawPixelChatText(c,name,0,0,'#ffdf99');
 c.restore();
}
