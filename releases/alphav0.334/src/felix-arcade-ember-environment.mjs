// Original side-scrolling native 384 × 216 scenery. World-space repeating
// silhouettes, distinct materials and stepped pixel cluster shading; no filters.
import {drawArcadeTile} from './felix-arcade-sprite-art.mjs';
const W=384,H=216;
const nativeSceneArt={};let nativeSceneLoading=null;
// Reuse the authored Wildbound Mossroot parallax layers at their declared
// native logical grid. The library's source PNGs are larger; reduce once,
// with nearest sampling, rather than scale or smooth every render.
export function loadEmberBackdropArt(){
 if(nativeSceneLoading)return nativeSceneLoading;if(typeof Image==='undefined')return Promise.resolve();
 nativeSceneLoading=Promise.all(['far-valley','ruin-aqueduct','mid-forest','near-canopy'].map(id=>new Promise(resolve=>{
 const im=new Image();im.onload=()=>{try{
 const cv=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(512,256):document.createElement('canvas');cv.width=512;cv.height=256;const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(im,0,0,512,256);
 // Deliberate side-scrolling dusk palette adaptation: retain original pixel
 // clusters, alpha and value order while leaving the foreground readable.
 const data=c.getImageData(0,0,512,256),a=data.data;
 for(let i=0;i<a.length;i+=4){if(!a[i+3])continue;const [r,g,b]=[a[i],a[i+1],a[i+2]];a[i]=Math.round(r*.63+9);a[i+1]=Math.round(g*.73+8);a[i+2]=Math.round(b*.76+10);}
 c.putImageData(data,0,0);nativeSceneArt[id]=cv;
 }catch{}resolve();};im.onerror=()=>resolve();im.src=new URL('../assets/tv-arena/'+id+'-v1.png',import.meta.url).href;
 })));return nativeSceneLoading;
}
function layer(c,id,offset,y=0){
 const art=nativeSceneArt[id];if(!art)return false;const x=-mod(Math.round(offset),512);
 c.save();c.imageSmoothingEnabled=false;c.drawImage(art,x,y);if(x+512<W)c.drawImage(art,x+512,y);c.restore();return true;
}
const R=(c,x,y,w,h,col)=>{if(w<=0||h<=0)return;c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const P=(c,points,col)=>{c.fillStyle=col;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.closePath();c.fill();};
const mod=(a,b)=>(a%b+b)%b;
const hash=(i,j=0)=>mod(Math.imul(i,12582917)^Math.imul(j+1,334214467)^Math.imul(i*i,23),997)/997;
const repeat=(c,step,offset,fn,pad=1)=>{const start=Math.floor(offset/step)-pad;for(let i=start;i<=start+Math.ceil(W/step)+pad*2;i++)fn(i*step-offset,i);};
const circle=(c,x,y,r,col)=>{for(let iy=-r;iy<=r;iy++){const a=Math.floor(Math.sqrt(Math.max(0,r*r-iy*iy)));R(c,x-a,y+iy,a*2+1,1,col);}};
const grad=(c,cols)=>{for(let i=0;i<cols.length;i++)R(c,0,i*H/cols.length,W,H/cols.length+1,cols[i]);};
const ridge=(c,offset,spacing,base,height,col,seed=0)=>{const pts=[[-10,H+5]];repeat(c,spacing,offset,(x,i)=>{const y=base-hash(i,seed)*height;pts.push([x,y],[x+spacing*.47,y+hash(i,seed+4)*height*.41]);},2);pts.push([W+10,H+5]);P(c,pts,col);};
const steppedCloud=(c,x,y,w,color)=>{R(c,x,y,w,3,color);R(c,x+6,y-3,w-13,3,color);R(c,x+14,y-6,w*.4,3,color);};
function redwood(c,x,b,h,w,p,detail){
 P(c,[[x-w,b],[x-w*.6,b-35],[x-w*.45,b-h],[x+w*.34,b-h-5],[x+w*.56,b-30],[x+w,b]],p[0]);
 P(c,[[x-w*.7,b],[x-w*.28,b-43],[x-w*.24,b-h],[x+w*.04,b-h-4],[x+w*.09,b-24],[x+w*.32,b]],p[1]);
 for(let j=0;j<5;j++){let yy=b-h+23+j*(h-42)/5;R(c,x-w*.16,yy,2,9,p[2]);R(c,x+w*.21,yy+4,1,13,p[0]);}
 if(detail){R(c,x-w*.18,b-h+12,2,h-24,p[2]);R(c,x+w*.3,b-h+16,2,h-40,p[0]);P(c,[[x-w*.45,b-76],[x-w*1.9,b-104],[x-w*1.8,b-112],[x+w*.03,b-87]],p[0]);}
 for(let j=0;j<4;j++){let y=b-h+j*h*.13,ww=w*(1.5+j*.22);P(c,[[x-ww*1.7,y+11],[x-ww,y-3],[x-ww*.5,y-11],[x+ww*.42,y-12],[x+ww*1.4,y+2],[x+ww*1.6,y+12],[x+ww*.45,y+19],[x-ww*.6,y+18]],p[3]);P(c,[[x-ww*1.2,y+8],[x-ww*.77,y-1],[x-ww*.22,y-3],[x+ww*.32,y+1],[x+ww*.55,y+7],[x-ww*.38,y+8]],p[4]);R(c,x-ww*.65,y+10,ww*.35,2,p[4]);R(c,x+ww*.56,y+10,ww*.48,1,p[4]);}
 P(c,[[x-w,b],[x-w*1.6,b-1],[x-w*.48,b-16],[x-w*.21,b-23],[x-w*.24,b]],p[0]);P(c,[[x+w*.1,b-17],[x+w*1.5,b-1],[x+w*.75,b],[x+w*.3,b-4]],p[0]);
}
function pine(c,x,b,h,p){const w=h*.24;R(c,x-2,b-h*.8,4,h*.8,p[0]);for(let j=0;j<4;j++){let y=b-h+j*h*.18,k=w*(.52+j*.22);P(c,[[x,y],[x-k,y+h*.39],[x+k,y+h*.39],[x+3,y+h*.31]],p[1]);P(c,[[x,y],[x-k*.82,y+h*.32],[x-2,y+h*.29],[x+k*.45,y+h*.31]],p[2]);}}
function stoneTower(c,x,b,w,h,p,broken=false){R(c,x,b-h,w,h,p[0]);R(c,x+3,b-h+3,w-7,h-3,p[1]);R(c,x+2,b-h+1,3,h-1,p[2]);R(c,x+w-7,b-h+3,4,h-3,p[0]);for(let j=1;j<h/13;j++){let y=b-h+j*13;R(c,x+4,y,w-12,1,p[0]);R(c,x+9+(j%2)*7,y+1,1,10,p[0]);}R(c,x-3,b-h,w+6,5,p[2]);for(let j=0;j<3;j++)if(!broken||j!==2)R(c,x-2+j*w/3,b-h-6,w/4,7,p[1]);R(c,x+w*.42,b-h+23,5,14,p[0]);}
function arch(c,x,b,w,h,p){const top=b-h,cy=top+w/2,rad=w/2;
 R(c,x,cy,w,b-cy,p[0]);circle(c,x+rad,cy,rad,p[0]);R(c,x+7,cy+1,w-14,b-cy,p[2]);circle(c,x+rad,cy,rad-7,p[2]);R(c,x+7,cy+3,w-14,b-cy,p[3]);circle(c,x+rad,cy+1,rad-9,p[3]);R(c,x,b-h+rad+4,4,h-rad-4,p[1]);R(c,x+w-4,b-h+rad+4,4,h-rad-4,p[0]);for(let y=cy+10;y<b;y+=10){R(c,x,y,7,1,p[0]);R(c,x+w-7,y,7,1,p[0]);}}
function lattice(c,x,y,w,h,p,metal=false){R(c,x,y,w,h,p[0]);R(c,x+3,y+3,w-6,h-6,p[1]);for(let j=6;j<h-4;j+=12){R(c,x+2,y+j,w-4,2,p[0]);R(c,x+4,y+j-1,w-8,1,p[2]);}for(let j=0;j<w/14;j++)R(c,x+7+j*14,y+3,2,h-6,p[0]);if(metal)for(let a=0;a<2;a++)for(let b=0;b<2;b++)R(c,x+4+a*(w-10),y+4+b*(h-10),2,2,p[2]);}
function crystal(c,x,y,w,h,colors){P(c,[[x-w/2,y],[x-w*.63,y-h*.48],[x-w*.12,y-h],[x+w*.43,y-h*.65],[x+w*.55,y-h*.28],[x+w*.28,y]],colors[0]);P(c,[[x-w*.12,y-h],[x-w*.06,y-h*.19],[x-w*.45,y-h*.02],[x-w*.63,y-h*.48]],colors[1]);P(c,[[x-w*.06,y-h*.19],[x+w*.43,y-h*.65],[x+w*.55,y-h*.28],[x+w*.28,y]],colors[2]);R(c,x-w*.2,y-h*.72,2,h*.27,colors[1]);}
export function drawEmberBackdrop(c,theme,t,cx=0,cy=0){
 if(theme==='forest'){
  grad(c,['#152a36','#1b3944','#294a4b','#34544d','#3b594f','#3c504a']);circle(c,292,48,34,'#3d5c52');circle(c,292,48,26,'#a9c28c');circle(c,287,43,21,'#c1d09a');
  if(nativeSceneArt['far-valley']){
   layer(c,'far-valley',cx*.10,-22);layer(c,'ruin-aqueduct',cx*.24,-11);layer(c,'mid-forest',cx*.46,-13);layer(c,'near-canopy',cx*.64,-15);
  }else{
  ridge(c,cx*.11,43,129,39,'#274948',5);ridge(c,cx*.18,27,162,32,'#2c5148',17);
  repeat(c,72,cx*.28,(x,i)=>redwood(c,x+20,210,99+hash(i,2)*46,12+hash(i,3)*5,['#28433d','#365249','#526950','#335b4a','#41664c'],false));
  repeat(c,164,cx*.46,(x,i)=>{if(i%2===0){stoneTower(c,x+11,199,29,64,['#293c3b','#46594a','#657460'],true);arch(c,x+35,201,59,56,['#30463f','#70816a','#4b6151','#27473e']);}else redwood(c,x+82,221,151,21,['#273c38','#3d4e40','#5a6250','#2d4b41','#4d6950'],true);});
  repeat(c,47,cx*.58,(x,i)=>{P(c,[[x-22,216],[x-17,191],[x-8,188],[x+1,176],[x+12,188],[x+25,193],[x+29,216]],'#2d483e');R(c,x-5,190,10,3,'#476348');R(c,x-12,193,3,10,'#57774f');P(c,[[x-11,203],[x-21,195],[x-17,192],[x-11,199]],'#42634a');P(c,[[x-10,202],[x+1,194],[x+6,195]],'#4d694c');});
    }
  for(let i=0;i<9;i++){const x=mod(i*67-cx*.3+t*(4+i%3),408)-12,y=64+hash(i,18)*113;R(c,x,y,1,1,i%3?'#91ac72':'#d6c885');}
 }else if(theme==='water'){
  grad(c,['#183849','#234f60','#2c6572','#397880','#457e81','#4e797c']);
  ridge(c,cy*.03,35,116,54,'#315b68',9);ridge(c,cy*.085,44,190,63,'#2b5363',14);
  if(nativeSceneArt['far-valley']){c.globalAlpha=.38;layer(c,'far-valley',cy*.035,-25);c.globalAlpha=1;}
  for(let i=0;i<4;i++){const x=68+i*92;P(c,[[x-48,0],[x+4,0],[x+18,45],[x+12,103],[x+46,H],[x-65,H],[x-38,130],[x-51,47]],i%2?'#345b67':'#2e5362');}
  repeat(c,122,cy*.05,(x,i)=>{const a=x+22,w=25+Math.floor(hash(i,7)*20);R(c,a,0,w,H,'#397e92');R(c,a+2,0,3,H,'#5f9cab');R(c,a+w-4,0,3,H,'#2e647a');for(let k=0;k<8;k++){let yy=mod(k*29+t*34+cy*.55,235)-16;R(c,a+5+(k%4)*4,yy,2,13+(k%3)*7,'#70a9b1');R(c,a+6+(k%4)*4,yy+2,1,8,'#b0cdc3');if(k%3===0){R(c,a+3,yy+8,w-6,2,'#6d9ca5');R(c,a+8,yy+6,w-13,1,'#9dbdbd');}}});
  repeat(c,92,cy*.025,(x,i)=>{P(c,[[x-7,0],[x+11,0],[x+8,49],[x+3,68],[x-3,31]],'#294957');R(c,x+1,8,2,29,'#57818a');});
  if(nativeSceneArt['ruin-aqueduct']){c.globalAlpha=.77;layer(c,'ruin-aqueduct',cy*.08,-18);c.globalAlpha=1;}
  repeat(c,173,cy*.045,(x,i)=>{stoneTower(c,x-18,229,27,199,['#294854','#386170','#547e80'],true);for(let k=0;k<3;k++)arch(c,x+13,mod(k*88-cy*.36,264),45,62,['#365a65','#6c9898','#456f7b','#295166']);});
  for(let i=0;i<15;i++){const x=mod(i*127+Math.sin(t*.6+i)*6,384),yy=mod(i*31+cy*.6+t*8,216);R(c,x,yy,i%6?1:3,1,'#82b9b8');}
 }else if(theme==='snow'){
  grad(c,['#263f5c','#34556f','#466a84','#648a9b','#7596a4','#819da6']);
  circle(c,303,45,34,'#7ba0ae');circle(c,303,45,27,'#d4e4dd');circle(c,298,42,24,'#e1e9de');
  repeat(c,112,cx*.12,(x,i)=>{const top=64-hash(i,5)*28;P(c,[[x-83,190],[x-38,top+30],[x,top],[x+54,top+61],[x+110,191]],'#4f768d');P(c,[[x-43,top+43],[x,top],[x+54,top+61],[x+20,top+50],[x+12,top+33],[x-8,top+43],[x-14,top+25]],'#a4bcc6');P(c,[[x,top],[x+54,top+61],[x+30,top+45],[x+12,top+33]],'#d5dfdc');
  for(let j=0;j<5;j++){const yy=top+36+j*12,xx=x-25+j*2;P(c,[[xx,yy],[xx+7,yy-7],[xx+20,yy+3],[xx+11,yy+8]],'#7899ac');R(c,xx+9,yy+2,8,1,'#aec3cc');}
  });
  ridge(c,cx*.24,36,180,44,'#577b88',3);
  repeat(c,66,cx*.36,(x,i)=>pine(c,x+21,204,45+hash(i,10)*48,['#455f6e','#557885','#a6b9bd']));
  repeat(c,148,cx*.48,(x,i)=>{if(i%2)stoneTower(c,x+25,204,31,50,['#486370','#6d8995','#a6babb'],true);else{P(c,[[x-12,215],[x+2,176],[x+19,151],[x+47,171],[x+62,215]],'#6e8d9e');P(c,[[x+2,176],[x+19,151],[x+47,171],[x+27,169],[x+15,179]],'#b1c6ca');}});
  for(let i=0;i<23;i++){let x=mod(i*61-t*(8+i%4)-cx*.12,400),y=mod(i*33+t*(8+i%5),216);R(c,x,y,i%7?1:2,1,'#b9d0d0');}
 }else if(theme==='ember'){
  grad(c,['#281d2b','#39272f','#4d3336','#634139','#76483a','#824d3b']);
  ridge(c,cx*.1,55,135,36,'#51363a',6);
  repeat(c,126,cx*.24,(x,i)=>{const h=87+hash(i,4)*40;R(c,x+20,181-h,58,h,'#3a2d33');R(c,x+24,181-h,50,3,'#7a4c3e');R(c,x+30,181-h-35,10,37,'#433136');R(c,x+28,181-h-36,14,4,'#8b5b48');R(c,x+56,181-h-44,13,47,'#433136');R(c,x+53,181-h-45,19,5,'#81513e');for(let j=0;j<5;j++)R(c,x+25+j*9,181-h+14,4,17,'#7b493a');for(let j=0;j<5;j++){const yy=181-h-41-mod(j*20+t*12,100);steppedCloud(c,x+48+Math.sin(j+t)*8,yy,18+j*5,'#68413d');}});
  repeat(c,165,cx*.48,(x,i)=>{R(c,x+2,74,21,143,'#4a3537');R(c,x+4,74,6,143,'#88604b');R(c,x+19,74,3,143,'#352b33');R(c,x-4,91,33,5,'#a37451');R(c,x+16,102,130,12,'#49333a');R(c,x+16,103,130,3,'#9d6249');R(c,x+125,107,18,94,'#473238');R(c,x+127,111,3,90,'#a66a4e');R(c,x+121,144,26,5,'#a96f4e');circle(c,x+53,158,20,'#523738');circle(c,x+53,158,15,'#8e523c');circle(c,x+53,158,9,'#d18a4e');R(c,x+45,151,17,2,'#f0a85c');R(c,x+44,157,19,3,'#e1a263');R(c,x+36,139,3,29,'#ac7754');R(c,x+50,136,2,3,'#d49a65');R(c,x+64,140,3,17,'#a26449');for(let j=0;j<6;j++){R(c,x+84+j*5,178,3,10,'#a3694b');}});
  R(c,0,208,W,8,'#a95d40');for(let i=0;i<15;i++){let x=mod(i*43+Math.sin(t+i)*5,390),y=mod(i*29-t*(15+i%7),84)+126;R(c,x,y,1+(i%4===0),1,'#e0a562');}
 }else if(theme==='hangar'){
  grad(c,['#1d3441','#294754','#375966','#436b72','#4f7880','#4b7581']);
  ridge(c,cx*.1,46,166,52,'#365661',4);R(c,0,166,W,50,'#355c68');
  for(let i=0;i<22;i++){const y=169+hash(i,8)*45,x=mod(i*43-cx*.22+t*6,416)-13;R(c,x,y,18+hash(i,4)*13,1,'#527e83');}
  repeat(c,180,cx*.27,(x,i)=>{P(c,[[x-20,167],[x+4,157],[x+61,157],[x+82,151],[x+95,166]],'#263f4c');R(c,x+25,128,7,28,'#294955');R(c,x+8,133,44,3,'#3c5d66');R(c,x+23,97,3,31,'#375a64');P(c,[[x+12,119],[x+21,102],[x+21,120]],'#4a6b70');});
  repeat(c,154,cx*.48,(x,i)=>{R(c,x+12,55,11,157,'#334b51');R(c,x+13,56,3,156,'#75918c');P(c,[[x+16,65],[x+115,65],[x+115,73],[x+16,73]],'#4a6565');for(let k=0;k<5;k++)P(c,[[x+20+k*18,68],[x+23+k*18,68],[x+39+k*18,85],[x+34+k*18,85]],'#547173');R(c,x+112,66,3,85,'#2e4b57');R(c,x+105,147,16,5,'#526d6d');for(let k=0;k<12;k++)R(c,x+111,78+k*5,5,1,'#6e8380');P(c,[[x+105,151],[x+105,159],[x+115,162],[x+119,156],[x+116,151]],'#526d6d');R(c,x+114,156,1,3,'#9ba394');lattice(c,x+78,168,42,35,['#354b50','#576b68','#7f9388'],true);R(c,x-4,201,41,9,'#546b68');});
  R(c,0,0,W,10,'#233d46');repeat(c,46,cx*.52,(x,i)=>P(c,[[x,0],[x+21,0],[x+32,26],[x+23,26]],'#34515a'));
 }else if(theme==='void'){
  grad(c,['#1c1832','#2b2240','#42304e','#563e61','#695278','#69547b']);
  circle(c,293,53,39,'#4d365f');circle(c,293,53,32,'#b184bd');circle(c,293,53,24,'#241f3e');P(c,[[273,22],[279,47],[274,58],[287,86],[285,56],[298,45],[294,21]],'#d6a2d1');
  ridge(c,cx*.14,53,131,47,'#3b2f51',27);
  repeat(c,113,cx*.28,(x,i)=>{const y=104+hash(i,3)*55;P(c,[[x,y],[x+19,y-7],[x+67,y-9],[x+89,y],[x+61,y+25],[x+51,y+51],[x+29,y+30]],'#43334e');R(c,x+19,y-7,48,3,'#725578');P(c,[[x+7,y+3],[x+38,y+5],[x+62,y+5],[x+51,y+30],[x+39,y+34],[x+29,y+24]],'#594262');R(c,x+17,y+8,17,2,'#725679');R(c,x+47,y+13,10,2,'#75557f');crystal(c,x+36,y-8,16,36,['#745a8a','#af83bb','#4b3c66']);if(i%2===0){arch(c,x+47,y-4,31,49,['#473350','#83658c','#634e78','#312842']);R(c,x+50,y-45,26,3,'#9a74a3');R(c,x+49,y-42,3,32,'#775c8b');R(c,x+75,y-39,3,30,'#3d2e52');R(c,x+60,y-32,5,12,'#9f83bb');}});
  ridge(c,cx*.35,38,210,42,'#4a405e',31);
  repeat(c,70,cx*.49,(x,i)=>{const y=215;crystal(c,x+17,y,21+hash(i,9)*15,50+hash(i,5)*45,['#654b77','#a679ad','#443658']);if(i%2===0){R(c,x-9,184,14,3,'#a67fb4');R(c,x-20,171,7,2,'#755e90');}});
  for(let i=0;i<20;i++){const x=mod(i*57-cx*.18+Math.sin(t*.75+i)*7,394),y=mod(i*39-t*(3+i%4),216);R(c,x,y,1+(i%8===0),1,i%3?'#b28abb':'#e0c2da');}
 }else grad(c,['#172a38','#213c48','#2d4a52']);
}
// Foreground material palettes: deck/cap, lit underside, main plane, seam,
// accent. Each silhouette is anchored to the authored collision ledge at y.
const MAT={
 forest:['#b8c77d','#788e50','#6d6e50','#474f40','#9b8b58'],
 water:['#9cc3b6','#729c93','#5d827d','#365863','#93b5a8'],
 snow:['#eef1db','#c6d9d5','#738e9e','#485e75','#adc6cb'],
 ember:['#e8bc77','#b38554','#765443','#45343a','#e1a660'],
 hangar:['#c5be96','#889a8b','#627674','#3b5157','#b7ab83'],
 void:['#e2bbdc','#aa80af','#775c8b','#493c65','#b58dc1'],
 stone:['#bac4b0','#84958e','#5e7278','#384c57','#a6b7ab'],
 cavern:['#c5aecb','#9684aa','#78678e','#4e425e','#b5a6c4']
};
export function drawEmberPlatform(c,theme,a,cx,cy,atlas){
 const x=Math.round(a.x-cx),y=Math.round(a.y-cy),w=a.w;if(x>W+5||x+w<-5||y>H+5||y<-40)return;
 const p=MAT[theme]||MAT.stone,isFloor=a.y>=192&&w>100&&theme!=='water',depth=isFloor?35:theme==='water'?15:theme==='hangar'||theme==='ember'?16:19;
 const left=Math.max(-10,x),right=Math.min(W+10,x+w);c.save();c.beginPath();c.rect(left,y-5,right-left,depth+8);c.clip();
 R(c,left,y,right-left,depth,p[3]);R(c,left+1,y+3,right-left-2,depth-5,p[2]);R(c,left,y,right-left,2,p[0]);R(c,left,y+2,right-left,3,p[1]);R(c,left,y+depth-2,right-left,2,p[3]);
 let first=Math.floor((left-x)/24);
 for(let i=first;x+i*24<right;i++){
  const q=x+i*24,bit=hash(Math.floor(a.x/4)+i,a.y),d=bit>.5?4:2;
  if(theme==='forest'){
   P(c,[[q,y+5],[q+14,y+5],[q+22,y+9],[q+18,y+16],[q+8,y+18],[q,y+11]],i%2?p[4]:p[2]);R(c,q+2,y+6,13,2,p[1]);R(c,q+4,y+15,9,2,p[3]);R(c,q+9,y+11,10,1,p[3]);R(c,q+15,y+8,4,2,p[4]);R(c,q+2,y-2,3,4,p[1]);R(c,q+5,y-3,2,4,p[0]);R(c,q+13,y-1,6,3,p[1]);if(bit>.55){R(c,q+21,y+3,2,9,p[1]);R(c,q+19,y+7,4,2,p[1]);}
  }else if(theme==='water'||theme==='stone'){
   R(c,q+1,y+5,21,8,p[2]);R(c,q+2,y+5,17,2,p[4]);R(c,q+2,y+12,19,1,p[3]);R(c,q+21,y+7,2,5,p[3]);R(c,q+7,y+8,5,1,p[4]);R(c,q+14,y+10,3,1,p[3]);if(bit>.65){R(c,q+5,y-3,2,4,p[0]);R(c,q+8,y-1,3,3,p[1]);}if(theme==='water'){R(c,q+3,y+9,12,2,'#638e84');R(c,q+7,y+13,2,3,'#92b7a6');}
  }else if(theme==='snow'){
   P(c,[[q,y+5],[q+14,y+5],[q+23,y+9],[q+16,y+17],[q+4,y+15]],p[4]);P(c,[[q+3,y+7],[q+10,y+6],[q+16,y+17],[q+4,y+15]],p[2]);R(c,q,y-1,24,3,p[0]);R(c,q+3,y+2,12,d,p[1]);if(bit>.5)P(c,[[q+17,y+4],[q+22,y+4],[q+18,y+14]],p[1]);
  }else if(theme==='ember'||theme==='hangar'){
   R(c,q+1,y+5,22,depth-7,p[2]);R(c,q+2,y+5,20,1,p[4]);R(c,q+5,y+8,4,2,p[3]);R(c,q+14,y+8,4,2,p[3]);R(c,q+3,y+depth-4,2,2,p[4]);R(c,q+19,y+depth-4,2,2,p[4]);R(c,q+23,y+5,1,depth-7,p[3]);if(theme==='ember'&&bit>.46)R(c,q+4,y+11,14,1,'#a9784b');
  }else{
   P(c,[[q,y+5],[q+16,y+5],[q+24,y+9],[q+17,y+17],[q+5,y+16]],p[2]);P(c,[[q+3,y+6],[q+14,y+6],[q+9,y+13],[q+4,y+11]],p[4]);R(c,q+6,y+14,10,1,p[3]);if(bit>.7){R(c,q+11,y+5,2,6,p[0]);R(c,q+8,y+9,6,1,p[0]);}
  }
 }
 if(isFloor)for(let i=Math.floor((left-x)/34);x+i*34<right;i++){let q=x+i*34;P(c,[[q,y+17],[q+16,y+18],[q+30,y+23],[q+26,y+depth],[q+3,y+depth]],p[2]);R(c,q+5,y+20,13,1,p[1]);R(c,q+25,y+23,2,8,p[3]);}
 if(x>=-6){R(c,x,y+4,3,depth-5,p[1]);R(c,x+3,y+7,2,depth-10,p[4]);}if(x+w<=W+6)R(c,x+w-4,y+4,4,depth-4,p[3]);c.restore();
 // True top-edge details: constrained to platform extent and never obscure actors.
 if(w>34&&atlas&&theme==='forest'&&Math.floor(a.x/8)%3===0)drawArcadeTile(c,atlas,{id:'fern',x:x+Math.min(11,w-16),y:y-11,scale:.72});
}
export function drawEmberCorridorEnvironment(c,d,theme){
 const isVault=theme==='cavern',q=isVault?['#211b34','#403651','#554b6c','#6d6584','#a39aba','#9a85b7']:['#162935','#30454c','#435960','#62746e','#9baa91','#d3b77d'];
 R(c,0,0,W,H,q[0]);P(c,[[0,0],[W,0],[W,H],[257,125],[127,125],[0,H]],q[1]);
 P(c,[[0,H],[W,H],[257,113],[127,113]],q[2]);P(c,[[0,0],[127,58],[257,58],[W,0]],q[1]);
 for(let j=0;j<7;j++){const y=118+j*j*2.7,sc=(y-110)/106;R(c,192-(66+126*sc),y,2*(66+126*sc),Math.max(1,Math.floor(sc*3)),q[1]);R(c,192-(65+125*sc),y+2,2*(65+125*sc),1,q[3]);for(let k=1;k<8;k++){const x=192+(k-4)*(22+28*sc);R(c,x,y+3,1,Math.max(1,2+j),q[1]);}}
 // Deep archway and perspective jambs, with masonry and selective gold/inlay.
 for(let j=0;j<8;j++){let y=27+j*12;for(const side of [-1,1]){
   const x=side<0?0:W-109;R(c,x,y,109,1,q[0]);R(c,x+2,y+1,69,1,q[2]);for(let k=0;k<4;k++)R(c,x+9+k*29+(j%2)*8,y+2,1,9,q[0]);
  }}
 const portalX=133,portalW=118;arch(c,portalX,126,portalW,110,[q[1],q[3],q[3],q[0]]);
 R(c,140,63,104,55,q[0]);P(c,[[142,65],[242,65],[233,117],[151,117]],isVault?'#3b3452':'#263b45');
 if(d.phase==='gate'){R(c,146,65,92,57,isVault?'#64517e':'#3d655e');for(let i=0;i<8;i++){R(c,151+i*11,68,3,53,isVault?'#c1a1d0':'#a4d0b5');R(c,152+i*11,74,1,38,'#e1d5b1');}}
 else {for(let y=70;y<118;y+=10){R(c,150,y,84,1,q[1]);R(c,158+(y%3)*7,y,62,1,q[3]);}}
 for(let k=0;k<4;k++){let x=145+k*29;R(c,x,55,4,8,q[3]);R(c,x+1,57,2,3,q[4]);}
 for(const s of [-1,1])for(let j=2;j>=0;j--){const near=1-j*.25,x=192+s*(72+108*near),top=62-58*near,bot=128+78*near,w=13+20*near;
  P(c,[[x-w/2,top],[x+w/2,top],[x+w*.64,bot],[x-w*.62,bot]],q[1]);R(c,x-w/2,top+6,w*.8,bot-top-10,q[2]);R(c,x-w/2+2,top+8,Math.max(2,3*near),bot-top-14,q[3]);R(c,x-w*.74,top,w*1.48,5+near*3,q[3]);R(c,x-w*.71,bot-7,w*1.42,5+near*2,q[3]);R(c,x-w*.48,bot-5,w*.98,3,q[4]);
  if(j<2){const wy=top+23;R(c,x-5*near,wy,10*near,23*near,q[0]);P(c,[[x-4*near,wy+8*near],[x,wy+3*near],[x+4*near,wy+8*near],[x,wy+16*near]],q[5]);R(c,x-1,wy+7,2,6*near,'#e7d8b8');}
 }
 if(isVault){
  // Cracked submerged ribs, water-light strips and kelp along the lower walls.
  for(let side of [-1,1]){const gx=192+side*113;P(c,[[gx-16,91],[gx-11,76],[gx-8,84],[gx-4,82],[gx-7,96],[gx+4,110],[gx,116]],'#3a334d');R(c,gx-6,96,4,14,'#4e4565');for(let k=0;k<4;k++){const x=gx+side*(k*8+4),y=194+k*4;P(c,[[x,y],[x-4,y-16],[x+1,y-28],[x+5,y-16],[x+3,y]],'#556e79');R(c,x,y-15,1,12,'#81a5a1');}}
  for(let k=0;k<8;k++){let y=mod(k*15+d.clock*5,104)+25;R(c,23+(k%3)*2,y,19,1,'#777d9b');R(c,340-(k%3)*2,y,18,1,'#777d9b');}
  for(let i=0;i<9;i++){const x=31+i*42,y=mod(i*7+d.clock*3,34)+149;R(c,x,y,12+(i%3)*6,1,'#8b86a8');}for(let i=0;i<7;i++){const x=mod(i*63+d.clock*4,384),y=mod(i*29-d.clock*6,140)+24;R(c,x,y,1,2,'#899eb1');}}
 else {for(let side of [-1,1]){const x=192+side*99;R(c,x-8,72,16,32,'#263c44');R(c,x-6,75,12,25,'#665f50');P(c,[[x-6,100],[x,91],[x+6,100],[x,108]],'#ae9766');R(c,x-2,82,4,7,'#c3a879');}for(let i=0;i<6;i++){let x=192+(i%2?-1:1)*(90+i*12);R(c,x,46+i*4,4,8,q[5]);R(c,x+1,48+i*4,2,5,'#f0d19b');}}
}
// Embedded ward emplacement: floor-rooted machined pedestal, attached animated
// rune chamber and conspicuous amber aim cue before the hostile volley.
export function drawEmberMount(c,e,x,y){
 const hot=e.shot<.40||e.flash>0,dir=e.dir||-1,body=hot?'#c98e57':'#82765e',glow=hot?'#ffcf78':'#9ac4b3';
 R(c,x-12,y-3,24,3,'#283941');R(c,x-9,y-8,18,6,'#56656a');R(c,x-8,y-8,16,2,'#b4b99c');R(c,x-6,y-19,12,12,'#253b44');R(c,x-5,y-18,10,9,body);R(c,x-4,y-17,8,2,'#beb397');
 R(c,x-3,y-15,6,4,glow);R(c,x-1,y-14,2,2,'#fff2b7');
 R(c,x+dir*6-(dir<0?8:0),y-15,8,4,'#33434b');R(c,x+dir*6-(dir<0?7:0),y-14,7,1,body);R(c,x+dir*13-(dir<0?2:0),y-15,2,4,glow);
 if(hot)R(c,x-2,y-23,4,2,'#f2b26a');
}
