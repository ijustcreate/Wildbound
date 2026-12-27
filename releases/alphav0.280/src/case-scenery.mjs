import {discoveryMoment,confirmed} from './case-discoveries.mjs';
import {drawGreyhavenFixture} from './wild-castle-furniture-stacks.mjs';
import {nightWindow,hangingBanner,armillary,chartDesk,booksAndIvy} from './hogwarts-astronomy-tower-art.mjs';
import {drawVelvetDrape,drawDivinationWindow} from './hogwarts-divination-art.mjs';
import {drawMuseumArch,drawGalleryLantern} from './museum-gallery-art.mjs';
import {drawSchooner} from './brinebell-schooner.mjs';
import {drawNorthernBeacon} from './northern-beacon-art.mjs';
import {drawNativeBeachProp} from './beach-props.mjs';
import {drawWaterGlints} from './wild-water-art.mjs';
import {paintInteriorMaterial} from './interior-materials.mjs';
import {drawRefinedFurniture} from './furniture-art.mjs';
import {drawMuseumExhibit} from './museum-gallery-art.mjs';
import {MUSEUM_EXHIBITS} from './museum-exhibits.mjs';
import {HOGWARTS_ORIGIN} from './hogwarts-coordinates.mjs';
import {streetLamp} from './diagon-street-lights.mjs';
import {drawTownBarrel} from './thanksgiving-town-art.mjs';
import {drawAlleyCargoCrate} from './alley-perimeter-art.mjs';
import {drawCostumeDisplay} from './case-characters.mjs';
import {rect as b,oval as o,line as l,glow,star,wheel} from './case-pixels.mjs';
const ink='#19192c',gold='#da994c',light='#ffe7a1',wood='#834633',cyan='#8dfcf0';
const done=s=>s?.stage==='solved'||s?.stage==='reveal';
const running=s=>s?.stage==='chase';

