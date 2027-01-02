import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

const wood=['#342731','#4a353b','#67484a','#89604f','#b38464','#d2a376'];
const stone=['#342e3e','#494052','#655868','#827380','#a18d92'];
const iron=['#2b2934','#433844','#6c5961','#94797c'];
const fire=['#815153','#ad6551','#d18a58','#e6a464','#f5c27e','#ffe3ad'];
const roofStyles={
 workshop:['#302838','#49354b','#5d4358','#775467','#9a6a7a'],
 bakery:['#352831','#563545','#754253','#975a5d','#ba7d70'],
 chapel:['#282637','#40334b','#53435d','#6e5572','#936f87'],
};
const rect=(c,x,y,w,h,color)=>{
 c.fillStyle=color;
 c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
};
const poly=(c,points,color)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const seam=(c,[x,y],[a,b],color,w=1)=>pixelLine(c,{x:x+.5,y:y+.5},{x:a+.5,y:b+.5},color,w);
const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const ink=wood[0];

function contact(c,x,y,width,height=9){
 poly(c,[[x-width,y-height*.25],[x-width*.69,y-height],[x+width*.45,y-height],
  [x+width*.96,y-height*.37],[x+width,y+height*.24],[x+width*.65,y+height*.75],
  [x-width*.47,y+height],[x-width*.88,y+height*.5]],'#211a2c59');
}

function masonry(c,left,top,right,bottom,colors=stone){
 const [ink,shadow,base,lit]=colors;
 rect(c,left,top,right-left,bottom-top,base);
 for(let y=top+6,row=0;y<bottom-1;y+=6,row++){
  rect(c,left,y,right-left,1,shadow);
  for(let x=left+4+row%2*7,column=0;x<right-2;x+=13,column++){
   rect(c,x,y-5,1,5,column%3?shadow:ink);
   if((column+row)%4<2)rect(c,x+1,y-4,Math.min(right-x-1,3+(column+row)%5),1,lit);
  }
 }
}

function beam(c,x,y,h,w=5){
 rect(c,x,y,w,h,wood[0]);
 rect(c,x+1,y,w-2,h-1,wood[2]);
 rect(c,x+1,y,1,h-3,wood[4]);
}

function roofPlane(c,points,palette){
 const [base,dark,lit]=palette;
 poly(c,points,base);
 const min=Math.ceil(Math.min(...points.map(point=>point[1])));
 const max=Math.floor(Math.max(...points.map(point=>point[1])));
 for(let y=min+4,row=0;y<max-1;y+=5,row++){
  const crossings=[];
  for(let i=0;i<points.length;i++){
   const [x0,y0]=points[i],[x1,y1]=points[(i+1)%points.length];
   if((y0<=y&&y1>y)||(y1<=y&&y0>y))crossings.push(x0+(x1-x0)*(y-y0)/(y1-y0));
  }
  if(crossings.length!==2)continue;
  const l=Math.ceil(Math.min(...crossings))+2,r=Math.floor(Math.max(...crossings))-2;
  for(let x=l+(row%2)*4,i=0;x+2<r;x+=9,i++){
   const w=Math.min(r-x,8);
   rect(c,x,y,w,1,dark);
   rect(c,x,y-2,1,2,dark);
   if((i+row)%4===0)rect(c,x+2,y-1,Math.min(w-1,4),1,lit);
  }
 }
}

function gable(c,shape,palette){
 const [left,peak,ridge,back,right]=shape,[ink,dim,mid,base,highlight]=palette;
 poly(c,[[left[0]-2,left[1]+5],peak,ridge,back,[right[0]+2,right[1]+5]],ink);
 roofPlane(c,[left,peak,ridge,right],[mid,dim,base]);
 roofPlane(c,[ridge,back,right],[dim,ink,mid]);
 const lineRidge=mix(peak,ridge,.68);
 seam(c,left,peak,base,3);
 seam(c,mix(left,peak,.07),mix(left,peak,.81),highlight);
 seam(c,peak,lineRidge,highlight,2);
 seam(c,ridge,right,base,2);
 seam(c,[left[0]+1,left[1]+4],[right[0],right[1]+4],ink,3);
 seam(c,[left[0]+6,left[1]+2],mix(left,right,.59),base);
}

function arch(c,x,foot,width,height,color,pointed=false){
 const r=width/2;
 poly(c,[[x-r,foot],[x-r,foot-height*.59],[x-r*.68,foot-height*.83],
  [x-(pointed?0:r*.28),foot-height],[x+(pointed?0:r*.28),foot-height],
  [x+r*.68,foot-height*.83],[x+r,foot-height*.59],[x+r,foot]],color);
}

