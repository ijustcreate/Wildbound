import {drawBreakable} from './structure-destruction.mjs';
import {drawYard,drawParked} from './maple-yard-art.mjs';
import {gates,blooms,address} from './maple-court-details.mjs';
import {X,Y,unit,lots,courtStructures,cottages,court,creekDistance} from './maple-court.mjs';
import {drawHouseWall,drawHouseDoor,drawHouseFloor} from './house-architecture-art.mjs';

import {drawHouseRoof} from './house-roof.mjs';
import {drawForestTree} from './forest-tree-art.mjs';
import {drawGardenBed,drawGardenLamp} from './diagon-mage-garden.mjs';
import {PARK_SHIFT} from './maple-park-layout.mjs';
import {forestHash} from './forest-landscape.mjs';
import {paintPixelMeadow} from './pixel-meadow.mjs';

export const roofs=[
 ['#243149','#435577','#5d7391','#8695ab'],
 ['#612e30','#97472e','#bc663c','#d98752'],
 ['#253d36','#426644','#65874f','#92a663'],
 ['#432e46','#66405b','#895773','#b47c88'],
 ['#2f4556','#42687a','#658899','#87a5aa'],
 ['#2f4241','#416257','#66876d','#94a97c'],
 ['#572732','#963b35','#b75238','#d9784b'],
 ['#683e25','#9c622e','#c88c42','#e4b961']
];
const box=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
export function chimney(c,x,y,i){
 const brick=i%2?'#a15b43':'#83675b';
 box(c,'#28223355',x+8,y-9,34,16);
 box(c,'#392f32',x-13,y-42,27,45);
 box(c,brick,x-11,y-41,22,41);
 for(let j=0;j<5;j++){
  box(c,'#563737',x-11,y-8*j-2,22,2);
  box(c,'#dca277',x-10,y-8*j-8,18,1);
  box(c,'#674039',x-6+10*(j%2),y-8*j-8,2,6);
 }
 box(c,'#483033',x-17,y-49,34,17);box(c,'#ad8061',x-15,y-48,30,12);
 box(c,'#ffe1a0',x-15,y-48,30,3);box(c,'#382934',x-10,y-45,20,7);
}
export function portico(c,b){
 const {x,y,nx,ny}=b.entry;
 c.save();c.translate(x,y);
 // Project side entrances onto the ground. Posts and lights stay upright.
 if(ny!==1){
  const a=nx<0?-39:nx?0:-45,d=nx?-45:-38;
  for(let i=0;i<5;i++){
   box(c,'#543a30',a,d+i*(nx?18:8),nx?40:90,nx?18:8);
   box(c,'#ba8659',a+1,d+i*(nx?18:8),nx?38:88,nx?16:6);
  }
  // The Reed and Lin street entrances keep their real threshold steps,
  // but omit the marked decorative north-facing canopy and unsupported
  // painted posts which obscured their main roof in the overhead map.
  if(ny<0&&(b.index===4||b.index===5)){c.restore();return;}
  for(const s of [-1,1]){
   const u=nx*34+ny*s*39,v=ny*34+nx*s*39;
   box(c,'#392630',u-5,v-38,10,40);box(c,'#a27550',u-3,v-36,5,37);
   box(c,'#fde19b',u-4,v-34,8,9);
  }
  drawHouseRoof(c,{house:{floors:[{x:a,y:d-8,w:nx?42:90,h:nx?90:40,roofColors:roofs[b.index]}]},players:[]},undefined,false);
  c.restore();return;
 }
 for(let j=0;j<4;j++){
  box(c,'#583d30',-40-j*2,j*8,80+j*4,9);
  box(c,'#bc8450',-38-j*2,j*8,76+j*4,6);
  box(c,'#f4cf88',-38-j*2,j*8,76+j*4,2);
 }
 for(const a of [-39,31]){
  box(c,'#482e27',a,-20,10,44);box(c,'#dfa367',a+2,-20,5,41);
  box(c,'#fff5ab',a+1,-7,8,10);
 }
 const colors=roofs[b.index];
 for(let i=0;i<28;i++){
  const w=2+i*2;
  box(c,'#382a31',-w-4,-82+i*3,w*2+8,5);
  box(c,colors[1],-w,-82+i*3,w,3);box(c,colors[2],0,-82+i*3,w,3);
  if(i%4===0)box(c,colors[0],-w,-82+i*3,2*w,1);
  box(c,'#ffe0a3',-w-2,-82+i*3,3,4);box(c,'#efc38a',w-1,-82+i*3,3,4);
 }
 for(let i=0;i<16;i++){
  box(c,'#4a332b',-i*3,-31+i*2,i*6+2,3);
  box(c,'#deb277',-i*3+3,-30+i*2,Math.max(0,i*6-5),2);
 }
 box(c,'#754c38',-7,-19,14,13);box(c,'#ffe898',-5,-17,10,9);
 box(c,'#794e32',-1,-17,2,9);c.restore();
}
// Project the villa's concrete and tyre marks along the driveway.
const workshop={floors:[{x:0,y:0,w:240,h:240,material:'cement',garageBay:true}]};
function bayFloor(c,{x,y,w,h,west}){
 c.save();c.translate(x,y);
 if(west){c.translate(w,0);c.rotate(Math.PI/2);}
 c.scale((west?h:w)/240,(west?w:h)/240);
 drawHouseFloor(c,workshop);
 for(const a of [42,195]){
  box(c,'#efe1af99',a,35,4,174);
  box(c,'#efe1af99',a===42?a:a-21,35,25,4);
 }
 for(let i=0;i<12;i++){
  const u=12+18*i;
  box(c,'#35393b',u,229,18,9);
  for(let j=0;j<4;j++)box(c,'#daa954',u+7-j*2,229+2*j,8,2);
 }
 c.restore();
}
function toolWall(c,{x,y,w,west}){
 const r=(a,b,d,h,color)=>box(c,color,x+Math.floor(w/2)+a,y+b,d,h);
 const enamel=west?'#347476':'#ab4536';
 r(-56,-35,112,36,'#302a28');r(-54,-33,108,32,'#78563e');
 for(let i=-51;i<52;i+=6)for(let j=-30;j<0;j+=5)r(i,j,2,2,'#483429');
 for(let i=0;i<4;i++){
  const u=-45+i*10;
  r(u,-24,4,17-i*2,'#352f32');r(u,-25,3,15-i*2,'#91a2a2');
  r(u-2,-27,7,5,'#d8dcc4');r(u,-28,3,4,'#644535');
 }
 for(let i=0;i<3;i++){
  const u=2+i*9;
  r(u,-27,2,17,'#c6c8ae');r(u-1,-18,5,10,i===1?'#dbab47':enamel);
 }
 r(28,-30,23,30,'#342e30');r(30,-28,19,26,enamel);
 for(let j=-25;j<-3;j+=6){r(30,j,19,2,'#592f2b');r(35,j,9,1,'#f5cd88');}
 r(-58,-5,116,6,'#4e362b');r(-57,-5,114,3,'#daa561');
 r(-27,-38,54,5,'#363436');r(-24,-36,48,3,'#ffedb0');
}
function garden(l){
 const beds=[],{left,top,right,bottom,index}=l;
 for(const f of l.fences){
  const horizontal=f.w>f.h,length=Math.max(f.w,f.h);
  for(let k=24;k<length-15;k+=28){
   const seed=Math.floor(f.x+f.y+k);
   if(forestHash(seed,index)<.26)continue;
   const x=horizontal?f.x+k:f.x+(f.x<left+20?15:-12);
   const y=horizontal?f.y+(f.y<top+20?18:-14):f.y+k;
   if(l.garage&&x<l.garage.x+l.garage.w+10&&y>l.garage.y-15&&y<l.garage.y+l.garage.h+15)continue;
   if(l.props.some(p=>Math.abs(p.cx-x)<p.w/2+19&&Math.abs(p.cy-y)<p.h/2+18))continue;
   beds.push({x,y,seed,kind:forestHash(index,seed)<.74?blooms[index]:blooms[(index+3)%8]});
  }
 }
 if(index===1){
  for(const sign of [-1,1])for(let k=0;k<10;k++){
   const v=52+k*1.23;
   if(k===4||k===5)continue;
   beds.push({x:l.gate.x+sign*(52+Math.round(6*Math.cos(k))),y:Y(v-48+PARK_SHIFT),seed:301+k,kind:blooms[k%3]});
  }
  // Keep the side garden clear of the garage and its approach.
  for(const [u,v] of [[178,-12],[179,-13],[180,-13],[181,-12],[182,-11],[183,-11],[186,-17],[187,-18],[188,-19],[188,-21]]){
   beds.push({x:X(u),y:Y(v+PARK_SHIFT),seed:u*37+v,kind:blooms[(v%3+3)%3]});
  }
 }
 return beds;
}
const borders=lots.map(garden);
export function drawLots(c,bounds,g,objects,mini){
 if(!mini&&!g.trainTest?.finalGame?.western)drawParked(c,g,objects);
 const visible=(x,y,r)=>x>bounds.left-r&&x<bounds.right+r&&y>bounds.top-r&&y<bounds.bottom+r;
 const frontier=g.trainTest?.finalGame?.western;
 const queue=(depth,courtPaint)=>objects.push({depth,courtPaint});
 for(const l of courtStructures(g.trainTest?.finalGame).lots){
  const {index,garage}=l,b=cottages[index];
  if(l.right<bounds.left-90||l.left>bounds.right+90||l.bottom<bounds.top-90||l.top>bounds.bottom+90)continue;
  for(const f of l.fences)queue(f.y+f.h,pen=>drawBreakable(pen,g,f,drawHouseWall,'fence'));
  for(const flower of borders[index])if(visible(flower.x,flower.y,48))
   queue(flower.y,pen=>drawGardenBed(pen,flower,g));
  if(l.props.some(f=>visible(f.cx,f.cy,155)))drawYard(c,l,g,queue,mini);
  for(const p of gates)if(p.index===index)
   queue(p.y+1,pen=>{if(frontier){pen.save();pen.translate(p.x,p.y);gasLamp(pen);pen.restore();}
    else{drawGardenLamp(pen,p,g.time);address(pen,p);}});
  if(!garage)continue;
  const {x,y,w,h,west}=garage;
  const nearby=p=>Math.abs(p.x-x-w/2)<w/2+60&&Math.abs(p.y-y-h/2)<h/2+60;
  const open=!mini&&(g.players.some(nearby)||g.trainTest?.finalGame?.courtCars?.some(nearby));
  queue(y-1,pen=>{
   if(!frontier)return bayFloor(pen,garage);
   for(let j=0;j<h;j+=9){pen.fillStyle=j%2?'#99623d':'#ab7649';pen.fillRect(x,y+j,w,Math.min(9,h-j));}
  });
  if(open&&!frontier)queue(y+11,pen=>toolWall(pen,garage));
  for(const wall of garage.walls)queue(wall.y+wall.h,pen=>drawHouseWall(pen,wall));
  if(!open)queue(y+h+1,pen=>{
   const d=west?{x,y:y+10,w:10,h:h-20}:{x:x+10,y:y+h-10,w:w-20,h:10};
   drawHouseDoor(pen,{...d,kind:'garage'});
   drawHouseRoof(pen,{house:{floors:[{x,y,w,h,roofColors:roofs[index]}]},players:[]},undefined,false);
  });
 }
}