let seaMask;
function coast(c,room){
 seaMask=new Path2D();
 const land=new Path2D();
 for(const f of room.walk)land.rect(f.x,f.y,f.w,f.h);
 const xs=[0,room.width,...room.walk.flatMap(f=>[f.x,f.x+f.w])].sort((a,b)=>a-b);
 const ys=[0,room.height,...room.walk.flatMap(f=>[f.y,f.y+f.h])].sort((a,b)=>a-b);
 for(let i=1;i<xs.length;i++)for(let j=1;j<ys.length;j++){
  if(!c.isPointInPath(land,(xs[i]+xs[i-1])/2,(ys[j]+ys[j-1])/2))seaMask.rect(xs[i-1],ys[j-1],xs[i]-xs[i-1],ys[j]-ys[j-1]);
 }
 for(let y=0;y<room.height;y+=3){
  for(let x=0;x<room.width;x+=4){
   if(c.isPointInPath(land,x,y))continue;
   const wave=Math.sin(x*.026+y*.08)+Math.cos(x*.043-y*.14)+Math.sin(y*.22);
   b(c,x,y,4,3,wave>1.6?'#26515b':wave<-.6?'#122e40':'#1e3e4d');
   if(wave>2.45)b(c,x,y,5,1,'#557882');

  }
 }
 for(const [x,y,size] of [[65,152,120],[132,154,82],[11,169,64],[775,83,104],[831,116,76],[875,335,91],[192,578,80],[75,547,120],[804,578,138],[866,526,78]]){
  drawNativeBeachProp(c,{coastal:true,kind:'rock',x,y,rootY:y,size,seed:x});
  drawNativeBeachProp(c,{coastal:true,kind:'beach_grass',x:x+9,y:y-16,rootY:y-16,size:46});
 }
 c.save();c.translate(80,135);c.scale(.38,.38);drawNorthernBeacon(c,true,0);c.restore();
 for(let i=0;i<13;i++){
  const x=80+i*58;
  b(c,x-6,483,12,22,ink);b(c,x-4,488,4,13,'#775141');
  b(c,x-10,504,22,2,'#568283');b(c,x-5,509,10,1,'#78a194');
 }
 for(const y of [223,341,484]){
  b(c,68,y,726,4,'#241d2a');b(c,68,y+1,726,1,'#ddb078');
  for(let x=82;x<784;x+=54)b(c,x,y,4,4,'#46303a');
 }
 for(const [x,y] of [[68,221],[256,221],[533,221],[657,221],[95,483],[590,483]]){
  for(let i=0;i<=82;i++){
   const v=y-11+Math.round(10*Math.sin(i*Math.PI/82));
   b(c,x+i,v,1,3,ink);b(c,x+i,v,1,1,i%4===0?'#694b3c':'#d0a969');
  }
  for(const u of [x,x+82]){
   b(c,u-5,y-18,11,21,ink);b(c,u-3,y-16,7,17,wood);b(c,u-3,y-7,3,7,'#ac7548');
   b(c,u-5,y-12,11,4,'#ceac76');b(c,u-3,y-17,7,2,'#ffc579');
  }
 }
}
export function dressRoom(c,room){
 const keep=room.theme==='keep';
 if(room.theme==='harbor'){
  coast(c,room);b(c,0,0,880,580,'#09223e36');
  for(const [x,y] of [[133,254],[756,283],[486,420]])glow(c,x,y,82,'#ffb45e52');
  for(const [x,y] of [[422,122],[656,130],[320,303],[596,386]]){
   glow(c,x,y,88,'#10253d55');
   for(let i=0;i<20;i++)b(c,x+Math.round(Math.sin(i*87)*47),y+i%5*6,4+i%12,1,'#83b7ce46');
  }
  for(let i=0;i<80;i++)b(c,98+i*137%662,360+i*13%118,3+i%15,1,'#9ac6ca33');
  return;
 }
 b(c,0,0,880,580,keep?'#14173552':'#1b153244');
 const y=keep?112:89;
 for(const x of keep?[191,310,572,696]:[175,317,549,688]){
  c.save();c.translate(x,y);
  if(keep)nightWindow(c,x%5);else drawDivinationWindow(c,0,0);
  c.restore();
  glow(c,x,y-18,57,'#669fee41');
  for(let i=0;i<93;i++)b(c,x-16+Math.floor(i*.43),y+i,32,1,'rgba(145,195,255,'+(.16-i*.0016)+')');
 }
 for(const x of keep?[246,598]:[242,620]){
  c.save();c.translate(x,y+5);hangingBanner(c);c.restore();
 }
 for(const x of keep?[156,342,540,721]:[140,277,365,500,586,723]){
  drawGalleryLantern(c,x,y-26);glow(c,x,y-26,48,'#f7984866');
 }
 if(keep){
  for(let i=0;i<4;i++){
   b(c,359-i*4,121+i*7,164+i*8,7,'#241929');
   b(c,361-i*4,121+i*7,160+i*8,4,'#654154');
   b(c,365-i*4,121+i*7,152+i*8,1,'#dfb995');
  }
  for(const x of [128,737])for(const dx of [0,3])l(c,x,244+dx,x<440?373:513,43+dx,'#1815289a');
 }else{
  // Concentric bends keep the two pedestal tracks on the gallery floor.
  for(const radius of [43,31]){
   const points=[[443,168-radius]];
   for(let i=0;i<=12;i++){
    const angle=i*Math.PI/24;
    points.push([675+Math.round(radius*Math.sin(angle)),168-Math.round(radius*Math.cos(angle))]);
   }
   points.push([675+radius,304],[675+radius+12,320]);
   for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],[u,v]=points[i];
    l(c,x-1,y-1,u-1,v-1,'#2e2530',3);
    l(c,x,y,u,v,'#96755e');
   }
  }
 }
 for(const m of room.props){
  if(m.kind==='lantern')glow(c,m.x,m.y-8,64,'#ffac4f59');
  if(m.kind==='cabinet'||m.kind==='museum-curio')glow(c,m.x,m.y-14,61,'#ffad4d4a');
  if(m.d>0)o(c,m.x+4,m.y+4,Math.round(m.w*.65),Math.max(4,Math.round(m.d*.28)),'#15132552');
 }
 // Keep decoration outside the walk mask and leave both side passages open.
 for(const [x,y] of keep?[[113,222],[783,180]]:[[82,184],[791,179]]){
  drawGreyhavenFixture(c,{x:x-13,y:y-18,w:26,h:18},'plant',x%4);
 }
 // Warm the threshold without painting furniture over walkable tiles.
 for(const dx of [-1,1]){
  const x=room.exit.x-room.origin.x+dx*91;
  glow(c,x,434,64,keep?'#9381ec38':'#ffb85742');
 }
}
const ship={x:251,y:164,heading:-.18,dock:true};
const waterArea={left:0,top:0,width:880,height:580};
function skiff(c,t){
 drawWaterGlints(c,waterArea,seaMask,t,true);
 c.save();c.translate(0,Math.round(2*Math.sin(t)));
 drawSchooner(c,ship,t,5);
 c.restore();
}
export function roomMotion(c,room,s,t){
 if(room.theme==='museum'&&confirmed(s,'plate')&&!done(s)){
  const r=s.confirmed.length===3?80:48;
  for(let i=0;i<44;i++){
   const a=i*Math.PI/22;
   b(c,319+r*Math.cos(a),172+r*Math.sin(a),3,2,'#fcd6908e');
  }
 }
 if(room.theme==='museum'&&!done(s)&&!running(s)){
  b(c,417,172,30,8,ink);b(c,419,172,26,5,'#a3324c');
  o(c,432,168,8,6,gold);b(c,423,171,19,2,light);b(c,431,159,3,5,light);
  if(s?.stage==='ready')glow(c,432,165,30,'#ffa342a0');
 }
 if(room.theme==='harbor'){
  skiff(c,t);
  if(confirmed(s,'manifest'))for(let i=0;i<8;i++){
   const x=245+48*i;
   l(c,x,364,x+5,368,'#f2deae',2);l(c,x+5,368,x,372,'#f2deae',2);
  }
  glow(c,81,46,55,'#ffbe51ab');
  const v=105+Math.round(Math.sin(t*.65)*75);
  for(let i=0;i<220;i++){
   const h=1+Math.floor(i*.12),y=46+Math.floor(i*(v-46)/220);
   b(c,81+i,y-h,1,2*h,'rgba(255,229,147,'+(.21-i*.0009)+')');
  }
  for(let i=0;i<22;i++){
   const x=18+(i*167+Math.round(t*7))%860,y=125+i*47%400;
   o(c,x,y,45+i%4*10,5+i%8,'#a9e6da0c');
  }
  for(const [x,y] of [[410,59],[755,312],[487,452],[279,172]]){
   for(let i=0;i<9;i++)b(c,x-9+Math.round(5*Math.sin(t*2+i)),y+i*4,17-i,1,'#f4cc7447');
  }
 }else{
  for(let i=0;i<42;i++){
   const x=169+i*113%538+Math.round(Math.sin(t+i)*6),y=120+(i*37+Math.floor(t*5))%272;
   if(Math.sin(t*1.5+i)>0)b(c,x,y,2,2,'#ffe0a961');
  }
  if(room.theme==='keep'&&!done(s)){
   c.fillStyle=running(s)&&s.cue?'#6cf9fe35':'#bd98ff20';
   c.beginPath();c.moveTo(441,337);c.lineTo(500,74);c.lineTo(382,74);c.fill();
  }
 }
}
let theater;
function stage(c,s,t,animator,room){
 if(!theater){
  theater=document.createElement('canvas');theater.width=182;theater.height=120;
  const ctx=theater.getContext('2d');ctx.translate(91,108);
  paintInteriorMaterial(ctx,{x:-88,y:-14,w:176,h:24},'panel');
  paintInteriorMaterial(ctx,{x:-79,y:-100,w:158,h:86},'masonry',['#242237','#35344e','#433b52','#4e4761','#705d80','#232339']);
  drawMuseumArch(ctx,-31,-20);drawMuseumArch(ctx,31,-20);
  drawVelvetDrape(ctx,-84,-102,45,90,{pinch:true,shade:1});
  drawVelvetDrape(ctx,39,-102,45,90,{pinch:true,flip:true,shade:1});
  drawVelvetDrape(ctx,-84,-104,168,17,{shade:1});
  for(let i=-78;i<=78;i+=6)b(ctx,i,-86,2,(i%12?4:7),gold);
  for(const x of [-79,79])drawGalleryLantern(ctx,x,-54);
 }
 c.drawImage(theater,-91,-108);
 if(done(s)){
  c.save();c.translate(0,-20);chartDesk(c);c.restore();
 }else{
  const x=Math.round(Math.sin(t*1.6)*6);
  for(const side of [-1,1]){
   if(side===1&&!(running(s)?s.cue:s?.clues.includes('lens')&&!confirmed(s,'lens')))continue;
   const u=x+side*21,v=-57+Math.round(Math.sin(t*2)*3);
   glow(c,u,v,31,'#79e8ff64');
   c.save();c.translate(u,v+20);c.globalAlpha=.68;
   drawCostumeDisplay(c,animator,room,t,'projection'+side);c.restore();
  }
 }
 for(let x=-72;x<=72;x+=12){
  b(c,x-4,-18,9,8,ink);b(c,x-3,-17,7,5,gold);
  b(c,x-2,-17,4,4,light);b(c,x-1,-16,2,2,'#fffde5');
  glow(c,x,-14,15,'#ffbe5b83');
 }
}
const furniture={
 'keep-shelf':'bookcase',wardrobe:'dresser','museum-seat':'bench','keep-seat':'bench',
};
const exhibits=new Map([217,624,558,328,538,638].map((x,i)=>[x,{
 ...HOGWARTS_ORIGIN,type:MUSEUM_EXHIBITS[i%MUSEUM_EXHIBITS.length].type,
}]));
export function caseProp(c,m,s,t,animator,room){
 if(furniture[m.kind]){
  return drawRefinedFurniture(c,{kind:furniture[m.kind],x:-m.w/2,y:-m.d/2,w:m.w,h:m.d});
 }
 const active=running(s);
 switch(m.kind){
 case 'ivy':booksAndIvy(c);break;
 case 'crate':drawAlleyCargoCrate(c,-m.w/2,0,m.w,m.d);break;
 case 'barrel':c.scale(1.4,1.4);drawTownBarrel(c,0,0,18);break;
 case 'caution-rope':
  for(const side of [-1,1]){
   const x=side*m.w/2;
   for(const y of [-44,0]){
    o(c,x,y,6,2,ink);b(c,x-2,y-18,5,19,ink);b(c,x-1,y-17,3,17,gold);
    o(c,x,y-18,3,3,gold);b(c,x-1,y-20,2,2,light);
   }
   const dropped=active||done(s);
   const cord=[[x,-58],[x+side*4,-44],[x+side*6,-32],[x+side*5,-24],[x,dropped?0:-14]];
   for(const [width,color] of [[5,'#481d30'],[3,'#ae384a'],[1,'#ed7966']]){
    const r=(width-1)/2;
    for(let i=1;i<cord.length;i++){
     const [a,bottom]=cord[i-1],[u,v]=cord[i];
     l(c,a-r,bottom-r,u-r,v-r,color,width);
    }
   }
  }
  break;
 case 'lantern':
  if(m.x===412&&((active&&!s.cue)||discoveryMoment(s,t)?.id==='brass'))c.filter='brightness(0.5) saturate(0.2)';
  streetLamp(c,0,0,room.theme==='keep'?'nocturne':'diagon',t);
  break;
 case 'armor':
  if(m.variant||(!active&&!done(s)))return false;
  b(c,-25,-9,50,15,ink);b(c,-22,-7,44,9,'#6c6976');b(c,-22,-7,44,2,'#d5c1ad');
  b(c,-8,-4,16,4,gold);
  break;
 case 'optical-stage':stage(c,s,t,animator,room);break;
 case 'museum-tall-case':case 'museum-curio':case 'cabinet':
  if(m.x===538)armillary(c,true,t);
  else if(m.x===638)booksAndIvy(c);
  else drawMuseumExhibit(c,exhibits.get(m.x));
  break;
 case 'dive-suit':
  for(const x of [-21,21]){b(c,x,-63,6,66,ink);b(c,x+1,-61,2,60,wood);}
  b(c,-26,-65,58,7,ink);b(c,-23,-63,52,2,gold);
  l(c,2,-58,2,-44,gold,2);o(c,3,-41,5,5,gold);o(c,3,-41,3,3,ink);
  if(!active&&!done(s))drawCostumeDisplay(c,animator,room,t,'rack');
  break;
 case 'winch':
  b(c,-18,-13,36,16,ink);b(c,-15,-10,30,8,wood);
  b(c,-14,-25,28,17,ink);for(let j=-11;j<10;j+=3)b(c,j,-22,2,12,'#d5a676');
  wheel(c,9,-18,12,active?t*3:0,gold);break;
 case 'projector':{
  if(m.variant===1){
   b(c,-22,-13,44,18,ink);b(c,-20,-11,40,14,wood);b(c,-19,-10,38,2,gold);
   for(const x of [-18,15])b(c,x,-10,3,12,ink);
   c.translate(0,-16);
  }
  // Cast feet and brass slide under the motor housing.
  for(const x of [-14,8]){
   b(c,x,-5,7,8,ink);b(c,x+1,-4,4,5,'#917069');b(c,x,1,6,1,gold);
  }
  b(c,-17,-9,34,7,ink);b(c,-16,-8,32,4,'#645269');b(c,-15,-8,29,1,'#b29479');
  for(const x of [-12,11])b(c,x,-7,2,2,light);
  b(c,-14,-27,29,20,ink);b(c,-12,-25,25,16,'#834432');
  b(c,-12,-24,24,11,'#bd7145');b(c,-11,-23,22,2,'#e1a056');
  for(let x=2;x<=10;x+=3)b(c,x,-19,2,7,'#492e38');
  o(c,-5,-15,5,5,ink);o(c,-5,-15,3,3,gold);b(c,-6,-17,2,3,light);
  if(m.variant===1){
   b(c,-6,-40,12,14,ink);b(c,-4,-39,8,9,wood);b(c,-6,-41,12,3,cyan);glow(c,0,-42,17,'#91ddff87');
  }else{
  b(c,-21,-22,11,12,ink);b(c,-20,-20,8,8,'#876049');
  b(c,-19,-20,6,2,light);b(c,-24,-24,7,16,ink);b(c,-23,-23,5,14,gold);
  b(c,-23,-21,4,10,'#33627a');b(c,-24,-20,3,8,cyan);
  b(c,-24,-19,2,3,'#ebfffc');glow(c,-23,-16,20,'#91ddff87');}
  for(const x of [-10,10]){
   wheel(c,x,-33,8,t*1.9,'#ceaf85');
   b(c,x-1,-34,3,3,light);
  }
  break;
 }
 case 'harbor-shed':{
  b(c,-36,-74,73,74,ink);
  paintInteriorMaterial(c,{x:-33,y:-70,w:67,h:67},'panel');
  for(const x of [-17,1]){b(c,x,-45,16,44,wood);b(c,x+2,-43,11,39,'#60343a');b(c,x+6,-24,4,3,gold);}
  b(c,-16,-61,32,13,ink);b(c,-13,-59,26,8,'#ffbb62');b(c,-1,-60,2,11,wood);glow(c,0,-54,30,'#ffa7476a');
  for(let i=0;i<20;i++)b(c,-32-i/2,-86+i,65+i,1,i%5?'#35566a':'#6a8a92');
  b(c,-44,-67,89,5,ink);o(c,-27,-30,8,8,'#e36947');o(c,-27,-30,4,4,ink);b(c,-29,-38,4,4,light);b(c,-29,-26,4,4,light);
  break;
 }
 default:return false;
 }
 return true;
}
export function evidence(c,item,room,s,t){
 const found=s?.clues?.includes(item.id),chase=running(s);
 const live=chase&&({museum:['plate'],harbor:[s.cue?'hose':'brass'],keep:['lens','mask','wire']}[room.theme]).includes(item.id);
 c.save();c.translate(item.x-room.origin.x,item.y-room.origin.y);
 o(c,0,0,14,4,'#160f286f');
 if(live)glow(c,0,-7,28,'#ffcf637e');
 switch(item.id){
 case 'plate':
  b(c,-3,-15,6,16,ink);b(c,-9,-2,18,4,gold);b(c,-13,-23,26,15,ink);b(c,-11,-21,22,11,gold);
  b(c,-9,-20,18,8,light);b(c,-6,-18,12,2,wood);b(c,-5,-14,10,1,wood);break;
 case 'grease':
  for(let i=0;i<4;i++)o(c,-9+i*6,-i%2*6,5,3,'#1f2035');b(c,-10,-2,5,1,'#9ebbc8');break;
 case 'thread':
  for(let i=0;i<33;i++)b(c,i-20,Math.sin(i*.32)*4,2,2,'#ff7286');
  b(c,-5,-11,11,12,'#98234c');b(c,-7,-13,15,3,light);b(c,-7,-2,15,3,gold);break;
 case 'manifest':
  b(c,-10,-15,19,18,ink);b(c,-9,-14,17,16,'#ccb074');b(c,-7,-16,18,15,'#ffdf9c');
  for(let y=-13;y<-3;y+=3)b(c,-5,y,10,1,wood);o(c,7,-5,3,3,'#b73a49');break;
 case 'hose':
  for(const [w,col] of [[6,ink],[2,'#597584']])for(let i=0;i<35;i++)b(c,i-19,Math.cos(i*.17)*6-6,w,w,col);
  b(c,13,-4,7,8,gold);b(c,17,-6,3,10,light);break;
 case 'brass':
  b(c,-4,-32,8,35,ink);b(c,-3,-31,4,32,wood);b(c,-6,-33,12,3,gold);c.translate(0,-9);
  b(c,-4,-15,9,17,wood);b(c,-6,-3,18,5,gold);wheel(c,0,-12,10,s?.cue||done(s)?1.1:0,'#ee5741');break;
 case 'wire':
  o(c,0,-5,10,8,ink);o(c,0,-5,8,6,'#a9c7e8');o(c,0,-5,6,4,ink);
  l(c,0,-6,-13,-21,'#e2ddff',2);b(c,-14,-22,7,6,gold);break;
 case 'lens':
  o(c,0,-8,12,10,ink);o(c,0,-8,10,9,gold);o(c,0,-8,8,7,'#397eb1');o(c,2,-6,5,4,cyan);
  l(c,-6,-9,-2,-13,'#ffffff',2);break;
 case 'mask':
  for(const side of [-1,1]){
   o(c,side*6,-10,8,7,'#e1d5e6');o(c,side*6,-10,4,3,ink);
   l(c,side*12,-11,side*18,-17,gold,2);
  }
  b(c,-3,-13,6,12,'#fff3cd');b(c,-1,-6,2,3,'#90515a');break;
 }
 if(live||(!found&&s?.stage==='search'))star(c,0,-29+Math.round(Math.sin(t*3)*2),live?5:3,light);
 c.restore();
}