function window(c,x,y,w,h,pointed=false,tone='warm'){
 const color=tone==='warm'?[fire[1],fire[3],fire[5]]:['#665369','#947696','#d1a3ba'];
 arch(c,x,y,w+6,h+5,ink,pointed);
 arch(c,x,y-1,w+2,h+1,wood[4],pointed);
 arch(c,x,y-2,w-2,h-3,color[0],pointed);
 arch(c,x-1,y-4,w-6,h-6,color[1],pointed);
 rect(c,x-w*.32,y-h*.47,2,h*.34,color[2]);
 rect(c,x,y-h+4,1,h-5,wood[1]);
 rect(c,x-w*.4,y-h*.43,w*.8,2,wood[2]);
 rect(c,x-w*.5-4,y,w+8,3,stone[2]);
 rect(c,x-w*.5-3,y,w+4,1,wood[4]);
}

function doorway(c,x,y,r,h,lit=wood[4],pointed=false){
 arch(c,x,y,r*2+6,h+4,ink,pointed);
 arch(c,x,y,r*2+2,h,lit,pointed);
 arch(c,x,y-1,r*2-4,h-4,'#272430',pointed);
 rect(c,x+r-4,y-h*.63,2,h*.61,wood[2]);
 rect(c,x-r-2,y,r*2+5,3,stone[4]);
 rect(c,x-r-4,y+3,r*2+8,3,stone[2]);
}

function lantern(c,x,y,time,seed=0,style='amber'){
 const bright=Math.sin(time*7+seed)+Math.sin(time*12.8+seed*11)>.25;
 const glass=style==='violet'?'#b47b9f':fire[2],flame=style==='violet'?'#ecccde':bright?fire[5]:fire[4];
 seam(c,[x-2,y-7],[x,y-10],iron[2]);seam(c,[x,y-10],[x+2,y-7],iron[2]);
 poly(c,[[x-5,y-5],[x,y-8],[x+5,y-5],[x+4,y+4],[x-4,y+4]],ink);
 rect(c,x-3,y-4,7,7,glass);
 rect(c,x-2,y-3,4,4,flame);
 rect(c,x+2,y-5,1,9,wood[2]);
 rect(c,x-5,y+3,10,2,wood[1]);
}

function pumpkin(c,x,y,r,lit=true){
 poly(c,[[x-r,y-2],[x-r+1,y-r*.48],[x-r*.56,y-r*.69],[x+r*.56,y-r*.74],
  [x+r-1,y-r*.52],[x+r,y-1],[x+r*.61,y+2],[x-r*.6,y+2]],'#583a41');
 poly(c,[[x-r+1,y-2],[x-r+2,y-r*.48],[x-r*.45,y-r*.62],[x+r*.54,y-r*.63],
  [x+r-1,y-r*.39],[x+r-2,y-1],[x+r*.59,y+1],[x-r*.58,y+1]],fire[1]);
 poly(c,[[x-r*.66,y-2],[x-r*.4,y-r*.53],[x+r*.08,y-r*.58],[x+r*.43,y-r*.4],
  [x+r*.2,y],[x-r*.23,y+1]],fire[2]);
 rect(c,x-1,y-r*.65-2,2,3,'#807660');
 rect(c,x-r*.39,y-r*.36,2,2,lit?fire[5]:ink);
 rect(c,x+r*.14,y-r*.37,2,2,lit?fire[5]:ink);
 rect(c,x-r*.34,y-1,r*.65,1,lit?fire[4]:ink);
}

function plankWall(c,left,right,top,bottom,color){
 rect(c,left,top,right-left,bottom-top,color);
 for(let y=top+4,i=0;y<bottom-2;y+=5,i++){
  rect(c,left,y,right-left,1,wood[1]);
  rect(c,left+(i*11)%33+3,y+1,Math.min(right-left-35,15+i%8),1,wood[3]);
 }
}

function chimney(c,x,y,w,h){
 poly(c,[[x-1,y],[x+w+6,y-4],[x+w+5,y+h-5],[x+w,y+h],[x-1,y+h]],stone[0]);
 masonry(c,x,y,x+w,y+h,[stone[1],stone[2],stone[3],stone[4]]);
 rect(c,x-3,y-3,w+10,4,stone[1]);
 rect(c,x-3,y-3,w+10,1,stone[4]);
}

