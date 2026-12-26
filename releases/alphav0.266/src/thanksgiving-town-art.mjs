import {drawInteriorFace,paintInteriorMaterial} from './interior-materials.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {drawPixelChatText,pixelChatTextWidth} from './pixel-chat-font.mjs';

const wood=['#41352e','#634937','#896143','#aa8056','#d3ac78','#ecd09b'];
const stone=['#414044','#596058','#767a6c','#9a9a81','#b0ad8b'];
const brass=['#694932','#996842','#c48d59','#e4ac70','#f6cd8c'];
const leaves=['#604937','#8d5740','#bd7548','#d5a35d','#ad9959'];
const parts=rows=>Object.freeze(rows.map(([kind,x,y,w,d])=>Object.freeze({kind,x,y,w,d})));
const templates=[
 {kind:'harvest-kitchen',x:7700,y:5036,w:143,h:89,doorHalf:18,title:'HARVEST KITCHEN',material:'wood',
  roof:['#4c3b35','#6a493d','#895943','#ad724d','#cf9a64'],wall:['#6a5346','#916f53','#b08b62','#c7a675','#efd0a1','#8e6b59'],
  floor:['#644c3d','#85614a','#9e7652','#b58b5f','#dcb684','#795335'],
  furniture:parts([['hearth',-47,-11,36,17],['kitchen-hutch',41,-10,42,16],['feast-table',-34,24,43,16],['pantry-baskets',39,26,26,13]])},
 {kind:'pelt-and-rug-shop',x:8080,y:5038,w:137,h:91,doorHalf:17,title:'PELTS & RUGS',material:'wood',
  roof:['#323e38','#3e5749','#55705a','#738369','#a29d74'],wall:['#615044','#886750','#a48268','#b58c6e','#d5b38e','#896752'],
  floor:['#61503d','#785740','#946b50','#a87756','#c99d75','#6e5045'],
  furniture:parts([['rug-loom',39,-7,38,16],['pelt-rack',-42,-12,36,13],['trade-counter',36,30,38,17],['wool-trunks',-37,27,30,12]])},
 {kind:'scouting-lodge',x:7900,y:4862,w:144,h:96,doorHalf:19,title:'SCOUTING LODGE',material:'masonry',
  roof:['#33383a','#465353','#546362','#718078','#989c86'],wall:['#534c45','#746759','#897b67','#a99c82','#c0b498','#6d6659'],
  floor:['#4f5249','#686c5d','#7b7a67','#8b8b72','#bab192','#656754'],
  furniture:parts([['map-crate',-39,-12,46,16],['trail-lockers',41,-14,37,15],['lodge-bench',38,24,43,13],['trail-cargo',-41,28,32,14]])},
];
export const THANKSGIVING_BUILDINGS=Object.freeze(templates.map(building=>Object.freeze({
 ...building,id:building.kind,halfWidth:building.w/2,back:-building.h/2,front:building.h/2,depth:building.y+building.h/2+1,
})));
const byKind=Object.fromEntries(THANKSGIVING_BUILDINGS.map(b=>[b.kind,b]));

function overlaps(x,y,r,left,top,right,bottom){
 return x+r>left&&x-r<right&&y+r>top&&y-r<bottom;
}

export function thanksgivingBuildingAt(x,y){
 return THANKSGIVING_BUILDINGS.find(building=>{
  const dx=x-building.x,dy=y-building.y;
  return Math.abs(dx)<building.halfWidth&&dy>building.back&&
   (dy<building.front||dy<=building.front+3&&Math.abs(dx)<building.doorHalf);
 })||null;
}

export function thanksgivingBuildingBlocked(x,y,r=0){
 for(const b of THANKSGIVING_BUILDINGS){
  const dx=x-b.x,dy=y-b.y,{halfWidth:h,back,front,doorHalf}=b;
  if(!overlaps(dx,dy,r,-h,back,h,front+2))continue;
  if(overlaps(dx,dy,r,-h,back,h,back+5)||overlaps(dx,dy,r,-h,back,-h+5,front)||
     overlaps(dx,dy,r,h-5,back,h,front)||overlaps(dx,dy,r,-h,front-5,-doorHalf,front+2)||
     overlaps(dx,dy,r,doorHalf,front-5,h,front+2))return true;
  if(b.furniture.some(f=>overlaps(dx,dy,r,f.x-f.w/2,f.y-f.d,f.x+f.w/2,f.y)))return true;
 }
 return false;
}

const rect=(c,x,y,w,h,color)=>{
 c.fillStyle=color;
 c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
};
const poly=(c,points,color)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const line=(c,x,y,xx,yy,color,width=1)=>pixelLine(c,{x:x+.5,y:y+.5},{x:xx+.5,y:yy+.5},color,width);