// A wooded apron hides the playable boundary at normal camera zoom.
import {paintClay,gasLamp,frontierTint} from './maple-frontier.mjs';
const meadows=new Map(),extensions=[];
export function drawWoodlandRim(c,bounds,g,objects,ground){
 if(bounds.left>court.left+36&&bounds.top>court.top+36&&bounds.right<court.right-36&&bounds.bottom<court.bottom-36)return;
 const {left,top,right,bottom}=court;
 c.save();c.beginPath();c.rect(left-1024,top-1024,right-left+2048,bottom-top+2048);c.rect(left,top,right-left,bottom-top);c.clip('evenodd');
 for(let i=-4;i<18;i++)for(let j=-4;j<26;j++){
  const x=left+i*256,y=top+j*256;
  if(x>bounds.right+128||y>bounds.bottom+280||x+256<bounds.left-120||y+256<bounds.top-100||
     x>=left&&x+256<=right&&y>=top&&y+256<=bottom)continue;
  const id=i*40+j;
  const west=g.trainTest?.finalGame?.western,key=west?id+':west':id;
  if(!meadows.has(key)){const native=paintPixelMeadow({seed:42},x,y,()=>true);meadows.set(key,west?frontierTint(native):native);}
  c.drawImage(meadows.get(key),x,y,256,256);
  for(let k=0;k<10;k++){
   const px=x+256*forestHash(id,k),py=y+256*forestHash(k,id+7);
   if(px>left-20&&px<right+20&&py>top-16&&py<bottom+16||creekDistance(px,py)<115)continue;
   if(px<left&&[64,210].some(v=>Math.abs(py-Y(v)-64)<249)||px<X(74)&&Math.abs(py-Y(321)-64)<249||py<top&&Math.abs(px-X(23))<182||py>bottom&&[62,139,191].some(v=>Math.abs(px-X(v))<(v===62?180:68)))continue;
   if(px>right&&Math.abs(py-Y(189)+(px-X(250))*.81)<134)continue;
   const tree={x:px,y:py,rootY:py,kind:'tree',treeType:['pine','oak','maple'][k%3],size:90+4*k,seed:Math.abs(id*17+k)};
   objects.push({depth:py,courtPaint:pen=>drawForestTree(pen,tree,g.time,g)});
  }
 }
 // Continue the exact same road geometry and pattern origin across the boundary.
 if(!extensions.length){
  for(const [x,y,w,h] of [[left-1024,top,1024,bottom-top],[left,top-1024,right-left,1024],
   [left-1024,bottom,right-left+2048,1024],[right,top,1024,bottom-top]]){
   const layer=document.createElement('canvas');
   layer.width=w/2;layer.height=h/2;
   const pen=layer.getContext('2d');pen.scale(.5,.5);pen.translate(-x,-y);
   ground(pen,true);extensions.push({layer,x,y,w,h});
  }
 }
 c.imageSmoothingEnabled=false;
 for(const {layer,x,y,w,h} of extensions)
  if(x<bounds.right&&x+w>bounds.left&&y<bounds.bottom&&y+h>bounds.top)c.drawImage(layer,x,y,w,h);
 if(g.trainTest?.finalGame?.western){
  c.translate(X(0),Y(0));c.scale(14,14);paintClay(c);
 }
 c.restore();
}