function workshop(c){
 contact(c,4,21,64,12);
 poly(c,[[-49,-34],[48,-36],[61,-44],[60,12],[49,27],[-49,27]],wood[0]);
 plankWall(c,-47,48,-34,25,wood[2]);
 poly(c,[[48,-35],[59,-41],[58,14],[48,25]],wood[1]);
 masonry(c,-49,18,49,27,stone);
 for(const x of [-47,-14,12,44])beam(c,x,-30,49);
 window(c,-29,10,20,28);
 window(c,31,9,18,26);
 doorway(c,-1,26,13,34);
 gable(c,[[-54,-28],[-34,-72],[-4,-80],[43,-64],[56,-39]],roofStyles.workshop);
 chimney(c,33,-80,15,42);
 const forgeRim='#92685f';
 rect(c,-54,9,17,11,stone[0]);rect(c,-53,9,15,5,forgeRim);
 rect(c,-52,10,7,2,stone[4]);
 for(const x of [-41,17]){
  seam(c,[x,-25],[x,-11],iron[1]);
  seam(c,[x,-24],[x+7,-24],iron[2],2);
 }
 rect(c,-18,-19,36,12,ink);rect(c,-17,-18,34,10,wood[4]);rect(c,-15,-16,30,6,wood[2]);
 poly(c,[[-3,-10],[-5,-13],[-2,-16],[0,-17],[1,-15],[3,-14],[4,-11]],fire[3]);
 rect(c,-1,-14,2,3,fire[5]);
 const awning=[[-59,-15],[-52,-28],[-22,-32],[-16,-18]];
 roofPlane(c,awning,['#6b4b60','#48334c','#996d77']);
 seam(c,[-59,-15],[-16,-18],wood[0],4);
 seam(c,[-57,-16],[-19,-19],wood[4]);
 for(const x of [-54,-24])beam(c,x,-14,33,4);
 rect(c,-51,14,27,6,wood[1]);rect(c,-53,13,31,2,wood[4]);
}

function bakery(c){
 contact(c,5,23,65,12);
 poly(c,[[-49,-30],[48,-30],[59,-39],[59,14],[49,28],[-49,28]],ink);
 masonry(c,-48,-31,48,26,['#55323c','#81544f','#a27061','#c39173']);
 poly(c,[[48,-30],[58,-37],[58,15],[48,25]],'#67434a');
 masonry(c,-49,18,49,28,stone);
 for(const x of [-48,-17,14,44])beam(c,x,-27,52);
 window(c,-32,13,22,27);
 window(c,29,12,20,24);
 doorway(c,-1,26,13,35);
 gable(c,[[-57,-32],[-20,-74],[13,-71],[49,-62],[58,-31]],roofStyles.bakery);
 chimney(c,-45,-77,13,36);
 const valance=[[-45,-26],[-36,-39],[35,-39],[49,-27],[45,-20],[-46,-20]];
 poly(c,valance,'#593c49');
 for(let i=0;i<10;i++){
  const a=-44+i*9,b=-36+i*7.5;
  poly(c,[[a,-27],[b,-38],[b+7,-38],[a+8,-27],[a+7,-22],[a+1,-22]],i%2?'#865868':'#c1957e');
  rect(c,a+1,-26,7,1,i%2?'#ae7281':'#dab194');
 }
 seam(c,[-43,-28],[45,-28],'#e4b091');
 rect(c,-26,-48,43,12,ink);rect(c,-25,-47,41,10,'#bf8a68');
 poly(c,[[-11,-44],[-9,-47],[-5,-47],[-2,-44],[-3,-40],[-8,-39],[-11,-42]],'#dcba90');
 poly(c,[[-8,-46],[-11,-43],[-9,-40],[-6,-40],[-7,-42],[-6,-44]],'#f4d8ab');
 rect(c,1,-44,12,2,'#714d46');rect(c,1,-42,7,1,'#996a55');
 arch(c,-31,12,26,26,stone[1],true);
 arch(c,-31,10,21,22,fire[1],true);
 arch(c,-31,9,17,19,fire[3],true);
 rect(c,-39,2,17,2,wood[2]);rect(c,-39,7,17,2,wood[2]);rect(c,-31,-8,1,17,wood[1]);
 for(const [x,y] of [[-37,4],[-33,0],[-28,4],[-25,1]]){
  rect(c,x,y,3,2,fire[4]);rect(c,x+1,y-1,2,1,fire[5]);
 }
 rect(c,-46,12,31,4,stone[4]);rect(c,-48,16,33,3,stone[2]);
 window(c,14,-46,13,18,true);
}