function castShadow(c,x,y,w,h){
 poly(c,[[x-w,y-h*.14],[x-w*.66,y-h],[x+w*.6,y-h*.83],[x+w,y-h*.15],[x+w*.83,y+h*.67],
  [x-w*.47,y+h],[x-w*.84,y+h*.53]],'#382a2d50');
}

function arch(c,x,y,w,h,fill){
 const r=w/2;
 poly(c,[[x-r,y],[x-r,y-h*.57],[x-r*.75,y-h*.82],[x-r*.36,y-h],[x+r*.35,y-h],
  [x+r*.73,y-h*.82],[x+r,y-h*.6],[x+r,y]],fill);
}

function timberPost(c,x,y,h,w=5){
 rect(c,x,y,w,h,wood[0]);rect(c,x+1,y,w-2,h-1,wood[2]);rect(c,x+1,y,1,h-4,wood[4]);
}

function windowLight(c,x,y,w,h,quiet=false){
 arch(c,x,y,w+7,h+6,wood[0]);
 arch(c,x,y-1,w+2,h+2,wood[4]);
 arch(c,x,y-3,w-3,h-4,quiet?'#667f74':'#ab764f');
 arch(c,x-1,y-5,w-7,h-8,quiet?'#95aa8c':'#e4b878');
 rect(c,x-w*.36,y-h*.63,2,h*.41,quiet?'#c7c9a0':'#ffe0a0');
 rect(c,x-1,y-h+4,2,h-7,wood[1]);
 rect(c,x-w*.41,y-h*.45,w*.82,2,wood[2]);
 rect(c,x-w/2-4,y-1,w+8,4,wood[0]);rect(c,x-w/2-3,y-1,w+6,1,wood[5]);
}

function porchDoor(c,x,y,half){
 arch(c,x,y,half*2+9,39,wood[0]);
 arch(c,x,y-1,half*2+4,36,wood[4]);
 arch(c,x,y-2,half*2-4,32,'#332e27');
 rect(c,x+half-5,y-22,3,21,wood[2]);rect(c,x+half-4,y-20,1,12,wood[4]);
 rect(c,x-half-3,y,half*2+7,3,stone[3]);rect(c,x-half-2,y,half*2+5,1,stone[4]);
 rect(c,x-half-5,y+4,half*2+11,3,stone[2]);
}

function sign(c,x,y,label,color=wood[3]){
 const w=pixelChatTextWidth(label)+14;
 poly(c,[[x-w/2-3,y+3],[x-w/2,y],[x+w/2,y],[x+w/2+3,y+3],[x+w/2+2,y+12],[x-w/2-2,y+12]],wood[0]);
 rect(c,x-w/2,y+2,w,9,color);rect(c,x-w/2+1,y+2,w-2,1,wood[5]);
 drawPixelChatText(c,label,x-Math.round((w-14)/2),y+4,'#f8e5b5');
}

function roofCourse(c,points,palette){
 const [base,crease,dapple]=palette;
 poly(c,points,base);
 const top=Math.ceil(Math.min(...points.map(p=>p[1]))),bottom=Math.floor(Math.max(...points.map(p=>p[1])));
 for(let y=top+4,row=0;y<bottom-2;y+=6,row++){
  const cross=[];
  for(let i=0;i<points.length;i++){
   const [x1,y1]=points[i],[x2,y2]=points[(i+1)%points.length];
   if((y1<=y&&y2>y)||(y2<=y&&y1>y))cross.push(x1+(x2-x1)*(y-y1)/(y2-y1));
  }
  if(cross.length!==2)continue;
  const left=Math.ceil(Math.min(...cross))+2,right=Math.floor(Math.max(...cross))-2;
  for(let x=left+row%2*6,i=0;x+3<right;x+=13,i++){
   const w=Math.min(11,right-x);
   rect(c,x,y,w,1,crease);rect(c,x,y-3,1,3,crease);
   if((row+i)%4===0)rect(c,x+2,y-1,Math.min(5,w-1),1,dapple);
  }
 }
}

