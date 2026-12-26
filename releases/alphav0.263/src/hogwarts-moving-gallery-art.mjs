import {castleFurniture,drawCastleMaterial,drawCastleRunner} from './wild-castle-interior-art.mjs';
import {drawCastleStack} from './wild-castle-stack.mjs';

const VOID='#101721',ABYSS='#080e19',MORTAR='#514b50',STONE='#7a7168',LIP='#b5a384';
const fixtures=new WeakMap();
const backgrounds=new WeakMap();
const fill=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
const palette={shaft:'#252935',remote:'#39404a',side:'#5d5555',cap:'#a29175',marble:'#c6b28e'};
const brickTones=['#736b63','#797169','#81776b','#6b655f','#83786c','#776c65'];
const hash=(x,y)=>((Math.imul(x,19349663)^Math.imul(y+7,83492791))>>>0)%97/97;

function stoneFloor(c,{x,y,w,h}){
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
  fill(c,MORTAR,x,y,w,h);
  for(let row=0;row<=h/17;row++)for(let column=-1;column<=w/27;column++){
    const tx=x+column*27+(row%2)*13,ty=y+row*17;
    const shade=hash(column,row),n=Math.floor(shade*brickTones.length);
    fill(c,brickTones[n],tx+1,ty+1,25,15);
    fill(c,'#a394801e',tx+2,ty+2,23,1);
    fill(c,'#342f3552',tx+2,ty+15,23,1);
    if(shade>.42)fill(c,'#89807367',tx+8,ty+7,6,2);
  }
  c.restore();
}

function stoneFace(c,x,y,w,h){
  fill(c,palette.shaft,x+2,y+5,w+3,h+9);
  fill(c,palette.side,x,y,w,h);
  for(let row=0;row<h/8;row++){
    const z=y+row*8;
    fill(c,row>1?'#4a4750':'#807267',x,z,w,Math.min(1,h-row*8));
    for(let column=13+(row%2)*9;column<w;column+=24){
      fill(c,'#403d44',x+column,z+1,1,Math.min(7,h-row*8-1));
      fill(c,'#72635e',x+column+1,z+1,1,Math.min(7,h-row*8-1));
    }
  }
  fill(c,LIP,x,y,w,3);
}

function pit(c,map){
  const {width,height,landings}=map;
  fill(c,VOID,0,0,width,height);
  const depths=[{offset:18,w:14,base:'#303440'},{offset:49,w:8,base:'#272d39'},{offset:91,w:4,base:'#212938'}];
  for(let i=depths.length-1;i>=0;i--){
    const {offset,w,base}=depths[i];
    for(const landing of landings){
      const x=landing.x-offset*.33,y=landing.y+offset,ww=landing.w+offset*.24;
      fill(c,base,x,y,ww,landing.h+w);
      fill(c,'#4b484b',x,y+landing.h,ww,2);
      for(let rib=12;rib<ww;rib+=38)fill(c,'#1f293a9c',x+rib,y+landing.h,5,w);
    }
  }
  // Long buttresses and small recessed lights give the darkness lower floors.
  for(const [x,y,h] of [[32,89,510],[272,176,465],[387,72,563],[617,98,489],[716,72,543],[1008,47,596]]){
    fill(c,'#141d2d',x-3,y+12,22,h);
    fill(c,'#2d303e',x,y,14,h);
    fill(c,'#39404a',x+2,y,3,h);
    for(let course=28;course<h;course+=34)fill(c,'#222937',x,y+course,14,2);
    for(let s=1;s<4;s++){
      fill(c,'#423d46',x-3,y+h*s/4,19,5);
      fill(c,'#615244',x+6,y+h*s/4+7,2,3);
    }
  }
  const fog=c.createLinearGradient(0,height*.46,0,height);
  fog.addColorStop(0,'#0c172800');fog.addColorStop(.4,'#0c172833');fog.addColorStop(1,ABYSS);
  fill(c,fog,0,height*.46,width,height*.54);
}