function chapel(c){
 contact(c,7,21,73,13);
 poly(c,[[-57,-43],[57,-45],[70,-55],[70,16],[59,26],[-57,26]],stone[0]);
 masonry(c,-56,-41,58,24,stone);
 poly(c,[[58,-42],[69,-53],[69,15],[58,23]],stone[1]);
 for(const x of [-53,-29,28,52]){
  rect(c,x,-31,5,51,stone[1]);rect(c,x,-31,2,49,stone[4]);
  rect(c,x-2,17,9,7,stone[2]);
 }
 window(c,-42,8,16,35,true,'violet');
 window(c,40,8,16,35,true,'violet');
 gable(c,[[-63,-41],[-28,-82],[7,-88],[51,-78],[66,-46]],roofStyles.chapel);
 const tower=[[-23,-44],[-21,-85],[18,-86],[21,-44]];
 poly(c,tower,stone[1]);
 masonry(c,-19,-84,19,-45,[stone[0],stone[2],stone[3],stone[4]]);
 rect(c,-20,-52,40,4,stone[4]);
 poly(c,[[-24,-81],[-21,-90],[-13,-96],[-7,-111],[-1,-129],[7,-105],[15,-94],[23,-86],[24,-82]],
  roofStyles.chapel[0]);
 poly(c,[[-21,-84],[-16,-93],[-10,-101],[-1,-123],[3,-103],[4,-87]],roofStyles.chapel[3]);
 poly(c,[[4,-87],[3,-103],[-1,-123],[12,-96],[20,-84]],roofStyles.chapel[2]);
 seam(c,[-20,-86],[-1,-121],roofStyles.chapel[4],2);
 rect(c,-2,-136,3,11,iron[1]);rect(c,-5,-131,9,2,iron[1]);rect(c,-2,-136,1,3,stone[4]);
 arch(c,0,-52,24,32,stone[0],true);arch(c,0,-53,20,29,'#262533',true);
 rect(c,-11,-54,23,3,stone[4]);
 const roseY=-35;
 arch(c,0,roseY+11,26,24,stone[1],true);
 poly(c,[[-2,roseY-9],[3,roseY-9],[4,roseY-5],[7,roseY-5],[8,roseY-1],
  [6,roseY+2],[3,roseY+2],[2,roseY+5],[-3,roseY+5],[-4,roseY+2],[-7,roseY+2],
  [-8,roseY-2],[-6,roseY-5],[-3,roseY-5]],stone[4]);
 for(const [x,y] of [[-4,roseY-2],[3,roseY-2],[0,roseY-6],[0,roseY+2]]){
  rect(c,x-1,y-1,3,3,'#a77171');rect(c,x,y,1,2,fire[3]);
 }
 doorway(c,0,26,14,46,stone[4],true);
 rect(c,-24,25,49,4,stone[2]);rect(c,-24,25,48,1,stone[4]);
 rect(c,-19,30,39,2,stone[3]);rect(c,-22,32,46,2,stone[2]);
 rect(c,-25,34,51,2,stone[3]);
}

function chimneySmoke(c,x,y,time,seed){
 for(let i=0;i<4;i++){
  const life=(time*.46+i*.247+seed)%1,dy=y-life*17;
  const dx=x+life*11+Math.sin(time*2+i)*1.5;
  const color=life<.38?'#a78a905e':life<.7?'#987c8140':'#a0828a28';
  rect(c,dx-i*.5,dy,3+Math.floor(life*4),2,color);
  rect(c,dx+1-i*.5,dy-1,2+Math.floor(life*2),1,color);
 }
}

const plans={
 'lantern-workshop':{paint:workshop,width:96,height:52,top:89,cues:[[-48,1,2],[-31,-5,6],[24,-12,3]],smoke:[43,-84,.11]},
 'mooncake-bakery':{paint:bakery,width:96,height:52,top:87,cues:[[-11,-8,5],[19,-8,6]],smoke:[-39,-80,.24]},
 'bell-chapel':{paint:chapel,width:118,height:54,top:142,cues:[[-24,-11,7],[24,-11,10]],bell:true},
};
const caches=new Map();