function roof(c,b){
 const {halfWidth:h,back,roof:r,kind}=b;
 const kitchen=kind==='harvest-kitchen',shop=kind==='pelt-and-rug-shop';
 const eave=back+14,peak=back-(kitchen?60:shop?50:65),left=-h-9,right=h+9;
 const ridge=kitchen?-13:shop?-18:0, end=ridge+38;
 const a=[left,eave],b0=[ridge,peak],d=[end,peak+4],f=[right,eave-6],g=[right+3,eave+4];
 poly(c,[[left-3,eave+6],b0,d,[right+5,eave-13],g],r[0]);
 roofCourse(c,[a,b0,d,g],[r[2],r[1],r[3]]);
 roofCourse(c,[d,[right+3,eave-13],f,g],[r[1],r[0],r[2]]);
 line(c,...a,...b0,r[3],3);line(c,ridge+2,peak+1,end-5,peak+4,r[4],2);
 line(c,ridge-2,peak+4,left+5,eave-3,r[4]);
 line(c,left,eave+3,right+2,eave+2,r[0],4);
 line(c,left+4,eave+2,right-17,eave+1,r[3]);
 if(!shop){
  const x=kitchen?43:-43,y=peak+(kitchen?6:11);
  poly(c,[[x,y],[x+18,y-4],[x+20,y+25],[x+12,y+38],[x,y+33]],stone[0]);
  rect(c,x+1,y+1,13,28,stone[2]);rect(c,x+2,y,2,26,stone[4]);
  for(let k=5;k<=26;k+=6){rect(c,x+2,y+k,12,1,stone[1]);rect(c,x+6+k%3,y+k-4,1,4,stone[1]);}
  rect(c,x-3,y-3,22,5,stone[1]);rect(c,x-3,y-3,22,1,stone[4]);
 }
 if(shop){
  poly(c,[[-29,eave+9],[-20,eave-6],[-8,eave-12],[-7,eave+9]],wood[0]);
  const strips=['#9f795d','#506e59','#c8aa75'];
  for(let i=0;i<9;i++)rect(c,-30+i*7,eave+3,6,6,strips[i%3]);
 }
}

function autumnGourd(c,x,y,r,tone=0){
 poly(c,[[x-r,y],[x-r+1,y-r*.46],[x-r*.45,y-r*.7],[x+r*.42,y-r*.74],[x+r-1,y-r*.46],
  [x+r,y-1],[x+r*.52,y+2],[x-r*.56,y+2]],wood[1]);
 poly(c,[[x-r+1,y-1],[x-r+3,y-r*.45],[x-r*.29,y-r*.63],[x+r*.39,y-r*.59],[x+r-1,y-r*.41],
  [x+r-2,y-1],[x+r*.47,y+1],[x-r*.51,y+1]],tone?'#bd9d5c':'#b46a48');
 rect(c,x-r*.48,y-r*.4,Math.max(2,r*.32),Math.max(2,r*.23),tone?'#d1bb73':'#e3a265');
 rect(c,x-1,y-r*.67-2,2,3,'#687251');
}

function lantern(c,x,y,time,seed){
 rect(c,x-1,y-14,2,8,wood[0]);
 poly(c,[[x-5,y-7],[x,y-11],[x+5,y-7],[x+5,y+4],[x-5,y+4]],wood[0]);
 rect(c,x-3,y-6,7,8,brass[2]);rect(c,x-2,y-5,4,5,Math.sin(time*5+seed)>-.12?brass[4]:brass[3]);
 rect(c,x-5,y+2,10,2,wood[1]);
}

function facade(c,b){
 const {halfWidth:h,back,front,kind,wall,doorHalf}=b;
 const eave=back+3,dim=wall[1],base=wall[2],lit=wall[4],kitchen=kind==='harvest-kitchen',shop=kind==='pelt-and-rug-shop';
 castShadow(c,6,front+3,h+16,13);
 poly(c,[[-h-1,eave],[h,eave],[h+10,eave-7],[h+11,front-8],[h,front+2],[-h-2,front+2]],wood[0]);
 rect(c,-h,eave,h*2,front-eave,base);
 poly(c,[[h,eave],[h+9,eave-6],[h+9,front-8],[h,front]],dim);
 for(let y=eave+8,row=0;y<front-7;y+=6,row++){
  rect(c,-h+4,y,h*2-6,1,dim);
  for(let x=-h+8+row%3*5;x<h-10;x+=23)rect(c,x,y+1,Math.min(8,h-x),1,row%3===0?lit:wall[3]);
 }
 for(const x of [-h,-doorHalf-6,doorHalf+3,h-5])timberPost(c,x,eave,front-eave-4);
 if(!shop){
  const brace=kind==='scouting-lodge'?11:8;
  line(c,-h+3,eave+3,-h+brace+7,eave+19,wood[2],3);
  line(c,h-5,eave+3,h-brace-7,eave+19,wood[2],3);
 }
 rect(c,-h-1,front-5,h*2+2,7,stone[1]);rect(c,-h+1,front-4,h*2-2,1,stone[4]);
 const w=kitchen?27:shop?26:24;
 windowLight(c,-h*.64,front-13,w,31,!kitchen);
 windowLight(c,h*.64,front-13,w,31,!kitchen);
 porchDoor(c,0,front,doorHalf);
 sign(c,0,front-52,b.title,shop?'#626851':wood[3]);
 roof(c,b);
 if(shop){
  for(const side of [-1,1]){
   const x=side*(h*.64);
   rect(c,x-14,front-13,29,5,wood[1]);rect(c,x-13,front-12,26,2,'#b98b64');
   poly(c,[[x-10,front-17],[x-9,front-9],[x-3,front-8],[x,front-16]],side<0?'#b48d69':'#8d5b56');
   rect(c,x-7,front-14,2,5,'#d4b07c');
  }
 }else if(kitchen){
  for(const x of [-h+8,h-7]){
   autumnGourd(c,x-2,front+1,9);autumnGourd(c,x+9,front+2,6,1);
  }
 }
}