function rail(c,ax,ay,bx,by,base=0){
  const distance=Math.hypot(bx-ax,by-ay),count=Math.max(1,Math.ceil(distance/16));
  c.save();c.lineCap='square';
  for(let i=0;i<=count;i++){
    const x=Math.round(ax+(bx-ax)*i/count),y=Math.round(ay+(by-ay)*i/count)-base;
    const pier=i===0||i===count;
    fill(c,'#352d335c',x-2,y-2,7,5);
    fill(c,STONE,x-(pier?2:1),y-(pier?24:18),pier?5:3,pier?24:18);
    fill(c,LIP,x-(pier?1:0),y-(pier?22:17),1,pier?18:15);
    if(pier)fill(c,'#cbb089',x-3,y-26,7,4);
  }
  for(const [depth,width,color] of [[18,6,'#4c4647'],[21,5,'#8b7d68'],[23,2,'#c1ac87']]){
    c.beginPath();c.moveTo(ax,ay-depth-base);c.lineTo(bx,by-depth-base);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  c.restore();
}

const dockingGaps={west:{right:[425,529]},middle:{left:[318,414],right:[282,382]},east:{left:[134,238]}};
function landingRails(landing){
  const {id,x,y,w,h}=landing,split=dockingGaps[id]||{};
  const segments=[[x,y+h,x+w,y+h]];
  for(const [side,sx] of [['left',x],['right',x+w]]){
    const gap=split[side];
    for(const [from,to] of gap?[[y,gap[0]],[gap[1],y+h]]:[[y,y+h]]){
      if(to-from>15) segments.push([sx,from,sx,to]);
    }
  }
  return segments;
}

function arch(c,x,y){
  // The threshold stays exactly where its interaction opens.
  fill(c,'#2a282a80',x-29,y-2,58,11);
  c.beginPath();c.moveTo(x-29,y+2);c.lineTo(x-29,y-38);c.lineTo(x,y-70);c.lineTo(x+29,y-38);c.lineTo(x+29,y+2);c.closePath();
  c.fillStyle='#71655d';c.fill();
  c.save();c.clip();
  for(let row=0;row<8;row++){
    const z=y-62+row*8;
    fill(c,'#4f4646',x-31,z,62,1);
    fill(c,'#958474',x-(row%2?16:24),z+1,1,7);
  }
  c.restore();
  c.beginPath();c.moveTo(x-21,y-2);c.lineTo(x-21,y-36);c.lineTo(x,y-60);c.lineTo(x+21,y-36);c.lineTo(x+21,y-2);c.closePath();
  c.fillStyle='#26242b';c.fill();c.strokeStyle='#ae9677';c.lineWidth=2;c.stroke();
  fill(c,'#373039',x-15,y-28,30,27);fill(c,'#553e3b',x-13,y-26,26,3);
  fill(c,'#9f8867',x-23,y,46,3);fill(c,'#4f4644',x-23,y+3,46,2);
}

function torch(c,x,y,time){
  const flame=Math.floor(time*7+x)%3;
  const glow=c.createRadialGradient(x,y-36,2,x,y-36,53);
  glow.addColorStop(0,'#f3bb684b');glow.addColorStop(.53,'#b8792733');glow.addColorStop(1,'#b8792700');
  fill(c,glow,x-53,y-89,106,106);
  fill(c,'#3e3340',x-4,y-24,8,27);fill(c,'#826748',x-3,y-26,5,26);
  fill(c,'#d3ae6b',x-5,y-28,10,4);fill(c,'#a45b31',x-3,y-34,6,7);
  fill(c,'#ec9d58',x-2,y-37-flame,4,8+flame);fill(c,'#ffe0a0',x-1,y-36,2,6);
}

const gallerySconces=[[93,440],[251,439],[451,306],[585,306],[785,112],[968,113]];
const loftSconces=[[111,224],[428,222]];
// The castle writing set extends 70 pixels across the desktop.
const writingDesk={x:352,y:370,w:82,h:36,kind:'desk'};

// The walkable ends overlap the docks to transfer riders. Draw only the
// exposed span, including while the flight is swinging into a landing.
function spanLimits(map,stair){
  const from=map.landings.find(p=>p.id===stair.from);
  const to=map.landings.find(p=>p.id===stair.to);
  return {from,to,left:from.x+from.w,right:to.x};
}

export function movingFlightRailEdges(map,stair){
  const {from,to,left,right}=spanLimits(map,stair);
  const {x,y,angle,length,width}=stair,co=Math.cos(angle),si=Math.sin(angle),hx=length/2,hy=width/2-4;
  const project=(dx,dy)=>({x:x+dx*co-dy*si,y:y+dx*si+dy*co});
  return [-hy,hy].map(offset=>{
    const a=project(-hx+6,offset),b=project(hx-6,offset);
    const at=u=>({x:u,y:a.y+(u-a.x)*si/co});
    // An oblique rail can cross the lower corner after missing the side.
    const meets=(dock,u,end)=>{
      const y=at(u).y;
      return Math.max(y,end.y)>=dock.y && Math.min(y,end.y)<=dock.y+dock.h;
    };
    return [a.x<left+3&&meets(from,left,a)?at(left+3):a,
      b.x>right-3&&meets(to,right,b)?at(right-3):b];
  });
}

function drawFlight(c,map,stair){
  const {x,y,angle,length,width}=stair;
  const left=-length/2,top=-width/2;
  const {from,to}=spanLimits(map,stair);
  c.save();c.beginPath();c.rect(0,0,map.width,map.height);
  for(const dock of [from,to])c.rect(dock.x,dock.y,dock.w,dock.h+23);
  c.clip('evenodd');
  c.translate(x,y);c.rotate(angle);
  fill(c,'#00071272',left+4,top+16,length+7,width+15);
  fill(c,'#2f2e39',left,top+7,length,width+8);
  fill(c,'#625752',left+1,top+9,length-2,width+2);
  fill(c,'#37333a',left+3,top+14,length-6,width-4);
  fill(c,'#59514e',left,top,length,width);
  fill(c,'#a3957d',left,top,length,3);
  for(let rung=0;rung<10;rung++){
    const right=left+(rung+1)*length/10,tx=left+rung*length/10,rise=2+rung*.12;
    fill(c,brickTones[(2+rung)%5],tx,top+3,Math.ceil(right-tx),width-6);
    fill(c,'#5d5350',tx+1,top+4,2,width-8);
    fill(c,'#bcab8d',tx,top+4,1,width-8);
    fill(c,'#494246',right-2,top+5,rise,width-10);
    fill(c,'#938674',tx+7,top+width*(rung%2?.62:.38),6,1);
  }
  fill(c,'#b29f81',left,top+width-4,length,3);
  for(const end of [left,left+length-5]){
    fill(c,'#685d52',end,top,5,width);fill(c,'#bfaf8e',end+1,top+1,2,width-2);
    fill(c,'#51433c',end,top+width*.5-6,5,12);fill(c,'#d3a761',end+1,top+width*.5-6,2,12);
  }
  c.restore();
}

function shape(c,points){
  c.beginPath();
  for(const [index,{x,y}] of points.entries())if(index)c.lineTo(x,y);else c.moveTo(x,y);
  c.closePath();
}

function loftStairwell(c,{x,y}){
  // The return point is the top tread. Keep the opening below the player.
  fill(c,'#38282a',x-28,y-3,56,48);
  fill(c,LIP,x-26,y-2,52,45);
  fill(c,ABYSS,x-22,y,44,40);
  const steps=['#a69277','#8e7b69','#736257','#574b46','#403943','#2a2834'];
  steps.forEach((color,i)=>{
    const left=x-21+i,top=y+i*6,width=42-i*2;
    fill(c,color,left,top,width,4);
    fill(c,i<3?'#c5ae8d':'#6e5e59',left,top,width,1);
    fill(c,'#17162655',left,top,4,4);
    fill(c,'#17162655',left+width-3,top,3,4);
    fill(c,'#27202b66',left+(i%2?13:23),top,1,4);
  });
  for(const dx of [-26,22]){
    fill(c,MORTAR,x+dx,y,4,41);
    fill(c,STONE,x+dx+1,y,2,40);
    for(const dy of [1,37]){
      fill(c,MORTAR,x+dx-2,y+dy-2,8,6);
      fill(c,LIP,x+dx-1,y+dy-1,6,3);
      fill(c,'#e5c995',x+dx,y+dy-1,3,1);
    }
  }
}

function loftGround(c,map){
  fill(c,VOID,0,0,map.width,map.height);
  c.save();shape(c,map.floor);c.clip();c.translate(85,130);
  drawCastleMaterial(c,375,300,'oak');
  drawCastleRunner(c,{x:80,y:112,w:212,h:98,kind:'arcaneRug'});
  c.restore();
  const flameX=writingDesk.x+writingDesk.w-9,flameY=writingDesk.y-11;
  const light=c.createRadialGradient(flameX,flameY,1,flameX,flameY,32);
  light.addColorStop(0,'#f3bb6855');light.addColorStop(1,'#b8792700');
  fill(c,light,flameX-32,flameY-32,64,64);
  loftStairwell(c,map.ports[0]);
  c.save();shape(c,map.floor);c.strokeStyle='#433b40';c.lineWidth=14;c.stroke();
  c.strokeStyle='#77695e';c.lineWidth=8;c.stroke();c.strokeStyle='#b8a486';c.lineWidth=2;c.stroke();c.restore();
  stoneFace(c,94,425,349,23);
  stoneFace(c,105,92,328,38);
  fill(c,'#292630',183,169,172,49);
  fill(c,'#a08b68',178,166,182,6);
  fill(c,'#5d5353',181,215,177,11);
}

function drawArchitecture(c,map){
  if(map.floor)loftGround(c,map);
  else {
    pit(c,map);
    for(const landing of map.landings){
      const {x,y,w,h}=landing;
      stoneFace(c,x,y+h,w,23);
      stoneFloor(c,landing);
      if(landing.id==='middle'){
        for(let i=0;i<32;i++){
          const a=i*Math.PI/16,dx=Math.round(517+35*Math.cos(a)),dy=Math.round(359+21*Math.sin(a));
          fill(c,'#483f37',dx-3,dy-1,6,4);fill(c,'#d5b878',dx-2,dy,4,2);
        }
        for(const side of [-1,1])for(let i=0;i<6;i++){
          fill(c,'#d4b57d',517+side*(44+i),359-i,2,2);fill(c,'#d4b57d',517+side*(44+i),359+i,2,2);
        }
      }
      for(const side of ['left','right']){
        const gap=dockingGaps[landing.id]?.[side];
        if(!gap)continue;
        const sx=side==='left'?x:x+w-5;
        fill(c,'#504745',sx,gap[0],5,gap[1]-gap[0]);
        fill(c,'#ac9576',sx+1,gap[0],2,gap[1]-gap[0]);
        const middle=Math.round((gap[0]+gap[1])/2);
        fill(c,'#51433c',sx,middle-6,5,12);
        fill(c,'#d3a761',sx+1,middle-5,3,10);
        for(const y of [middle-4,middle+3])fill(c,'#775939',sx+2,y,1,1);
      }
      stoneFace(c,x,y-39,w,39);
      fill(c,'#3e374227',x,y,w,12);
    }
  }
}

export function drawMovingGalleryGround(c,map,stairs,gTime){
  if(!backgrounds.has(map)){
    const canvas=document.createElement('canvas');
    canvas.width=map.width;canvas.height=map.height;
    drawArchitecture(canvas.getContext('2d'),map);backgrounds.set(map,canvas);
  }
  c.imageSmoothingEnabled=false;c.drawImage(backgrounds.get(map),0,0);
  for(const stair of stairs)drawFlight(c,map,stair);
  for(const port of map.ports){
    const torchY=port.y+(map.floor?22:-10);
    for(const offset of [-35,35])torch(c,port.x+offset,torchY,gTime);
  }
  for(const [x,y] of map.floor?loftSconces:gallerySconces)torch(c,x,y,gTime);
}

export function movingGalleryEntranceSubject(port,time){
  const {x,y}=port;
  return {depth:y,paint:c=>{
    c.save();c.translate(x,y);c.scale(.66,.66);
    torch(c,39,-3,time);arch(c,0,0);
    c.restore();
  }};
}

const beltColors=['#34313c','#6b4c37','#9d7451','#c49b5e'];
function loftBells(){
  const layers=[];
  const slice=(z,x,y,w,h,color)=>(layers[z]??=[]).push([x,y,w,h,color]);
  for(let i=-1;i<=1;i++) {
    const x=i*50,height=i===0?41:32;
    for(let z=0;z<=height;z++){
      const rx=Math.round(8+11*((1-z/height)**2));
      for(let row=-4;row<=4;row++){
        const half=Math.max(2,rx-Math.abs(row)*1.4);
        slice(z,x-half,row,half*2+1,1,z<3?beltColors[2]:beltColors[row>=2?1:row>=-1?2:3]);
      }
      if(z>height-3)slice(z,x-3,-2,7,4,beltColors[0]);
    }
    for(let z=height+1;z<61;z++)slice(z,x-1,0,3,2,z%5===0?beltColors[2]:beltColors[0]);
    slice(0,x-2,4,5,12,beltColors[2]);slice(0,x-4,13,9,6,beltColors[0]);
    slice(0,x-3,13,6,4,beltColors[2]);slice(0,x-2,13,3,2,'#ecc67c');
    slice(1,x-15,5,31,2,beltColors[3]);slice(1,x-13,5,10,1,'#fae299');
    for(let z=4;z<height-4;z++)slice(z,x-Math.round(4+7*((1-z/height)**2)),5,3,1,beltColors[2]);
  }
  return layers;
}

const bells=loftBells();
const inside=(view,left,top,right,bottom)=>!view||left<=view.right&&right>=view.left&&top<=view.bottom&&bottom>=view.top;

function propsFor(map){
  if(fixtures.has(map))return fixtures.get(map);
  const subjects=[];
  if(!map.floor)for(const port of map.ports)subjects.push({depth:port.y,clip:[port.x-46,port.y-72,port.x+46,port.y+10],paint:c=>arch(c,port.x,port.y)});
  if(map.floor){
    subjects.push({depth:186,clip:[179,116,360,225],paint:c=>drawCastleStack(c,269,196,bells,{squash:.82,lift:.94})});
    for(const table of [{x:101,y:235,w:32,h:24,kind:'shelves'},{x:411,y:276,w:30,h:23,kind:'crates'},writingDesk]){
      subjects.push({depth:table.y+table.h,clip:[table.x-8,table.y-55,table.x+table.w+8,table.y+table.h+10],paint:c=>castleFurniture(c,table,0)});
    }
  }else for(const landing of map.landings){
    for(const segment of landingRails(landing)){
      const [ax,ay,bx,by]=segment;
      subjects.push({depth:Math.max(ay,by),clip:[Math.min(ax,bx)-7,Math.min(ay,by)-32,Math.max(ax,bx)+7,Math.max(ay,by)+6],paint:c=>rail(c,...segment)});
    }
  }
  fixtures.set(map,subjects);
  return subjects;
}

export function movingGallerySubjects(map,stairs,view){
  const subjects=propsFor(map).filter(figure=>inside(view,...figure.clip));
  for(const stair of stairs){
    for(const [edge,points] of movingFlightRailEdges(map,stair).entries()){
      const [a,b]=points;
      const sections=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/48);
      for(let section=0;section<sections;section++){
        const lerp=(a,b,ratio)=>a+(b-a)*ratio;
        const from=section/sections,to=(section+1)/sections;
        const segment=[lerp(a.x,b.x,from),lerp(a.y,b.y,from),lerp(a.x,b.x,to),lerp(a.y,b.y,to)];
        const [x,y,u,v]=segment;
        if(inside(view,Math.min(x,u)-6,Math.min(y,v)-28,Math.max(x,u)+6,Math.max(y,v)+6))
          subjects.push({depth:(y+v)/2+(edge?1:-1),paint:c=>rail(c,...segment,0)});
      }
    }
  }
  return subjects;
}

export function drawMovingGalleryMinimap(c,map){
  fill(c,'#142030',0,0,map.width,map.height);
  if(map.floor){shape(c,map.floor);c.fillStyle='#948575';c.fill();}
  else for(const {x,y,w,h} of map.landings)fill(c,'#948575',x,y,w,h);
}

export function drawMovingGalleryMinimapStairs(c,stairs,x,y,scale,twilight=false){
  for(const stair of stairs){
    const {length,width}=stair;
    c.save();c.translate(x+stair.x*scale,y+stair.y*scale);c.rotate(stair.angle);
    fill(c,twilight?'#d2acf0':'#dcc090',-length*scale*.5,-width*scale*.45,length*scale,width*scale*.9);
    c.restore();
  }
}