function facade(c,plan){
 let sprite=caches.get(plan);
 if(!sprite&&typeof OffscreenCanvas==='function'){
  sprite=new OffscreenCanvas(160,plan.top+37);
  const pen=sprite.getContext('2d');pen.translate(78,plan.top);plan.paint(pen);
  caches.set(plan,sprite);
 }
 if(sprite){
  c.imageSmoothingEnabled=false;
  c.drawImage(sprite,-78,-plan.top);
 }else plan.paint(c);
}

export function drawHalloweenStructure(c,building,time=0){
 const plan=plans[building.kind];
 if(!plan)return false;
 c.save();
 c.translate(Math.round(building.x),Math.round(building.y));
 c.scale((building.w??plan.width)/plan.width,(building.h??plan.height)/plan.height);
 facade(c,plan);
 for(const [x,y,seed] of plan.cues)lantern(c,x,y,time,seed,plan.bell?'violet':'amber');
 if(plan.smoke){
  const [x,y,seed]=plan.smoke;
  chimneySmoke(c,x,y,time,seed);
 }
 if(plan.bell){
  const swing=Math.round(Math.sin(time*1.5));
  seam(c,[0,-75],[swing,-69],iron[3],2);
  poly(c,[[swing-4,-69],[swing+4,-69],[swing+6,-60],[swing+8,-57],[swing-8,-57],[swing-6,-60]],'#a47860');
  poly(c,[[swing-3,-68],[swing-1,-68],[swing-1,-59],[swing-5,-58]],'#d3a375');
  rect(c,swing-1,-57,3,3,'#b18564');
 }
 c.restore();
 return true;
}

function engravedRedwood(c){
 const glyphs={
  R:['110','101','110','101','101'],E:['111','100','110','100','111'],
  D:['110','101','101','101','110'],W:['101','101','101','111','101'],
  O:['111','101','101','101','111'],
 };
 poly(c,[[-25,-72],[-21,-76],[21,-76],[25,-72],[24,-62],[-23,-62]],ink);
 poly(c,[[-23,-72],[-20,-74],[20,-74],[23,-71],[22,-64],[-21,-64]],wood[3]);
 rect(c,-21,-73,41,1,wood[5]);
 for(const [i,letter] of [...'REDWOOD'].entries()){
  for(const [row,pattern] of glyphs[letter].entries()){
   for(let n=0;n<3;n++)if(pattern[n]==='1')rect(c,-13+i*4+n,-71+row,1,1,fire[5]);
  }
 }
 for(const x of [-19,18])rect(c,x,-69,2,2,fire[4]);
}

let archLayer;
export function drawHalloweenReturnArch(c,portal,time=0,party=[]){
 const covered=p=>p.y<=portal.y-58&&p.y>portal.y-89&&Math.abs(p.x-portal.x)<47;
 if(!party.some(covered)){paintReturnArch(c,portal,time);return;}
 // Composite as one silhouette so the masonry seams never show through the sign.
 archLayer??=new OffscreenCanvas(128,112);
 const ink=archLayer.getContext('2d');
 ink.clearRect(0,0,128,112);
 paintReturnArch(ink,{x:64,y:90},time);
 ink.save();ink.globalCompositeOperation='destination-out';
 for(const p of party){
  const behind=portal.y-p.y;
  if(!covered(p))continue;
  const x=64+p.x-portal.x,y=90-behind-6;
  const opening=ink.createRadialGradient(x,y,7,x,y,22);
  opening.addColorStop(0,'rgba(0,0,0,.86)');opening.addColorStop(1,'transparent');
  ink.fillStyle=opening;ink.fillRect(x-22,y-22,44,44);
 }
 ink.restore();
 c.save();c.imageSmoothingEnabled=false;
 c.drawImage(archLayer,Math.round(portal.x)-64,Math.round(portal.y)-90);c.restore();
}