const facadeRasters=new WeakMap();
export function drawThanksgivingBuilding(c,building,time=0,{roof:showRoof=true}={}){
 const b=byKind[building.kind];
 if(!b)return false;
 if(!showRoof){drawThanksgivingForeground(c,building);return true;}
 c.save();c.translate(Math.round(building.x),Math.round(building.y));
 let bitmap=facadeRasters.get(b);
 if(!bitmap&&typeof OffscreenCanvas==='function'){
  const x=95,y=128;
  const canvas=new OffscreenCanvas(197,193),pen=canvas.getContext('2d');
  pen.translate(x,y);facade(pen,b);bitmap={canvas,x,y};facadeRasters.set(b,bitmap);
 }
 if(bitmap){c.imageSmoothingEnabled=false;c.drawImage(bitmap.canvas,-bitmap.x,-bitmap.y);}
 else facade(c,b);
 for(const [i,x] of [-b.doorHalf-8,b.doorHalf+8].entries())lantern(c,x,b.front-18,time,i+4);
 if(b.kind!=='pelt-and-rug-shop'){
  const x=b.kind==='harvest-kitchen'?53:-34,start=b.back-56;
  for(let i=0;i<5;i++){
   const f=(time*.49+i*.203)%1;
   rect(c,x+f*13,start-f*21,3+Math.floor(f*5),2,i%2?'#d6c19c58':'#c4b99539');
  }
 }
 c.restore();
 return true;
}

function table(c,w,d,top=19){
 const h=w/2;
 castShadow(c,2,-3,h+3,d*.55);
 for(const x of [-h+3,h-7])timberPost(c,x,-top+5,top-4,5);
 poly(c,[[-h,-top+1],[-h+5,-top-d+6],[h-5,-top-d+6],[h,-top+1],[h,-top+6],[-h,-top+6]],wood[0]);
 poly(c,[[-h+2,-top+1],[-h+6,-top-d+7],[h-6,-top-d+7],[h-2,-top+1]],wood[3]);
 rect(c,-h+2,-top+2,w-4,3,wood[2]);rect(c,-h+3,-top+1,w-7,1,wood[5]);
}

function bench(c,w,d){
 const h=w/2;
 for(const x of [-h+4,h-8])timberPost(c,x,-11,13,4);
 rect(c,-h,-23,w,14,wood[0]);rect(c,-h+1,-22,w-2,10,wood[2]);
 rect(c,-h+1,-22,w-2,1,wood[4]);
 poly(c,[[-h-2,-11],[-h+2,-16],[h-2,-16],[h+2,-11],[h+2,-7],[-h-2,-7]],wood[0]);
 rect(c,-h,-12,w,3,wood[3]);rect(c,-h,-12,w,1,wood[5]);
 rect(c,-h+3,-9,w-6,1,wood[4]);
}

function dish(c,x,y,w,color){
 const r=w/2;
 poly(c,[[x-r,y-1],[x-r*.63,y-4],[x+r*.65,y-4],[x+r,y-1],[x+r*.71,y+1],[x-r*.61,y+1]],'#ded0a1');
 rect(c,x-r*.58,y-2,w*.6,2,color);
 rect(c,x-r*.72,y-3,w*.32,1,'#f1ddb0');
}

export {barrel as drawTownBarrel};
function barrel(c,x,y,w=14){
 const r=w/2;
 poly(c,[[x-r,y-3],[x-r-1,y-16],[x-r*.66,y-21],[x+r*.69,y-21],[x+r+1,y-16],
  [x+r,y-3],[x+r*.68,y+1],[x-r*.64,y+1]],wood[0]);
 poly(c,[[x-r+1,y-4],[x-r,y-16],[x-r*.64,y-19],[x+r*.68,y-19],[x+r,y-16],
  [x+r-1,y-3],[x+r*.57,y], [x-r*.62,y]],wood[2]);
 for(const dy of [-14,-6]){
  rect(c,x-r,y+dy,w,2,stone[1]);rect(c,x-r+1,y+dy,w*.6,1,stone[4]);
 }
 line(c,x-r*.44,y-16,x-r*.35,y-4,wood[4]);
 rect(c,x-r*.64,y-18,w*.64,2,wood[4]);
}

function cupboard(c,w,height,lower=9){
 const h=w/2;
 rect(c,-h-2,-height,w+4,height+2,wood[0]);rect(c,-h,-height+2,w,height-2,wood[2]);
 rect(c,-h+3,-height+4,w-6,height-lower-5,'#574432');
 for(const top of [-height+2,-height*.6,-lower,0]){
  rect(c,-h-2,top,w+4,3,wood[1]);rect(c,-h-1,top,w+2,1,wood[4]);
 }
 for(const x of [-h+1,h-4,-1])rect(c,x,-lower,3,9,wood[3]);
}

