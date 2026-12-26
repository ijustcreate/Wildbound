const westernIcons=new Map();
function westernIcon(type){
 if(!westernIcons.has(type)){
  const canvas=document.createElement('canvas');canvas.width=16;canvas.height=14;
  drawWesternDetail(canvas.getContext('2d'),type);westernIcons.set(type,canvas);
 }
 return westernIcons.get(type);
}
import {drawWesternDetail} from './maple-interior-details.mjs';
import {drawBrinebellFixture} from './brinebell-fixture-art.mjs';
import {drawPixelChatText,pixelChatTextWidth} from './pixel-chat-font.mjs';
import {lantern,windmill} from './maple-frontier.mjs';
import {X,Y} from './maple-court.mjs';
const ink='#33222a',walnut='#69402e',oak='#a86536',wheat='#e4aa58',sun='#ffe4a0',iron='#48525a',tin='#a3aaa0';
function r(c,col,x,y,w,h){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function panel(c,x,y,w,h,color,edge=oak){
 r(c,ink,x,y,w,h);r(c,edge,x+2,y+2,w-4,h-4);r(c,color,x+4,y+5,w-8,h-9);
 r(c,'#ffe3a77a',x+2,y+2,w-4,1);r(c,'#1e142e5c',x+4,y+4,w-8,2);
}
function nameplate(c,x,y,text,scale=1,color='#62322c'){
 const w=pixelChatTextWidth(text)*scale;
 panel(c,x-w/2-9,y-6,w+18,7*scale+13,color,wheat);
 c.save();c.translate(Math.round(x-w/2),y+1);c.scale(scale,scale);
 drawPixelChatText(c,text,0,1,ink);drawPixelChatText(c,text,0,0,sun);c.restore();
}
function star(c,x,y){
 const rows=[1,2,3,3,10,9,8,6,5,5,6,7,7,5,3];
 for(const [i,n] of rows.entries()){
  const gap=i<12?0:(i-11)*2;
  r(c,ink,x-n,y+i-8,n*2+1,2);r(c,i<7?sun:wheat,x-n+1,y+i-8,n*2-1,1);
  if(gap)r(c,walnut,x-gap,y+i-8,2*gap,2);
 }
}
function pole(c,x,y){
 panel(c,x-8,y,16,64,'#f5d8a8',iron);
 for(let j=0;j<52;j++)if(j%13<6)for(let k=0;k<8;k++)r(c,'#b13d35',x-4+k,y+5+j+Math.floor(k*.6),1,1);
 for(const d of [0,58]){r(c,ink,x-10,y+d,20,7);r(c,wheat,x-9,y+d+1,18,3);}
}
export function tradeProp(c,f,g){
 const {part:k,w}=f,h=f.h+f.artLift;
 c.save();c.translate(Math.round(f.x),Math.round(f.y+f.h));
 r(c,'#26142c42',2,-6,w+2,8);
 if(k==='screen'){
  panel(c,0,-h,w,h,walnut);
  for(let y=-h+9;y<-10;y+=13)r(c,wheat,2,y,w-4,2);
  panel(c,-3,-30,w+6,30,oak);lantern(c,w/2,-28);
 }else if(k.endsWith('bed')){
  const cloth={bluebed:'#345477',redbed:'#993f43',yellowbed:'#b97534'}[k];
  panel(c,4,-77,w-8,72,walnut);panel(c,8,-68,w-16,58,'#ecd599','#bc8e61');
  r(c,'#fff1c7',16,-66,w-32,12);r(c,'#c99d71',17,-54,w-34,3);
  r(c,cloth,9,-49,w-18,38);r(c,sun,9,-47,w-18,3);
  for(let j=0;j<3;j++)for(let i=0;i<5;i++){
   const u=14+i*10,v=-39+j*10;
   for(let t=-4;t<=4;t++)r(c,(i+j)%2?wheat:sun,u-4+Math.abs(t),v+t,9-2*Math.abs(t),1);
  }
  panel(c,3,-14,w-6,14,walnut);
  for(const u of [1,w-9])for(const v of [-81,-18]){r(c,ink,u,v,8,19);r(c,oak,u+2,v+1,4,16);r(c,wheat,u+1,v+1,6,4);}
 }else if(k==='bar'){
  const paint={0:'#743931',1:'#306155',3:'#465370',6:'#333846',7:'#813524'}[f.lot];
  panel(c,2,-37,w-4,37,walnut);
  const count=Math.floor(w/37),span=(w-12)/count;
  for(let i=0;i<count;i++){
   const u=6+i*span;panel(c,u,-30,span-1,26,paint);
   for(let j=-5;j<=5;j++)r(c,wheat,u+span/2-5+Math.abs(j),-17+j,11-2*Math.abs(j),1);
  }
  panel(c,0,-51,w,22,'#bc7740',walnut);r(c,sun,2,-33,w-4,2);
  for(const u of [12,w-24])lantern(c,u,-42);
  if(f.lot===7){
   for(let i=0;i<5;i++){
    const u=46+i*24;r(c,ink,u,-55,15,15);r(c,wheat,u+2,-53,9,11);r(c,sun,u+2,-54,10,3);
    r(c,oak,u+4,-50,4,7);
   }
  }else{
   const u=w/2-21;r(c,ink,u,-59,42,20);
   for(const x of [u+2,u+22]){
    r(c,sun,x,-58,18,16);
    for(let i=0;i<4;i++)r(c,walnut,x+2,-56+i*3,12-i,1);
   }
   r(c,ink,u+47,-49,8,9);
   for(let i=0;i<16;i++)r(c,sun,u+50+Math.floor(i*.4),-48-i,i<7?1:4,1);
  }
 }else if(k==='bars'){
  for(let i=0;i<w-4;i+=10){r(c,ink,i,-h,5,h);r(c,tin,i+1,-h,1,h);}
  for(const dy of [-h,-h+14,-12]){r(c,ink,0,dy,w,7);r(c,iron,1,dy+1,w-2,4);r(c,tin,2,dy+1,w-5,1);}
  panel(c,w*.65,-42,14,17,oak,wheat);r(c,ink,w*.65+6,-36,3,6);
 }else if(k==='safe'){
  panel(c,0,-h,w,h,iron,tin);panel(c,6,-h+9,w-12,h-15,'#233642',iron);
  for(const x of [9,w-16])for(const y of [-h+15,-23])r(c,tin,x,y,5,8);
  for(let j=-16;j<=16;j++){const n=Math.round(Math.sqrt(256-j*j));r(c,j<-10?sun:j<8?wheat:oak,w/2-n,-35+j,n*2,1);}
  for(const x of [-9,0,9])r(c,ink,w/2+x-1,-38,3,6);
  nameplate(c,w/2,-h+13,'MOSS');
 }else if(k==='keys'||k==='mail'||k==='mirror'||k==='poster'){
  panel(c,0,-h,w,h,k==='mirror'?'#619098':walnut);
  if(k==='mirror'){
   for(let i=0;i<22;i++)r(c,'#b6d9c6',9+i,-h+33-i,27,2);
   r(c,wheat,0,-8,w,3);pole(c,w-6,-h+7);
  }else if(k==='poster'){
   r(c,'#e7bb79',8,-h+7,w-16,h-15);star(c,w/2,-h+27);
   drawPixelChatText(c,'WANTED',w/2-17,-22,ink);
  }else for(let j=0;j<4;j++)for(let i=0;i<4;i++){
   const x=7+i*(w-12)/4,y=-h+8+j*14;
   if(k==='mail'){r(c,ink,x,y,16,11);r(c,oak,x,y+10,17,2);if((i+j)%3)r(c,sun,x+2,y+4,11,5);}
   else{r(c,wheat,x+2,y,4,4);r(c,sun,x+3,y+4,2,6);r(c,wheat,x+4,y+8,4,2);}
  }
 }else if(k==='scales'){
  panel(c,0,-23,w,23,oak);r(c,ink,0,-26,w,5);r(c,wheat,2,-25,w-4,2);
  r(c,ink,44,-65,7,39);r(c,wheat,45,-64,3,38);r(c,walnut,13,-60,70,4);r(c,sun,14,-60,68,1);
  for(const x of [20,75]){
   for(let i=0;i<21;i++)for(const side of [-1,1])r(c,iron,x+side*i*.55,-57+i,1,2);
   for(let j=0;j<6;j++)r(c,j<2?sun:oak,x-13+j,-37+j,26-2*j,1);
  }
 }else if(k==='chair'){
  panel(c,12,-41,45,36,'#8d3531');panel(c,8,-20,53,17,'#c66344',iron);
  r(c,tin,29,-6,10,6);r(c,iron,20,-3,28,5);
 }else drawBrinebellFixture(c,{brinebellPart:k==='plant'?'herbpots':k,x:0,y:-f.h,w,h:f.h,artLift:f.artLift},g);
 if(f.westernDetails){
  const count=f.westernDetails.length,span=Math.round(w*.76);
  const rise=k==='safe'?27:k==='mail'?19:k==='bars'?22:
   ['metalbucket','tub','casks','floursack','fruitbaskets','chair','mirror'].includes(k)?23:
   k.endsWith('bed')?14:15;
  for(let i=0;i<count;i++){
   const x=Math.round(w/2-span/2+(i+.5)*span/count)-6;
   const icon=westernIcon(f.westernDetails[i].type);
   c.imageSmoothingEnabled=false;c.drawImage(icon,x,Math.round(-h+rise),12,11);
  }
 }
 c.restore();
}
export function tradeFloor(c,b){
 const w=b.right-b.left,h=b.front-b.top,i=b.index;
 const r=(col,x,y,a,d)=>{if(a>0&&d>0){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(a),Math.round(d));}};
 c.save();c.translate(b.left,b.top);
 // Inlaid floors sit below all furniture and leave the entry clear.
 if(i===4||i===5||i===6){
  const colors=i===4?['#6c6252','#827560','#93836a']:i===5?['#65584e','#c4ae86','#d8c39b']:['#525b60','#9c987f','#bdb394'];
  for(let y=14,row=0;y<h-14;y+=20,row++)for(let x=14;x<w-14;x+=20){
   const a=Math.min(19,w-14-x),d=Math.min(19,h-14-y);
   const k=i===4?((row*7+Math.floor(x/20)*3)%5===0?2:1):(row+Math.floor(x/20))%2?1:2;
   r(colors[0],x,y,a+1,d+1);r(colors[k],x,y,a,d);
   r(colors[2],x+1,y+1,Math.max(0,a-3),1);
  }
 }else{
  // Small repairs and traffic wear break up the native timber floor.
  for(let y=18,row=0;y<h-17;y+=16,row++)for(let x=18+row%3*19;x<w-22;x+=73){
   if((row+Math.floor(x/73)+i)%4)continue;
   const len=Math.min(25+(row%3)*5,w-15-x);
   r('#77543c66',x,y,len,2);r('#bb895a66',x+2,y-2,len-5,1);
   r('#59443688',x,y+2,2,2);
  }
 }
 if(i===0||i===7||i===2||i===3){
  const width=Math.min(i===0?75:52,w*.19),length=Math.min(h*.48,184);
  const x=Math.round(w*.5-width/2),y=Math.round(h*.5-length/2);
  const base=['#813e40','','#48505a','#70454a','','','','#784139'][i];
  r('#49332d',x-2,y-2,width+4,length+4);r('#bf955e',x,y,width,length);
  r(base,x+3,y+3,width-6,length-6);
  for(let v=8;v<length-7;v+=12){
   r('#bd945e',x+5,y+v,3,4);r('#bd945e',x+width-8,y+v,3,4);
   if(i===0||i===7)for(let u=12;u<width-10;u+=14){
    r('#c09b68',x+u,y+v,3,1);r('#c09b68',x+u+1,y+v-1,1,3);
   }
  }
 }
 c.restore();
}
export function streetTrim(c,f,b){
 const w=f.w,i=b.index,top=i%2?-128:-148,mid=Math.round(w/2);
 c.save();c.translate(f.x,f.y+f.h);
 const hue=['#793433','#285353','#57352a','#623047','#87482a','#265352','#414459','#763335'][i];
 // Planks, iron fasteners and cut-stone corners carry the material across the
 // wide upper facade. Their spacing stays coarse at the native town camera.
 for(let y=top+8,row=0;y<-64;y+=14,row++){
  const clearSign=y<top+55;
  const segments=clearSign?[[5,mid-118],[mid+118,w-5]]:[[5,w-5]];
  for(const [start,end] of segments){
   if(end<=start)continue;
   r(c,'#2b232a88',start,y+10,end-start,3);
   r(c,row%2?'#b27b46':'#d19a5a',start+3,y+1,end-start-6,2);
  }
  for(let x=22+(row%2)*26;x<w-18;x+=57){
   if(clearSign&&Math.abs(x-mid)<120)continue;
   r(c,'#492a2c',x,y+3,3,7);
   r(c,'#f2c47a',x+1,y+3,1,2);
  }
 }
 for(const side of [-1,1])for(let row=0;row<5;row++){
  const x=side<0?5:w-24,y=top+row*20+3;
  r(c,'#33272b',x-2,y-2,22,18);
  r(c,row%2?'#91644b':'#ad7d59',x,y,18,14);
  r(c,'#d9ae72',x+1,y+1,16,2);
  r(c,'#55413e',x+2,y+12,14,2);
 }
 // The store, mail room and bank retain different recognizable trade marks.
 if(i===1){
  for(const side of [-1,1]){
   const x=mid+side*118;
   panel(c,x-17,top+32,34,42,'#76422e',wheat);
   for(let j=0;j<5;j++)r(c,j%2?'#e7b454':'#9d6b34',x-12,top+39+j*6,24,4);
  }
 }else if(i===3){
  for(const side of [-1,1]){
   const x=mid+side*96;
   panel(c,x-20,top+27,40,47,'#e2bb82',walnut);
   r(c,'#7d4943',x-15,top+36,30,2);
   r(c,'#7d4943',x-15,top+43,21,2);
   star(c,x+10,top+64);
  }
 }else if(i===6){
  for(const side of [-1,1]){
   const x=mid+side*102;
   panel(c,x-20,top+31,40,42,'#45515b',wheat);
   r(c,sun,x-13,top+42,26,3);
   r(c,wheat,x-9,top+49,18,14);
   r(c,ink,x-3,top+49,6,14);
  }
 }
 // Small loft windows above the cornice give the street a second storey.
 if(i===0||i===1||i===6||i===7){
  const count=i===0?6:i===1?4:2;
  for(let j=0;j<count;j++){
   const u=Math.floor(w*(j+.5)/count),v=top-94;
   r(c,'#24192556',u-29,v+7,73,87);
   panel(c,u-33,v+16,66,73,hue,walnut);
   for(let d=0;d<21;d++){const a=4+Math.floor(d*1.7);
    r(c,ink,u-a,v+d,a*2,3);r(c,d<5?wheat:oak,u-a+3,v+d+1,a*2-6,2);}
   panel(c,u-21,v+28,42,48,ink,wheat);
   for(const s of [-1,1])for(let l=0;l<2;l++){
    const a=u+(s<0?-15:1),b=v+34+l*18;
    r(c,'#c87438',a,b,14,16);r(c,'#ffcd75',a,b,14,10);r(c,sun,a,b,14,3);
   }
   r(c,ink,u-27,v+76,54,6);r(c,wheat,u-26,v+77,52,2);
  }
 }
 // Stepped parapets, cornice blocks and a different crest on every lot.
 const half=Math.min(110,Math.floor(w*.26));
 for(let j=0;j<6;j++){
  const a=half-j*(i%3===0?9:4);
  r(c,ink,mid-a-3,top-j*6-10,a*2+6,9);r(c,hue,mid-a,top-j*6-8,a*2,9);
  r(c,wheat,mid-a,top-j*6-9,a*2,2);
 }
 nameplate(c,mid,top-28,['VALE · 1869','PARK · 1871','COUNTY LAW','U.S. MAIL','REED · 1862','LIN · BATHS','MOSS · 1875','FINCH · 1879'][i],2,hue);
 for(const side of [-1,1]){
  const x=side<0?29:w-29;
  if(i===2)star(c,x,top+26);
  if(i===0){
   const a=side<0?61:w-61;
   panel(c,a-6,top+15,12,70,oak);
   for(let j=0;j<7;j++)r(c,sun,a-4,top+20+j*9,j%2?4:9,2);
   r(c,'#7dc4cc',a-12,top+37,24,4);
   nameplate(c,a+side*-31,top+35,'1885');
  }
  if(i===5)pole(c,x,top+6);
  if(i===6)for(let k=-1;k<=1;k++)r(c,wheat,x+5*k,top+13,3,38);
  for(let j=0;j<7;j++)r(c,j===0?sun:oak,side<0?4:w-15,-56+j*7,11,3);
 }
 for(let x=13;x<w-12;x+=17){r(c,ink,x,-56,8,6);r(c,wheat,x,-56,7,4);}
 // Boardwalk awnings end before either actual door.
 for(let x=43;x<w-68;x+=67){
  if([b.entry,b.rear].some(e=>e.ny===1&&Math.abs(e.x-f.x-x-27)<68))continue;
  panel(c,x,-50,54,44,'#304044',oak);
  for(let j=0;j<3;j++)for(let k=0;k<2;k++){
   r(c,k?'#d58a45':'#ffcf76',x+6+j*15,-44+k*16,12,13);
   r(c,k?'#aa5e37':sun,x+6+j*15,-44+k*16,12,3);
  }
  r(c,ink,x-4,-8,63,6);r(c,wheat,x-3,-8,61,2);
  if(i===1||i===3||i===7)for(let j=0;j<8;j++){
   r(c,ink,x-5+j*8,-54,8,15);r(c,j%2?hue:'#ffdfa6',x-5+j*8,-54,8,11+j%2*2);
  }
 }
 c.restore();
}
export function pioneerDress(){}
export function townSign(c,x,y,title,sub){
 c.save();c.translate(x,y);
 for(const dx of [-40,40]){r(c,ink,dx-4,-62,8,62);r(c,oak,dx-2,-62,4,62);r(c,wheat,dx-2,-61,1,60);}
 nameplate(c,0,-55,title,1);nameplate(c,0,-34,sub,1,'#365349');c.restore();
}
export function frontierYard(c,pool){
 const {x,y,w,h}=pool;
 r(c,'#ad793e',x,y,w,h);
 for(let j=0;j<h;j+=8){
  r(c,j%16?'#d7a958':'#ddb263',x,y+j,w,8);
  for(let i=0;i<w;i+=21)r(c,'#bb8645',x+i+(j*3%13),y+j,6,2);
 }
 for(const dx of [8,w-50])for(let i=0;i<4;i++){
  r(c,walnut,x+dx,y+18+i*32,42,22);
  harvestRows(c,x+dx,y+28+i*32,40,21,0);
 }
}
export function ranchTrim(c,f){
 const x=f.x+f.w/2,y=f.y+f.h;
 c.save();c.translate(x,y);
 const w=Math.min(f.w-12,264);
 for(const side of [-1,1]){
  const u=side*(w/2-13);
  panel(c,u-7,-88,14,89,oak,walnut);lantern(c,u,-41);
 }
 panel(c,-w/2,-114,w,48,'#7f3c28',wheat);
 for(let k=-w/2+10;k<w/2-8;k+=14)r(c,walnut,k,-72,7,7);
 nameplate(c,0,-100,f.garageBay?'STABLE':'MAPLE RANCH',2);
 for(let j=0;j<8;j++){
  const span=w/2-j*8;
  r(c,ink,-span,-116-j*4,span*2,6);r(c,j%2?oak:'#bc7040',-span,-116-j*4,span*2,4);
  r(c,wheat,-span,-116-j*4,span*2,1);
 }
 star(c,0,-131);c.restore();
}
// Use the existing cached Wilds wheat silhouette and wind, not a second crop renderer.
import {drawGrassProp} from './tall-grass.mjs';
import {forestHash} from './forest-landscape.mjs';
const westernWheatRows=new Map();
export function harvestRows(c,x,y,w,h,time,g){
 const key=[x,y,w,h].join(',');let tufts=westernWheatRows.get(key);
 if(!tufts){
  tufts=[];const count=Math.max(1,Math.round(w/38));
  for(let j=0;j<count;j++){
   const seed=Math.round(forestHash(x+j,y)*1e8),size=43+Math.round(forestHash(y,j)*7);
   const px=x+w*(j+.5)/count,rootY=y+Math.round((forestHash(seed,2)-.5)*7);
   tufts.push({kind:'tall_grass',grassVariant:'wheat',x:px,y:rootY-size*.4,rootY,size,tuftSeed:seed,grassShade:.92+forestHash(seed,3)*.13});
  }
  westernWheatRows.set(key,tufts);
 }
 for(const p of tufts)drawGrassProp(c,p,time,'forest',g);
}
export function drawFarm(c,g,objects,bounds){
 const queue=(x,y,painter)=>{if(x>bounds.left-380&&x<bounds.right+380&&y>bounds.top-160&&y<bounds.bottom+270)objects.push({depth:y,courtPaint:painter});};
 const west=g.trainTest?.finalGame?.western;
 queue(X(90),Y(53),pen=>townSign(pen,X(90),Y(53),'MAPLE · '+(west?'1885':'2020'),'TOWN HISTORY'));
 if(!west)return;
 queue(X(202),Y(128),pen=>townSign(pen,X(202),Y(128),'LIVERY','CALL DELOREAN'));
 const x=X(80),y=Y(281);
 if(y>bounds.bottom+220||y<bounds.top-300||x>bounds.right||x+430<bounds.left)return;
 for(const dx of [0,226]){
  const left=x+dx;
  panel(c,left,y,194,168,'#9b5b28',walnut);
  for(let j=0;j<10;j++){
   if(j===3||j===4||j===7||j===8)continue;
   const v=y+j*16+11;
   r(c,'#6a3c20',left+4,v,186,6);
   queue(left+96,v,pen=>harvestRows(pen,left+6,v,182,26,g.time,g));
  }
 }
 queue(x-26,y+26,pen=>{pen.save();pen.translate(x-26,y+26);windmill(pen,g.time);pen.restore();});
 queue(x+367,y+143,pen=>{
  // Seven blue stitches at the cart are the clue from the sheriff's ledger.
  tradeProp(pen,{part:'floursack',x:x+332,y:y+107,w:78,h:35,artLift:32},g);
  for(let j=0;j<7;j++)r(pen,'#274479',x+353+j*4,y+101+j%2,3,3);
 });
 queue(x+210,y+177,pen=>townSign(pen,x+210,y+177,'REED FARM','SEED WHEAT'));
 queue(x+463,y+130,pen=>tradeProp(pen,{part:'handcart',x:x+428,y:y+100,w:70,h:30,artLift:29},g));
}