function paintReturnArch(c,portal,time){
 c.save();c.translate(Math.round(portal.x),Math.round(portal.y));
 contact(c,0,7,43,10);
 poly(c,[[-29,1],[-20,-6],[20,-6],[31,5],[22,13],[-20,13]],'#926b8775');
 poly(c,[[-41,5],[-46,-13],[-43,-38],[-36,-54],[-23,-67],[-7,-70],
  [5,-69],[16,-71],[32,-62],[43,-43],[47,-18],[43,1],[34,9],[-28,10]],'#593647');
 poly(c,[[-39,3],[-44,-13],[-40,-38],[-33,-53],[-22,-63],[-9,-66],[-3,-64],
  [-18,-54],[-27,-39],[-33,-18],[-31,4]],'#af664f');
 poly(c,[[-29,6],[-31,-19],[-24,-44],[-16,-58],[-6,-66],[6,-66],[18,-60],[26,-42],
  [31,-16],[30,6]],'#c57a56');
 poly(c,[[9,-65],[18,-68],[30,-59],[40,-42],[45,-18],[41,1],[34,7],[30,3],[32,-19],[26,-45]],'#995646');
 seam(c,[-38,-18],[-35,-39],fire[3],2);
 seam(c,[-35,-40],[-27,-55],fire[3],2);
 seam(c,[-27,-56],[-18,-62],fire[4],2);
 seam(c,[-26,-34],[-21,-47],fire[4]);
 seam(c,[-21,-47],[-13,-59],fire[3]);
 seam(c,[31,-57],[38,-44],fire[1]);
 seam(c,[40,-36],[43,-20],fire[2],2);
 poly(c,[[-10,-63],[-8,-77],[-5,-82],[6,-82],[1,-75],[3,-67]],'#564b49');
 poly(c,[[-8,-65],[-6,-76],[-3,-80],[2,-80],[-2,-74],[-1,-65]],'#8e7b60');
 arch(c,0,7,53,60,'#623f4f',true);
 arch(c,0,5,45,54,'#b68d9d',true);
 arch(c,0,4,41,50,'#76627f',true);
 arch(c,0,3,36,46,'#3f3e55',true);
 poly(c,[[-17,-14],[-11,-23],[-6,-21],[0,-26],[6,-22],[11,-19],[17,-21],[18,2],[-18,3]],'#55566a');
 for(const [x,y] of [[-11,-26],[12,-31],[4,-19],[-4,-17]]){
  poly(c,[[x,y],[x+5,y+11],[x+3,y+11],[x+6,y+17],[x+2,y+17],[x+2,2],
   [x-1,2],[x-1,y+17],[x-5,y+17],[x-3,y+10],[x-5,y+10]],'#505d57');
 }
 poly(c,[[0,-16],[5,-16],[7,-11],[2,-9],[2,-6],[8,-3],[11,2],[-9,2],[-4,-3],[0,-6],[-2,-12]],'#b69a8b');
 rect(c,-23,5,47,4,stone[4]);rect(c,-26,9,53,3,stone[2]);
 rect(c,-17,5,35,2,'#e5bccb');
 for(const s of [-1,1]){
  poly(c,[[s*17,-54],[s*30,-60],[s*32,-46]],'#78454d');
  poly(c,[[s*19,-54],[s*29,-58],[s*31,-48]],fire[4]);
  seam(c,[s*22,-53],[s*29,-49],fire[5],2);
  poly(c,[[s*16,-40],[s*22,-41],[s*27,-34],[s*25,-29],[s*20,-34],[s*16,-33]],'#ffe2a1');
  seam(c,[s*26,-27],[s*24,4],fire[3],2);
  seam(c,[s*24,-21],[s*22,1],fire[4]);
  const y=-10;
  lantern(c,s*33,y,time,4*s,'amber');
  seam(c,[s*42,8],[s*49,-11],'#6e6554',2);
  seam(c,[s*49,-11],[s*53,-22],'#81745c');
  for(const [dx,dy,r] of [[44,4,5],[48,0,4],[51,-9,3],[52,-17,4]]){
   poly(c,[[s*(dx-r),dy],[s*dx,dy-r],[s*(dx+r),dy-1],[s*(dx+r-2),dy+3]],fire[1]);
   seam(c,[s*(dx-r+1),dy],[s*(dx+r-1),dy],'#d2855a');
  }
 }
 poly(c,[[-12,-42],[-8,-47],[-2,-42],[0,-49],[4,-43],[11,-46],[16,-42],[14,-37],
  [9,-41],[4,-36],[1,-41],[-3,-37],[-8,-42],[-14,-36]],fire[4]);
 seam(c,[-12,-40],[-9,-43],fire[5]);seam(c,[-8,-43],[-3,-38],fire[5]);
 seam(c,[0,-45],[4,-40],fire[5]);seam(c,[9,-43],[14,-38],fire[5]);
 const glow=Math.sin(time*3.2)*.11+.68;
 c.save();c.globalAlpha=glow;
 poly(c,[[-4,-23],[0,-31],[4,-20],[3,-7],[6,4],[-5,4],[-2,-7]],'#9677ae69');
 seam(c,[0,-26],[1,-13],'#bed3e2');seam(c,[1,-13],[0,1],'#a7e0cb',2);
 rect(c,-5,3,12,2,'#c8ead1');
 c.restore();
 for(let i=0;i<9;i++){
  const age=(time*.51+i*.157)%1, x=(i%2?1:-1)*(16+Math.sin(i+age*4)*4);
  rect(c,x,2-age*39,age>.5?1:2,age>.59?1:2,i%3?'#dcc2de':'#ffe0a6');
 }
 engravedRedwood(c);
 c.restore();
}