function warmingHearth(c,time){
 castShadow(c,0,-4,20,11);
 poly(c,[[-19,-37],[-14,-45],[15,-45],[20,-39],[19,-1],[-19,-1]],stone[0]);
 rect(c,-17,-37,34,34,stone[2]);
 for(let y=-32,i=0;y<-5;y+=6,i++){
  rect(c,-17,y,34,1,stone[1]);rect(c,-9+i%2*4,y-4,1,4,stone[1]);
  rect(c,-15+i%2*7,y+1,7,1,stone[4]);
 }
 arch(c,0,-4,27,29,stone[3]);arch(c,0,-5,21,24,'#402f31');
 rect(c,-11,-6,22,3,'#6d4836');
 for(const [i,x] of [-6,-2,3,6].entries()){
  const lift=Math.round(2*Math.sin(time*9+i));
  poly(c,[[x-3,-7],[x-2,-12],[x,-17-lift],[x+2,-13],[x+3,-7]],i%2?'#d68650':'#e7a165');
  rect(c,x-1,-10,2,3,'#ffe3a0');
 }
 rect(c,-22,-36,44,4,stone[1]);rect(c,-21,-36,41,1,stone[4]);
 rect(c,-21,-3,42,4,stone[2]);rect(c,-21,-3,42,1,stone[4]);
}

function bakeRack(c,w){
 cupboard(c,w,32);
 for(const [x,y,shade] of [[-13,-24,'#a16a56'],[6,-24,'#a48668'],[13,-15,'#8f7765'],[-8,-15,'#bc8d5b']]){
  rect(c,x-2,y-4,6,7,wood[0]);rect(c,x-1,y-3,5,5,shade);rect(c,x-1,y-4,4,1,'#c3a577');
 }
 dish(c,0,-14,10,'#b89b5f');
}

function rug(c,x,y,w,h,palette){
 const [edge,base,pattern,light]=palette;
 rect(c,x,y,w,h,edge);rect(c,x+1,y+1,w-2,h-2,base);
 for(const dy of [2,h-4]){
  rect(c,x+2,y+dy,w-4,1,light);rect(c,x+1,y+dy+1,w-2,1,pattern);
 }
 for(let n=3;n<w-3;n+=7){
  poly(c,[[x+n,y+h/2],[x+n+3,y+h*.28],[x+n+5,y+h/2],[x+n+3,y+h*.72]],pattern);
  rect(c,x+n+2,y+h/2,1,1,light);
 }
}

function loom(c,w){
 const h=w/2;
 castShadow(c,3,-3,h+5,7);
 for(const x of [-h+2,h-7])timberPost(c,x,-32,33);
 rect(c,-h,-33,w,4,wood[1]);rect(c,-h+1,-33,w-2,1,wood[4]);
 for(let x=-h+7;x<h-5;x+=2)rect(c,x,-30,1,24,'#b49b77');
 rug(c,-h+6,-25,w-11,16,['#564047','#8e515a','#be835f','#e3bb81']);
 rect(c,-h,-7,w,5,wood[1]);rect(c,-h+1,-7,w-2,1,wood[4]);
}

function peltRack(c,w){
 const h=w/2;
 castShadow(c,2,-2,h+4,8);
 for(const x of [-h,h-4])timberPost(c,x,-37,37,4);
 rect(c,-h-1,-36,w+3,4,wood[0]);rect(c,-h,-36,w+1,1,wood[4]);
 for(const [x,y,tone] of [[-12,-32,'#ceb397'],[1,-31,'#8c8278'],[10,-30,'#bb8a68']]){
  poly(c,[[x-4,y],[x+4,y],[x+5,y+4],[x+4,y+12],[x+9,y+23],
   [x+5,y+27],[x-1,y+25],[x-6,y+27],[x-7,y+22],[x-3,y+12],[x-5,y+6]],wood[1]);
  poly(c,[[x-3,y+1],[x+3,y+1],[x+4,y+6],[x+3,y+14],[x+7,y+23],
   [x+4,y+25],[x-2,y+24],[x-5,y+25],[x-6,y+23],[x-2,y+13]],tone);
  line(c,x-1,y+3,x-1,y+19,'#dbbe96');
 }
}

function mapPage(c,x,y,w,h){
 rect(c,x-1,y-1,w+2,h+2,'#7d684f');rect(c,x,y,w,h,'#d5bc87');
 poly(c,[[x+2,y+h-2],[x+w*.21,y+2],[x+w*.42,y+3],[x+w*.48,y+h*.68],
  [x+w*.68,y+2],[x+w*.84,y+3],[x+w*.78,y+h-2]],'#a1a474');
 line(c,x+4,y+h-3,x+w*.42,y+h*.35,'#ae8862');
 line(c,x+w*.42,y+h*.35,x+w-3,y+3,'#ae8862');
 rect(c,x+w-5,y+3,2,2,'#a96853');
}

function cupboardTrunks(c,w){
 castShadow(c,2,-3,w*.58,7);
 for(const [x,y,span] of [[-w/2,-9,w*.68],[-w*.23,-17,w*.73]]){
  poly(c,[[x,y],[x+4,y-5],[x+span+4,y-5],[x+span+4,y+6],[x+span,y+9],[x,y+9]],wood[0]);
  rect(c,x+1,y,span-1,8,wood[3]);rect(c,x+3,y-4,span,3,wood[4]);
  for(const n of [3,span-5]){rect(c,x+n,y,2,7,wood[1]);rect(c,x+n,y+1,2,1,brass[3]);}
 }
}

function paintFurnishing(c,b,f,time){
 const {kind,w,d}=f;
 c.save();c.translate(Math.round(b.x+f.x),Math.round(b.y+f.y));
 if(kind==='hearth')warmingHearth(c,time);
 else if(kind==='kitchen-hutch')bakeRack(c,w);
 else if(kind==='feast-table'){
  table(c,w,d);
  dish(c,-12,-22,12,'#a88950');dish(c,1,-23,12,'#876641');dish(c,13,-20,9,'#9d9881');
  poly(c,[[-4,-25],[0,-28],[4,-26],[5,-23],[-4,-23]],'#c79f59');
  rect(c,-2,-25,3,2,'#e9c77b');
 }else if(kind==='pantry-baskets'){
  barrel(c,-8,-1,14);barrel(c,7,0,15);autumnGourd(c,7,-18,6,1);
 }else if(kind==='rug-loom')loom(c,w);
 else if(kind==='pelt-rack')peltRack(c,w);
 else if(kind==='trade-counter'){
  table(c,w,d,23);rug(c,-12,-27,24,8,['#654a42','#87745a','#b29167','#dfb88b']);rect(c,8,-28,5,4,'#d4b98b');
 }else if(kind==='wool-trunks'||kind==='trail-cargo')cupboardTrunks(c,w);
 else if(kind==='map-crate'){
  table(c,w,d,20);mapPage(c,-15,-30,27,11);rect(c,9,-29,4,6,brass[2]);
 }else if(kind==='trail-lockers'){
  cupboard(c,w,35);
  for(const x of [-12,0,11]){rect(c,x,-27,1,15,'#b28d68');rect(c,x-2,-24,5,2,'#cca776');}
 }else if(kind==='lodge-bench')bench(c,w,d);
 c.restore();
}

export function thanksgivingInteriorSubjects(building,time){
 return building.furniture.map(item=>({
  x:building.x+item.x,y:building.y+item.y,depth:building.y+item.y,paint:c=>paintFurnishing(c,building,item,time),
 })).concat({x:building.x,y:building.y+building.front,depth:building.y+building.front,
  paint:c=>drawThanksgivingForeground(c,building)});
}

export function drawThanksgivingForeground(c,building){
 const {x,y,halfWidth,front,doorHalf}=building,lineY=y+front;
 for(const [left,right] of [[x-halfWidth,x-doorHalf],[x+doorHalf,x+halfWidth]]){
  rect(c,left,lineY-4,right-left,6,wood[1]);rect(c,left+1,lineY-4,right-left-2,1,wood[4]);
  rect(c,left,lineY+1,right-left,2,stone[1]);
 }
}