export const HALLOWEEN_SCENERY=Object.freeze([
 {id:'workshop-lanterns',kind:'lantern-rack',x:7667,y:5077},
 {id:'workshop-crates',kind:'forge-crates',x:7721,y:5092},
 {id:'west-pumpkin-stack',kind:'pumpkins',x:7574,y:5098},
 {id:'bakery-orders',kind:'pastry-cart',x:8125,y:5068},
 {id:'bakery-cauldron',kind:'oven-cauldron',x:8051,y:5097},
 {id:'east-pumpkin-stack',kind:'pumpkins',x:8172,y:5102},
 {id:'chapel-shrine',kind:'candle-shrine',x:7850,y:4909},
 {id:'chapel-iron',kind:'chapel-fence',x:7963,y:4904},
 {id:'village-waypost',kind:'waypost',x:7872,y:5162},
].map(fixture=>Object.freeze({...fixture,depth:fixture.y})));

function lanternRack(c,time){
 for(const x of [-22,19]){
  beam(c,x,-30,33);
  rect(c,x-1,1,8,3,stone[2]);
 }
 seam(c,[-23,-29],[25,-29],wood[1],4);
 seam(c,[-22,-30],[23,-30],wood[4]);
 for(const [i,x] of [-16,-2,13].entries()){
  seam(c,[x,-27],[x,-20+i%2*2],iron[2]);
  lantern(c,x,-12+i%2*2,time,i*3,i===1?'violet':'amber');
 }
 rect(c,-22,0,46,2,wood[2]);
}

function crate(c,x,y,w,h){
 poly(c,[[x,y],[x+4,y-4],[x+w+4,y-4],[x+w+4,y+h-3],[x+w,y+h],[x,y+h]],ink);
 rect(c,x+1,y,w-2,h-1,wood[3]);
 rect(c,x+1,y,w-2,1,wood[5]);
 rect(c,x+3,y-3,w,3,wood[4]);
 rect(c,x+2,y+1,2,h-2,wood[2]);rect(c,x+w-4,y+1,2,h-2,wood[2]);
 seam(c,[x+4,y+1],[x+w-5,y+h-2],wood[4],2);
}

function pastryCart(c){
 beam(c,-22,-24,27);beam(c,19,-24,27);
 for(const x of [-16,14]){
  arch(c,x,6,13,13,iron[0]);arch(c,x,4,9,10,wood[3]);rect(c,x-1,0,3,3,wood[2]);
 }
 rect(c,-24,-15,49,12,wood[1]);rect(c,-22,-14,45,8,wood[3]);
 rect(c,-25,-16,52,3,wood[4]);
 for(const [x,r] of [[-20,5],[-7,4],[4,4],[16,5]]){
  poly(c,[[x-r,-17],[x-r,-20],[x-2,-23],[x+2,-23],[x+r,-19],[x+r,-17]],'#81534b');
  rect(c,x-r+2,-20,r*2-3,2,'#daa36d');
  rect(c,x-1,-22,2,2,'#f4bf86');
 }
}

function cauldron(c,time){
 poly(c,[[-16,-16],[15,-16],[18,-11],[14,1],[7,5],[-7,5],[-14,2],[-18,-10]],iron[0]);
 poly(c,[[-15,-14],[13,-15],[14,-9],[11,0],[6,3],[-7,3],[-12,-1],[-15,-9]],iron[2]);
 poly(c,[[-16,-16],[-10,-20],[10,-20],[16,-16],[12,-13],[-12,-13]],iron[3]);
 poly(c,[[-14,-16],[-8,-18],[8,-18],[13,-16],[8,-15],[-8,-15]],'#8d6472');
 rect(c,-9,-17,9,1,'#c58284');
 rect(c,-18,-10,5,3,iron[1]);rect(c,14,-10,5,3,iron[1]);
 chimneySmoke(c,-2,-22,time,0);
}