export function drawThanksgivingInterior(c,building,time=0,{furniture=true}={}){
 const {x,y,halfWidth:h,back,front,doorHalf,kind,floor,wall,material}=building;
 const room={x:x-h,y:y+back,w:h*2,h:front-back};
 rect(c,room.x-2,room.y-1,room.w+5,room.h+5,'#47392e74');
 paintInteriorMaterial(c,room,material,floor);
 const kitchen=kind==='harvest-kitchen',shop=kind==='pelt-and-rug-shop';
 const rugColors=shop?['#654957','#905e63','#c08460','#e7be87']:['#665142','#a98e64','#c3a574','#e9cc96'];
 rug(c,x-14,y-12,28,front+6,rugColors);
 const rear=y+back+4;
 for(const dx of [-h*.61,h*.58]){
  const s=x+dx;
  poly(c,[[s-11,rear],[s+12,rear],[s+30,rear+29],[s+2,rear+29]],kitchen?'#f4ca8e22':'#bdc5a51a');
  line(c,s,rear,s+13,rear+25,'#94745040');
 }
 drawInteriorFace(c,{x:x-h+2,y:rear,w:h*2-4,height:kitchen?37:41,material:material==='masonry'?'masonry':'panel',palette:wall,
  trim:[wood[0],wood[2],wood[4]]});
 for(const dx of [-h*.6,h*.58])windowLight(c,x+dx,rear-7,24,25,!kitchen);
 if(shop){
  rug(c,x-19,rear-37,38,23,['#5f453d','#956366','#ba8a62','#e0b37c']);
  line(c,x-21,rear-38,x+21,rear-38,brass[2],2);
 }else if(!kitchen){
  rect(c,x-18,rear-41,36,26,wood[1]);mapPage(c,x-15,rear-38,30,19);
 }else{
  rect(c,x-16,rear-19,32,3,wood[0]);rect(c,x-15,rear-20,30,1,wood[4]);
  for(const dx of [-8,2,10]){
   rect(c,x+dx-2,rear-27,6,6,'#af8c69');rect(c,x+dx-1,rear-28,4,2,brass[3]);
  }
 }
 for(const side of [-1,1]){
  const edge=x+side*h-(side>0?4:0);
  rect(c,edge,y+back+4,4,front-back-10,wood[2]);rect(c,edge+1,y+back+4,1,front-back-12,wood[4]);
 }
 rect(c,x-doorHalf,y+front-4,doorHalf*2,5,stone[4]);rect(c,x-doorHalf,y+front,doorHalf*2,3,stone[2]);
 if(furniture)for(const item of thanksgivingInteriorSubjects(building,time))item.paint(c);
}

import {HOLIDAY_FIELD as grounds} from './holiday-size.mjs';
const streets=[
 [[7900,5314],[7900,5250],[7897,5189],[7901,5126],[7900,5067],[7898,5019],[7902,4974],[7900,4907]],
 [[7900,5067],[7842,5075],[7782,5087],[7737,5090],[7700,5084]],
 [[7900,5067],[7978,5081],[8022,5094],[8080,5088],[8134,5097],[8198,5140]],
 [[7737,5090],[7677,5102],[7607,5165],[7550,5183]],
 [[7902,4974],[7857,4942],[7787,4923],[7731,4877],[7655,4870]],
 [[7905,4974],[7969,4935],[8061,4910],[8163,4810]],
];
const segments=streets.flatMap(points=>points.slice(1).map(([u,v],i)=>{
 const [x,y]=points[i],dx=u-x,dy=v-y;
 return {x,y,dx,dy,inverse:1/(dx*dx+dy*dy)};
}));
const textureBands=[
 ['#554a37','#665639','#776542','#81704a','#917b4f'],
 ['#665037','#775d3b','#8d6b45','#9a784f','#b88f5c'],
 ['#796347','#8f7554','#a18a62','#b59c72','#c2ad80'],
];
const dyes=textureBands.map(ramp=>ramp.map(hex=>[1,3,5].map(offset=>parseInt(hex.slice(offset,offset+2),16))));
const cap=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
function noise(x,y){
 const n=Math.imul(x+25,7032659)^Math.imul(y+347,4369939);
 return ((Math.imul(n^(n>>>12),8423819)>>>0)%713)/713;
}
function streetDistance(x,y){
 let nearest=1225;
 for(const r of segments){
  if(Math.abs(r.x-x)>145||Math.abs(r.y-y)>145)continue;
  const t=cap(((x-r.x)*r.dx+(y-r.y)*r.dy)*r.inverse,0,1);
  nearest=Math.min(nearest,(x-r.x-r.dx*t)**2+(y-r.y-r.dy*t)**2);
 }
 return Math.sqrt(nearest);
}

function bakeGround(c){
 const {width,height}=c.canvas,image=c.createImageData(width,height),out=image.data;
 for(let row=0;row<height;row++)for(let col=0;col<width;col++){
  const x=grounds.x+col*2,y=grounds.y+row*2,d=streetDistance(x,y);
  const grain=noise(col,row),mottle=noise(col>>3,row>>3);
  const margin=Math.min(col,row,width-col-1,height-row-1);
  const shape=Math.sin(x*.032+y*.031)*.53+Math.sin(y*.095-x*.08)*.22;
  const delta=d+shape*4,band=delta<17?2:delta<28?1:0;
  const n=cap(Math.round(2+shape+mottle*1.75+(grain-.5)*.63-(margin<9?1.4:0)),0,4);
  const [r,g,b]=dyes[band][n],light=grain>.964?13:grain<.039?-10:0,index=(row*width+col)*4;
  out[index]=r+light;out[index+1]=g+light;out[index+2]=b+light*.62;out[index+3]=Math.round(255*cap(margin/8,0,1));
 }
 c.putImageData(image,0,0);
 for(let i=0;i<480;i++){
  const x=4+noise(i,84)*(width-8),y=4+noise(i,96)*(height-8);
  const d=streetDistance(grounds.x+x*2,grounds.y+y*2);
  if(d<16){
   if(i%2===0)rect(c,x,y,2+i%4,1,i%3?'#c6ac7c84':'#6d604b80');
  }else{
   const group=noise(i,7);
   if(group<.36)continue;
   const color=leaves[i%leaves.length];
   rect(c,x,y,1+i%2,1,color);
   if(i%3===0){rect(c,x+1,y-1,2,1,color);rect(c,x+1,y+1,1,1,'#65543d');}
  }
 }
}