function shrine(c,time){
 masonry(c,-19,-12,20,4);
 rect(c,-21,-4,42,4,stone[1]);rect(c,-21,-4,42,1,stone[3]);
 arch(c,0,-8,22,21,stone[1],true);
 arch(c,0,-10,17,17,'#67596d',true);
 seam(c,[0,-23],[0,-15],stone[4]);seam(c,[-3,-20],[3,-20],stone[4]);
 for(const [i,x,y] of [[1,-13,-9],[2,12,-10],[4,4,-7],[6,-5,-8]]){
  const h=i%3+3;
  rect(c,x,y-h,2,h,'#ecd2aa');rect(c,x,y-h-2,1,2,Math.sin(time*6+i)>.1?'#fff0c6':fire[3]);
 }
}

function fence(c){
 for(const x of [-23,23]){
  masonry(c,x-3,-27,x+4,3);
  poly(c,[[x-5,-26],[x,-31],[x+5,-27],[x+4,-23],[x-4,-23]],stone[2]);
  rect(c,x-4,-27,6,1,stone[4]);
 }
 for(const x of [-17,-11,-5,1,7,13,19]){
  rect(c,x,-21,2,22,iron[0]);rect(c,x,-20,1,10,iron[2]);
  poly(c,[[x-1,-20],[x+1,-25],[x+3,-20]],iron[2]);
 }
 rect(c,-20,-17,42,2,iron[1]);rect(c,-20,-4,42,2,iron[1]);
}

function waypost(c,time){
 beam(c,-2,-27,30,6);
 poly(c,[[-16,-22],[8,-22],[17,-18],[9,-13],[-16,-13]],wood[0]);
 poly(c,[[-14,-21],[8,-21],[14,-18],[7,-15],[-14,-15]],wood[4]);
 rect(c,-11,-20,19,1,wood[5]);rect(c,-7,-18,2,2,wood[2]);
 seam(c,[-2,-27],[-13,-27],iron[2]);seam(c,[-13,-27],[-13,-24],iron[2]);
 lantern(c,-13,-17,time,2);
}

function squareBeacon(c,time){
 const step=(x,y,w,h,color)=>poly(c,[
  [x-w,y],[x-w*.69,y-h],[x+w*.61,y-h],[x+w,y-1],
  [x+w*.67,y+h],[x-w*.63,y+h],
 ],color);
 step(1,2,32,11,stone[0]);
 step(0,-2,30,9,stone[2]);
 step(0,-5,28,8,stone[3]);
 step(0,-9,21,7,stone[1]);
 step(0,-12,20,5,stone[4]);
 step(0,-14,17,4,stone[2]);
 masonry(c,-9,-28,10,-15);
 rect(c,-12,-17,25,3,stone[3]);rect(c,-10,-27,22,3,stone[4]);
 beam(c,-2,-44,21);
 lantern(c,0,-43,time,6);
 pumpkin(c,-16,-4,6);pumpkin(c,18,-4,7);pumpkin(c,12,-8,5,false);
}

function batwoodLantern(c,time){
 masonry(c,-8,-20,9,3);
 poly(c,[[-9,-20],[-6,-24],[8,-24],[11,-21],[9,-18],[-9,-18]],stone[3]);
 seam(c,[-7,-20],[6,-20],stone[4]);
 beam(c,-2,-45,22);
 seam(c,[-1,-44],[8,-44],iron[1],2);seam(c,[7,-43],[7,-39],iron[2]);
 lantern(c,7,-34,time,11);
 rect(c,-6,-5,3,2,'#aa6550');rect(c,6,1,4,2,'#b47b57');
}

const fixturePainters={
 'lantern-rack':lanternRack,
 'forge-crates':c=>{crate(c,-17,-10,16,11);crate(c,-4,-19,19,18);},
 pumpkins:c=>{pumpkin(c,-10,4,9);pumpkin(c,9,2,11);pumpkin(c,0,-7,8,false);},
 'pastry-cart':pastryCart,
 'oven-cauldron':cauldron,
 'candle-shrine':shrine,
 'chapel-fence':fence,
 'square-beacon':squareBeacon,
 'batwood-lantern':batwoodLantern,
 waypost,
};

export function drawHalloweenFixture(c,fixture,time=0){
 const paint=fixturePainters[fixture.kind];
 if(!paint)return false;
 c.save();c.translate(Math.round(fixture.x),Math.round(fixture.y));
 contact(c,2,2,fixture.kind==='pastry-cart'||fixture.kind==='lantern-rack'?30:24,6);
 paint(c,time);
 c.restore();
 return true;
}