let groundRaster;
export function drawThanksgivingGround(c,bounds,time=0){
 rect(c,bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top,'#3f3832');
 if(!groundRaster){
  groundRaster=typeof OffscreenCanvas==='function'?new OffscreenCanvas(grounds.width/2,grounds.height/2):document.createElement('canvas');
  groundRaster.width=grounds.width/2;groundRaster.height=grounds.height/2;
  bakeGround(groundRaster.getContext('2d'));
 }
 c.imageSmoothingEnabled=false;
 c.drawImage(groundRaster,grounds.x,grounds.y,grounds.width,grounds.height);
 for(let i=0;i<19;i++){
  const age=(time*.23+i*.157)%1;
  const x=grounds.x+82+noise(i,41)*637+Math.sin(age*4.6+i)*10;
  const y=grounds.y+91+noise(i,82)*467+age*21;
  if(x<bounds.left-3||x>bounds.right+3||y<bounds.top-2||y>bounds.bottom+2)continue;
  rect(c,x,y,i%3===0?3:2,1,i%4===0?'#d6b17885':'#98734c63');
 }
}

export const THANKSGIVING_YARD_PROPS=Object.freeze([
 {kind:'yard-feast',x:7767,y:5109},
 {kind:'gourd-crates',x:7645,y:5102},
 {kind:'yard-barrels',x:7798,y:5057},
 {kind:'folded-rugs',x:8145,y:5106},
 {kind:'bundled-wool',x:8011,y:5112},
 {kind:'scout-stand',x:7828,y:4929},
 {kind:'kindling',x:7998,y:4890},
 {kind:'harvest-lamp',x:7872,y:5170},
 {kind:'harvest-lamp',x:7929,y:5170},
 {kind:'harvest-lamp',x:7919,y:4961},
 {kind:'harvest-lamp',x:7876,y:5063},
].map(prop=>Object.freeze({...prop,id:prop.kind+'-'+prop.x,depth:prop.y})));

export function drawThanksgivingYardProp(c,prop,time=0){
 c.save();c.translate(Math.round(prop.x),Math.round(prop.y));
 castShadow(c,3,0,26,6);
 if(prop.kind==='yard-feast'){
  table(c,45,17,19);
  dish(c,-14,-23,12,'#996e43');dish(c,-1,-22,13,'#8d8955');dish(c,13,-23,11,'#bd8e55');
  autumnGourd(c,17,2,7,1);
 }else if(prop.kind==='gourd-crates'){
  cupboardTrunks(c,35);autumnGourd(c,-10,-17,8);autumnGourd(c,9,-21,7,1);autumnGourd(c,17,0,5);
 }else if(prop.kind==='yard-barrels'){
  barrel(c,-11,1,17);barrel(c,9,1,14);autumnGourd(c,10,-16,5,1);
 }else if(prop.kind==='folded-rugs'){
  bench(c,39,10);
  rug(c,-17,-15,33,12,['#594844','#8e5966','#bf875e','#deb586']);
  rug(c,-15,-20,28,6,['#564c3d','#697854','#a28e5f','#d6af74']);
 }else if(prop.kind==='bundled-wool'){
  cupboardTrunks(c,31);
  for(const [x,y] of [[-8,-18],[1,-20],[8,-17]]){
   arch(c,x,y,13,8,wood[2]);arch(c,x,y-1,10,6,'#c5a48a');
   rect(c,x,y-7,1,7,wood[3]);
  }
 }else if(prop.kind==='scout-stand'){
  timberPost(c,-3,-36,36,7);
  sign(c,7,-31,'TRAILS','#697059');
  seamMapHook(c,time);
 }else if(prop.kind==='kindling'){
  for(const [x,y] of [[-12,0],[-4,-4],[4,-1],[12,-2],[3,-8]]){
   line(c,x,y,x+13,y-5,wood[1],5);line(c,x,y-1,x+11,y-5,wood[3],2);rect(c,x-2,y-1,3,3,wood[5]);
  }
 }else if(prop.kind==='harvest-lamp'){
  timberPost(c,-2,-37,37,6);
  rect(c,-5,-4,12,5,stone[2]);rect(c,-4,-4,10,1,stone[4]);
  line(c,0,-37,10,-37,stone[3],2);
  lantern(c,9,-26,time,prop.x);
 }
 c.restore();
}

function seamMapHook(c,time){
 line(c,-5,-21,-12,-21,stone[4]);
 rect(c,-14,-21,5,2,wood[3]);
 lantern(c,-12,-12,time,4);
}
