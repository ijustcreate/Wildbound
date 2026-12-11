import {renderedEnemyActors} from './editor-render-visibility.mjs';
import {drawMinimapPlayer} from './minimap-player.mjs';
import {drawMinimapTransitionIcon} from './minimap-transition-icon.mjs';
import {placePlayMap,registerPlayMap} from './play-map-layout.mjs';
import {drawActorGameplayFx} from './gameplay-fx.mjs';
import {drawExpeditionCompanion,expeditionCompanionSubjects} from './expedition-companion-art.mjs';
import {drawCastlePrompts,drawRailwayRoomNotice} from './wild-castle-scene.mjs';
import {drawPortalFlash} from './portal-transition.mjs';
import {drawTwilightWorld} from './twilight-reality-art.mjs';
import {drawTwilightMinimapFrame,twilightMapColors} from './twilight-minimap-style.mjs';
import {PLAYER_RENDER_SIZE} from './render-settings.mjs';
import {scoobyCase,scoobyCaseBlocked} from './scooby-case-layout.mjs';
import {compilePixelRecipe} from './pixel-recipe.mjs';
import {drawPixelRecipe} from './pixel-recipe-canvas.mjs';
import museumArmor from '../assets/pixel-recipes/museum-armor-display.pixel.json' with {type:'json'};

const pigments={
 museum:{outside:'#171923',dark:'#241f28',wall:'#4d4545',wallShadow:'#332e36',wallLight:'#ae9073',floor:['#6c6261','#79706b','#86786e','#615858'],mortar:'#50494c',entry:'#4e424b',trim:'#aa8d5d',ink:'#282229',contact:'#211b2570',map:'#9b8978',mapLane:'#b4926d',panel:'#221f2c'},
 harbor:{outside:'#173139',dark:'#182b30',wall:'#5b4740',wallShadow:'#302b2c',wallLight:'#b58c61',floor:['#82674d','#8e7356','#937659','#715845'],mortar:'#48392f',entry:'#394749',trim:'#98a28b',ink:'#252b2b',contact:'#13292b85',map:'#8e765b',mapLane:'#bd986e',panel:'#142b32'},
 keep:{outside:'#191a2a',dark:'#222338',wall:'#555465',wallShadow:'#353646',wallLight:'#95909f',floor:['#585868','#646173','#6e6a7b','#4d4c5f'],mortar:'#393849',entry:'#544b67',trim:'#8e819c',ink:'#242334',contact:'#201c2d80',map:'#837f98',mapLane:'#a2889d',panel:'#221d33'},
};
const detailHash=(x,y)=>{let n=Math.imul(x+77,374761393)^Math.imul(y+3,668265263);n=Math.imul(n^(n>>>13),1274126177);return (n^(n>>>16))>>>0;};
const box=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
function poly(c,color,points){c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();}
const groundCache=new Map();
const museumArmorRecipe=compilePixelRecipe(museumArmor);

function isFloor(room,x,y){return room.walk.some(f=>x>=f.x&&x<f.x+f.w&&y>=f.y&&y<f.y+f.h);}

// Draw wall runs from the union of the walkable rectangles. Connecting corridors
// share their edge, so the art never paints a wall across an open passage.
function wallRuns(room){
 const xs=[...new Set(room.walk.flatMap(f=>[f.x,f.x+f.w]))].sort((a,b)=>a-b);
 const ys=[...new Set(room.walk.flatMap(f=>[f.y,f.y+f.h]))].sort((a,b)=>a-b);
 const north=[],south=[],sides=[];
 for(const y of ys)for(let i=1;i<xs.length;i++){
  const x=(xs[i-1]+xs[i])/2,below=isFloor(room,x,y+1),above=isFloor(room,x,y-1);
  if(below!==above)(below?north:south).push({x:xs[i-1],y,length:xs[i]-xs[i-1]});
 }
 for(const x of xs)for(let i=1;i<ys.length;i++){
  const y=(ys[i-1]+ys[i])/2,right=isFloor(room,x+1,y),left=isFloor(room,x-1,y);
  if(right!==left)sides.push({x,y:ys[i-1],length:ys[i]-ys[i-1],right});
 }
 return {north,south,sides};
}

function stoneFloor(c,p,f){
 c.save();c.beginPath();c.rect(f.x,f.y,f.w,f.h);c.clip();
 const quay=f.material==='quay',w=quay?40:34,h=quay?20:24;
 for(let y=Math.floor(f.y/h)*h;y<f.y+f.h;y+=h)for(let x=Math.floor(f.x/w)*w-w+(Math.round(y/h)%2)*Math.ceil(w/2);x<f.x+f.w;x+=w){
  const v=detailHash(x,y);
  box(c,x,y,w,h,quay?'#3d4345':p.mortar);
  box(c,x+2,y+2,w-2,h-2,quay?['#6e706a','#75776d','#646e68','#59615a'][v%4]:p.floor[v%4]);
  box(c,x+3,y+2,w-5,2,quay?'#a0a19642':'#e2c3a038');
  if(v%4===1){box(c,x+7,y+11,7+v%6,2,p.mortar+'68');box(c,x+14,y+13,7,2,p.mortar+'68');}
  if(v%5===0){box(c,x+5+v%13,y+6,4,2,'#dbd5ad44');box(c,x+12,y+10,2,3,'#dbd5ad29');}
  if(v%6===1){box(c,x+w-12,y+h-5,10,2,'#ddd3bd28');box(c,x+w-5,y+h-9,2,4,'#ddd3bd28');}
 }
 c.restore();
}

function woodFloor(c,p,f){
 c.save();c.beginPath();c.rect(f.x,f.y,f.w,f.h);c.clip();
 for(let y=Math.floor(f.y/14)*14;y<f.y+f.h;y+=14){
  const v=detailHash(f.x,y),offset=(v%7)*12;
  box(c,f.x,y,f.w,14,p.mortar);
  box(c,f.x,y+2,f.w,11,p.floor[v%4]);
  box(c,f.x,y+2,f.w,2,'#b88e624a');
  for(let x=f.x-90+offset;x<f.x+f.w;x+=98){
   box(c,x,y+2,2,11,'#4e3d36');box(c,x+4,y+6,2,2,'#302f2a');box(c,x-5,y+8,2,2,'#302f2a');
   box(c,x+14,y+7+(v%3)*2,25+v%16,1,'#4f3e354f');
  }
 }
 c.restore();
}

function sea(c,room,p){
 box(c,0,0,room.width,room.height,p.outside);
 for(let y=12;y<room.height;y+=11)for(let x=10;x<room.width;x+=17){
  const n=detailHash(x,y);
  if(n%4===0)box(c,x+n%10,y,9+n%24,2,n%3===0?'#315758':'#254449');
 }
 for(const f of room.walk){
  box(c,f.x-10,f.y-7,f.w+20,f.h+20,'#285459');
  box(c,f.x-5,f.y-4,f.w+10,f.h+14,'#142c31');
 }
}

function wallSurface(c,p,room){
 const {north,south,sides}=wallRuns(room),harbor=room.theme==='harbor';
 for(const {x,y,length} of north){
  if(harbor){
   box(c,x,y-9,length,9,'#3c3730');box(c,x,y-8,length,2,'#a2916f');
   for(let bx=x+6;bx<x+length-5;bx+=32){box(c,bx,y-16,4,14,'#322c28');box(c,bx+1,y-16,2,9,'#9c8267');}
   continue;
  }
  box(c,x-3,y-34,length+6,36,p.wallShadow);
  box(c,x,y-29,length,25,p.wall);
  for(let px=x+7;px<x+length-11;px+=32){
   box(c,px,y-25,21,15,p.wallShadow);box(c,px+2,y-23,17,10,p.wall);
   box(c,px+2,y-23,12,2,p.wallLight+'77');
  }
  box(c,x,y-34,length,4,p.wallLight);box(c,x,y-4,length,3,p.trim);
 }
 for(const {x,y,length} of south){
  box(c,x,y,length,harbor?12:9,p.wallShadow);
  box(c,x,y,length,3,p.trim);
  for(let px=x+8;px<x+length-8;px+=26)box(c,px,y+4,2,harbor?13:4,p.wallLight+'82');
 }
 for(const {x,y,length,right} of sides){
  const at=x+(right?-5:0);
  box(c,at,y,5,length,p.wallShadow);box(c,at+1,y,2,length,p.trim+'a0');
  for(let py=y+8;py<y+length-4;py+=24)box(c,at,py,4,2,p.wallLight+'80');
 }
}

function floorDress(c,room,p){
 switch(room.theme){
 case 'museum': {
  const x=367,y=146,w=130,h=285;
  poly(c,'#38282f',[[x+9,y],[x+w-9,y],[x+w,y+9],[x+w,y+h-9],[x+w-9,y+h],[x+9,y+h],[x,y+h-9],[x,y+9]]);
  box(c,x+5,y+7,w-10,h-14,'#65414a');box(c,x+13,y+13,w-26,h-26,'#734b54');
  for(const at of [x+8,x+w-11]){
   box(c,at,y+10,3,h-20,'#b49062');
   for(let py=y+24;py<y+h-17;py+=17)box(c,at-2,py,7,2,'#d3ad73');
  }
  for(let r=0;r<4;r++){const q=y+54+r*58;poly(c,'#96666a',[[432,q-15],[447,q],[432,q+15],[417,q]]);poly(c,'#603e48',[[432,q-9],[440,q],[432,q+9],[424,q]]);}
  for(const rail of [379,483]){
   box(c,rail,125,2,54,'#28202a7e');box(c,rail+2,125,2,51,'#ccb0877d');
   for(let q=132;q<170;q+=11)box(c,rail-3,q,8,2,'#b39c6c');
  }
  break;
 }
 case 'harbor':
  for(let i=0;i<5;i++){
   const x=222+i*92;
   box(c,x,338,52,3,'#b48c5975');box(c,x,343,26,2,'#b48c594f');
   for(let k=0;k<3;k++)box(c,x+7+k*14,367,3,76,'#d3bb8464');
  }
  break;
 case 'keep':
  for(let y=133;y<402;y+=29){box(c,406,y,67,2,'#a58ba271');box(c,415,y+5,51,2,'#282338');}
  poly(c,'#333348',[[433,235],[461,235],[482,259],[480,299],[445,320],[410,299],[408,260]]);
  poly(c,'#766c88',[[445,249],[468,277],[445,299],[423,277]]);
  poly(c,'#534966',[[445,258],[458,277],[445,290],[433,277]]);
  poly(c,'#b795c323',[[704,325],[467,134],[437,138],[668,333]]);
  poly(c,'#ddc6de20',[[695,325],[461,136],[453,137],[686,328]]);
  break;
 }
}

function mountedOrnaments(c,room){
 if(room.theme==='harbor')return;
 const museum=room.theme==='museum';
 const points=museum?[[182,86],[280,86],[552,86],[652,86]]:[[231,109],[289,109],[580,109],[688,109]];
 for(const [index,[x,y]] of points.entries()){
  if(museum){
   box(c,x-16,y-29,34,32,'#2e252b');box(c,x-14,y-28,29,27,'#b39468');box(c,x-12,y-26,25,22,'#634938');
   box(c,x-10,y-24,21,18,'#525569');
   poly(c,index%2?'#778482':'#927260',[[x-10,y-8],[x-8,y-16],[x-3,y-13],[x+3,y-20],[x+10,y-13],[x+10,y-7]]);
   box(c,x-12,y-27,24,2,'#d3b27c');box(c,x-8,y-3,16,2,'#b29874');
  }else{
   box(c,x-14,y-25,28,4,'#a190a9');box(c,x-17,y-24,4,3,'#6e617b');box(c,x+13,y-24,4,3,'#6e617b');
   poly(c,'#443b56',[[x-12,y-21],[x+12,y-21],[x+12,y+12],[x+2,y+8],[x-12,y+15]]);
   poly(c,'#6d5877',[[x-9,y-20],[x+9,y-20],[x+9,y+7],[x+1,y+4],[x-9,y+10]]);
   poly(c,'#b299b9',[[x,y-13],[x+4,y-6],[x,y+1],[x-4,y-6]]);
  }
 }
}

function roomRaster(room,p){
 if(groundCache.has(room.id))return groundCache.get(room.id);
 const bitmap=document.createElement('canvas');bitmap.width=room.width/2;bitmap.height=room.height/2;
 const c=bitmap.getContext('2d');c.scale(.5,.5);c.imageSmoothingEnabled=false;
 if(room.theme==='harbor')sea(c,room,p);
 else{
  box(c,0,0,room.width,room.height,p.outside);
  for(let y=10;y<room.height;y+=20)for(let x=8;x<room.width;x+=22){
   const n=detailHash(x,y);if(n%6===0)box(c,x+n%10,y,4+n%12,2,p.dark);
  }
 }
 for(const f of room.walk){
  if(f.material==='dock')woodFloor(c,p,f);
  else stoneFloor(c,p,f);
  if(f.material==='entry')box(c,f.x+5,f.y+7,f.w-10,f.h-7,p.entry+'65');
 }
 floorDress(c,room,p);wallSurface(c,p,room);mountedOrnaments(c,room);
 groundCache.set(room.id,bitmap);return bitmap;
}

function lamp(c,p,time){
 const sway=Math.sin(time*6)+Math.sin(time*13)*.4,glow=.11+sway*.013;
 for(const [r,a] of [[43,.2],[32,.3],[21,.42]]){
  c.globalAlpha=glow*a*4;
  poly(c,'#e1a857',[[-r,-10],[-r*.65,-25],[r*.65,-25],[r,-10],[r*.54,4],[-r*.54,4]]);
 }
 c.globalAlpha=1;
 box(c,-4,-20,8,24,p.ink);box(c,-1,-20,3,22,p.wallLight);box(c,-8,-33,16,14,'#392d29');
 box(c,-5,-31,10,9,'#e8a952');box(c,-4,-30,8,7,'#fbd487');box(c,-4,-29,2,4,'#fff0ad');
 box(c,-9,-35,18,3,'#5d4836');box(c,-3,-38,6,3,'#a58b51');box(c,-8,-21,16,2,'#9d754c');
}

function chest(c,w,h,variant){
 box(c,-w/2,-h,w,h+4,'#342923');box(c,-w/2+2,-h+4,w-4,h-1,variant?'#6f5140':'#795942');
 poly(c,variant?'#9a785c':'#b18a5a',[[-w/2,-h],[-w/2+7,-h-8],[w/2+5,-h-8],[w/2,-h]]);
 box(c,-w/2+4,-h+7,w-8,3,'#9e7851');box(c,-w/2+4,-h+14,w-8,2,'#4d372b');
 for(const x of [-w/2+7,w/2-9]){box(c,x,-h+1,4,h-2,'#45372b');box(c,x+1,-h+5,2,3,'#c0a879');}
}

function displayCase(c,w,variant,tall=false){
 const h=tall?57:36;
 chest(c,w,20,variant);
 box(c,-w/2+3,-h-13,w-6,h-2,'#2b343a');box(c,-w/2+6,-h-10,w-12,h-8,'#64767a');
 box(c,-w/2+8,-h-8,w-16,2,'#a8b5ab');box(c,-w/2+9,-h-6,3,h-16,'#8ea4a2');
 box(c,-w/2+8,-23,w-16,4,'#a48c67');
 if(variant){
  poly(c,'#55464f',[[-13,-26],[-11,-38],[-4,-46],[7,-47],[12,-40],[11,-25]]);
  box(c,-10,-35,15,4,'#bba073');box(c,-4,-45,12,4,'#c6a976');box(c,5,-32,4,6,'#c5a676');
 }else{
  poly(c,'#5d614b',[[-12,-25],[-14,-36],[-8,-46],[-1,-47],[6,-41],[9,-25]]);
  box(c,-6,-40,12,5,'#b6ad79');box(c,-5,-48,7,4,'#caba8d');
 }
 for(const x of [-w/2+4,w/2-7])box(c,x,-h-13,4,h,'#b28d62');
 box(c,-w/2+4,-h-12,w-7,3,'#c3a46e');box(c,w/2-15,-h-7,2,18,'#b5c1ba');
}

function armor(c,variant){
 if(!variant){
  // Stepped steel plates, visor and grounded sword share one fixed pedestal pivot.
  c.save();c.scale(2,2);drawPixelRecipe(c,museumArmorRecipe,0);c.restore();
  return;
 }
 poly(c,'#3a3843',[[-24,0],[-19,-9],[18,-9],[23,0],[20,9],[-21,9]]);
 box(c,-17,-7,34,6,'#777180');box(c,-13,-5,27,2,'#9f96a0');
 box(c,-12,-31,8,24,'#373a47');box(c,5,-31,8,24,'#333644');
 box(c,-11,-29,6,15,'#909a9d');box(c,6,-29,5,15,'#7a868a');
 box(c,-14,-10,11,5,'#697582');box(c,4,-10,12,5,'#697582');
 poly(c,'#343846',[[-18,-57],[-12,-64],[12,-64],[20,-54],[14,-33],[-13,-34]]);
 poly(c,'#859296',[[-13,-57],[10,-58],[14,-51],[9,-40],[-9,-41]]);
 box(c,-12,-55,23,3,'#bbbab0');box(c,-9,-46,19,3,'#646e78');
 for(const side of [-1,1]){
  poly(c,'#4c5960',[[side*9,-62],[side*21,-61],[side*25,-54],[side*17,-49],[side*9,-51]]);
  box(c,side*17-3,-49,7,17,'#586570');box(c,side*17-2,-46,3,9,'#9ea7a3');
 }
 poly(c,'#343945',[[-11,-65],[-12,-77],[-6,-85],[6,-85],[11,-79],[11,-63]]);
 poly(c,'#939ea0',[[-8,-67],[-9,-76],[-4,-82],[5,-82],[8,-76],[8,-67]]);
 box(c,-8,-73,17,5,'#3c4350');box(c,-6,-72,3,2,'#ad96bd');
 box(c,-6,-79,6,2,'#d7d9c6');
 poly(c,'#96869b',[[1,-85],[8,-88],[14,-92],[19,-89],[13,-86],[9,-82]]);
 box(c,21,-63,3,40,'#b2aaa1');box(c,18,-42,9,3,'#a4875d');
}

function diver(c,time){
 box(c,-14,-33,11,28,'#322b29');box(c,4,-33,10,28,'#362d29');
 box(c,-13,-30,8,21,'#655342');box(c,6,-30,6,21,'#726152');
 box(c,-17,-7,15,6,'#7f6248');box(c,4,-7,15,6,'#725947');
 poly(c,'#3a2e29',[[-15,-55],[-8,-62],[12,-62],[21,-51],[17,-35],[-15,-34]]);
 box(c,-12,-55,27,18,'#82735a');box(c,-10,-52,20,3,'#ab8e65');
 for(const x of [-20,15]){box(c,x,-54,8,23,'#4c3b32');box(c,x+2,-52,4,13,'#8d6a53');}
 poly(c,'#392d2c',[[-16,-62],[-21,-70],[-18,-82],[-10,-88],[9,-88],[18,-81],[20,-69],[15,-61]]);
 poly(c,'#ab7443',[[-12,-63],[-17,-72],[-14,-81],[-8,-85],[8,-85],[15,-79],[16,-70],[11,-64]]);
 box(c,-9,-84,15,3,'#e3b76f');box(c,-10,-78,19,13,'#3e3b34');box(c,-7,-76,13,8,'#529093');
 box(c,-6,-76,8,2,Math.sin(time*2)>.65?'#f4dfab':'#abd0bf');box(c,4,-73,3,3,'#406f78');
 box(c,13,-73,8,5,'#d39d59');box(c,20,-70,4,15,'#4b3b37');box(c,24,-51,13,4,'#596056');
}

function stage(c,time){
 box(c,-85,-15,170,25,'#373243');box(c,-81,-18,162,17,'#6a6477');box(c,-76,-16,152,3,'#b4a3ab');
 for(const x of [-77,71]){box(c,x,-96,8,84,'#4e444f');box(c,x+2,-94,2,77,'#a69a9d');}
 poly(c,'#262638',[[-75,-97],[-55,-106],[52,-106],[80,-96],[79,-88],[-75,-88]]);
 box(c,-68,-99,137,4,'#967c83');box(c,-54,-95,110,4,'#715871');
 box(c,-62,-87,123,63,'#303147');box(c,-58,-83,113,55,'#4b4b69');
 for(const x of [-55,-52,46,51])box(c,x,-83,3,56,'#8a758f');
 const drift=Math.round(Math.sin(time*1.3)*4);
 c.save();c.translate(drift,0);c.globalAlpha=.63;
 poly(c,'#987fa8',[[0,-76],[12,-70],[13,-57],[29,-33],[14,-29],[3,-34],[-5,-29],[-26,-33],[-13,-55],[-11,-69]]);
 poly(c,'#c2b3d2',[[0,-71],[7,-66],[5,-53],[-5,-51],[-7,-65]]);
 box(c,-4,-65,2,2,'#514664');box(c,3,-65,2,2,'#514664');c.restore();
}

function barrel(c,variant){
 poly(c,'#342c29',[[-12,-29],[-15,-19],[-13,0],[-8,5],[8,5],[13,0],[15,-19],[12,-29]]);
 poly(c,variant?'#80654f':'#9a714b',[[-10,-28],[-13,-18],[-11,-1],[-7,3],[8,3],[11,-2],[12,-18],[9,-28]]);
 poly(c,'#ad946b',[[-12,-28],[-8,-32],[9,-32],[12,-28],[8,-24],[-8,-24]]);
 for(const x of [-6,0,5])box(c,x,-22,2,23,'#594438');
 for(const y of [-19,-5]){box(c,-13,y,26,3,'#3e3b36');box(c,-10,y,19,1,'#a0a390');}
}

function coil(c,variant){
 const hue=variant?'#82738b':'#b29767';
 for(let i=0;i<4;i++){
  const d=i*3;poly(c,i%2?hue:'#514542',[[-13+d,-2],[-9+d,-6],[10-d,-6],[14-d,-1],[11-d,5],[-10+d,5]]);
 }
 box(c,2,1,17,2,hue);box(c,17,-6,4,9,hue);
}

function plotProp(c,p,mark,time){
 const {w,d,kind,variant}=mark;
 if(d){poly(c,p.contact,[[-w*.59,-4],[w*.55,-4],[w*.65,2],[w*.47,8],[-w*.5,8],[-w*.65,3]]);}
 switch(kind){
 case 'armor':armor(c,variant);break;
 case 'dive-suit':diver(c,time);break;
 case 'optical-stage':stage(c,time);break;
 case 'lantern':lamp(c,p,time);break;
 case 'cabinet':case 'museum-curio':case 'museum-tall-case':displayCase(c,w,variant,kind==='museum-tall-case');break;
 case 'crate':chest(c,w,22,variant);break;
 case 'barrel':barrel(c,variant);break;
 case 'coil':coil(c,variant);break;
 case 'museum-seat':case 'keep-seat':
  box(c,-w/2,-19,w,18,p.ink);box(c,-w/2+2,-17,w-4,10,p.wallLight);box(c,-w/2+4,-14,w-8,5,p.wall);
  box(c,-w/2+4,-6,4,9,p.ink);box(c,w/2-8,-6,4,9,p.ink);break;
 case 'vase':
  poly(c,p.ink,[[-12,-7],[-10,-18],[-6,-24],[-7,-33],[7,-33],[6,-24],[10,-18],[12,-7],[6,0],[-7,0]]);
  poly(c,variant?'#7d6584':'#a46b63',[[-9,-7],[-8,-16],[-4,-23],[-5,-30],[5,-30],[4,-23],[8,-16],[9,-7],[5,-3],[-5,-3]]);
  box(c,-6,-16,12,2,'#caa181');box(c,-5,-12,9,2,'#b99480');break;
 case 'wardrobe':case 'harbor-shed':case 'keep-shelf':{
  const h=kind==='harbor-shed'?85:kind==='wardrobe'?64:51;
  box(c,-w/2,-h,w,h+1,p.ink);box(c,-w/2+3,-h+5,w-6,h-8,p.wallShadow);
  for(let x=-w/2+7;x<w/2-5;x+=11){box(c,x,-h+8,9,h-14,p.wall);box(c,x,-h+8,2,h-14,p.trim+'90');}
  box(c,-w/2+3,-h+6,w-6,4,p.wallLight);box(c,-w/2+2,-10,w-4,4,p.wallLight);
  if(kind==='harbor-shed')poly(c,'#465457',[[-w/2-10,-h+6],[-w/2+2,-h-9],[w/2-1,-h-9],[w/2+10,-h+6]]);
  break;
 }
 case 'winch':case 'projector':{
  box(c,-w/2,-17,w,19,p.ink);box(c,-w/2+3,-15,w-6,12,p.wallLight);box(c,-17,-29,25,16,'#3a3d44');
  box(c,-13,-26,17,10,'#788285');box(c,-10,-25,3,6,'#c2c0aa');box(c,8,-25,11,6,'#6a5460');
  box(c,17,-23,5,3,kind==='projector'?'#b8b2dc':'#be965a');break;
 }
 case 'mooring':
  box(c,-6,-15,12,18,p.ink);box(c,-4,-15,4,16,p.wallLight);box(c,-8,-16,16,4,p.wallShadow);break;
 case 'net':
  c.save();c.globalAlpha=.68;
  for(let i=0;i<5;i++)poly(c,'#a9966f',[[-w/2+i*8,-9],[-w/2+i*8+2,-10],[-5+i*9,7],[-7+i*9,8]]);
  for(let j=0;j<4;j++)box(c,-w/2+5+j*4,-8+j*4,w-10-j*4,1,'#ceb88a');c.restore();break;
 case 'caution-rope':
  for(const x of [-w/2,w/2]){box(c,x-4,-18,8,22,p.ink);box(c,x-2,-17,4,20,'#b69258');}
  poly(c,'#9c5058',[[-w/2,-15],[-w/4,-10],[w/4,-10],[w/2,-15],[w/2,-12],[w/4,-6],[-w/4,-6],[-w/2,-12]]);break;
 }
}

function paintEvidence(c,room,item,time){
 c.save();c.translate(item.x-room.origin.x,item.y-room.origin.y);
 const pulse=.72+Math.sin(time*3+item.x)*.13;
 c.globalAlpha=.22;poly(c,'#e9c477',[[-13,0],[-6,-5],[7,-5],[13,0],[6,5],[-6,5]]);c.globalAlpha=1;
 const scrap=['plate','manifest','mask'].includes(item.id);
 if(scrap){
  poly(c,'#392f32',[[-8,-4],[-3,-9],[8,-7],[8,2],[3,5],[-8,2]]);
  poly(c,item.id==='mask'?'#aba2bb':'#e0be84',[[-6,-4],[-3,-7],[6,-6],[6,1],[2,3],[-6,1]]);
  box(c,-3,-4,6,1,'#67555c');box(c,-3,-2,4,1,'#775b52');
 }else if(item.id==='wire'||item.id==='hose'||item.id==='thread'){
  c.scale(.67,.67);coil(c,item.id==='thread');
 }else{
  poly(c,'#3d332d',[[-8,-2],[-6,-7],[4,-8],[8,-4],[7,3],[-3,4]]);
  box(c,-4,-6,9,5,item.id==='lens'?'#98b9c2':'#c6a270');
  box(c,0,-7,4,2,item.id==='lens'?'#e2edc9':'#edca85');
 }
 c.globalAlpha=pulse;box(c,-1,-13,2,4,'#fce3a0');box(c,-3,-12,6,2,'#fce3a0');c.restore();
}

function drawExit(c,room,p,time){
 const x=room.exit.x-room.origin.x,y=room.exit.y-room.origin.y;
 c.save();c.translate(x,y);const a=Math.round(154+Math.sin(time*3)*25).toString(16).padStart(2,'0');
 poly(c,p.wallShadow,[[-38,8],[-38,-37],[-27,-50],[27,-50],[38,-37],[38,8]]);
 poly(c,p.wallLight,[[-31,5],[-31,-34],[-22,-43],[22,-43],[31,-34],[31,5]]);
 poly(c,p.ink,[[-24,4],[-24,-32],[-17,-38],[17,-38],[24,-32],[24,4]]);
 poly(c,`#80c6b5${a}`,[[-20,3],[-20,-28],[-14,-35],[14,-35],[20,-28],[20,3],[-16,3],[-16,-26],[-11,-30],[11,-30],[16,-26],[16,3]]);
 box(c,-39,5,78,4,p.trim);box(c,-19,8,38,2,'#9dceb599');
 c.restore();
}

function harborAtmosphere(c,room,t){
 for(let i=0;i<17;i++){
  const x=(71*i+Math.floor(t*(i%2===0?9:5)))%room.width,y=54+(i*67)%470;
  if(isFloor(room,x+18,y))continue;
  box(c,x,y,14+i%4*6,2,'#82aba34d');box(c,x+11,y+4,22,1,'#698d8855');
 }
 for(const [i,[atX,y]] of [[48,124],[245,114],[552,197],[736,192],[35,491],[654,527]].entries()){
  const x=atX+Math.round(Math.sin(t*.36+i*2)*22),length=85+i%3*24;
  poly(c,'#85b3ae15',[[x-16,y+3],[x+8,y-5],[x+length-21,y-5],[x+length,y],[x+length-12,y+8],[x+17,y+10]]);
  box(c,x+8,y+2,length-21,2,'#8ebdb528');box(c,x+18,y+5,length-37,1,'#adccc627');
 }
}

function chaseCostume(actor,room){
 if(actor.scoobyCaseBoss!==room.id)return actor;
 if(room.theme==='museum')return {...actor,sprite:'player',scoobyCaseCostume:'knight',
  equipment:{head:'moon_helm',shoulders:'moon_shoulders',chest:'succubus_cuirass',gloves:'iron_gauntlets',pants:'banshee_legguards',hand1:'iron_sword'},
  appearance:{skin:'#7e777c',shirt:'#484656',pants:'#424756',shoes:'#302f3a',hair:'none',build:'broad'}};
 if(room.theme==='harbor')return {...actor,sprite:'player',scoobyCaseCostume:'diver',
  equipment:{hand1:'alley_ashwood_wand'},
  appearance:{skin:'#9a7e66',shirt:'#8b765c',pants:'#68584b',shoes:'#4f3c33',hair:'none',build:'broad'}};
 return {...actor,appearance:{skin:'#8b899f',shirt:'#c6bbcf',pants:'#79708d',shoes:'#695871',eyeColor:'#d6c6f3',hair:'none'}};
}

export function drawScoobyCaseMap(renderer,g,w,h){
 const room=scoobyCase(g.trainTest?.design.activeRoom);
 if(!room||renderer.splitChild)return false;
 const c=renderer.ctx,p=pigments[room.theme],mw=Math.min(112,Math.round(w*.26)),scale=mw/room.width,mh=room.height*scale;
 const twilight=g.trainTest.activeTwilightReality===true,ink=twilightMapColors;
 const {x,y}=placePlayMap(renderer,w,h,mw,mh,{above:17,below:23});
 const xAt=wx=>x+(wx-room.origin.x)*scale,yAt=wy=>y+(wy-room.origin.y)*scale;
 registerPlayMap(renderer,{x,y,w:mw,h:mh},{left:room.origin.x,top:room.origin.y,width:room.width,height:room.height},
  {room:room.id,contains:(wx,wy)=>!scoobyCaseBlocked(room.id,wx,wy)});
 c.save();box(c,x-3,y-16,mw+6,mh+19,twilight?ink.panel:p.panel);box(c,x-2,y-16,mw+4,1,twilight?ink.trim:p.trim);
 box(c,x,y,mw,mh,twilight?ink.void:p.dark);
 const floor=twilight?ink.floor:p.map,lane=twilight?ink.path:p.mapLane;
 for(const f of room.walk)box(c,x+f.x*scale,y+f.y*scale,f.w*scale,f.h*scale,f.material==='entry'?lane:floor);
 for(const f of room.props.filter(f=>f.d>0))box(c,x+(f.x-f.w/2)*scale,y+(f.y-f.d/2)*scale,f.w*scale,f.d*scale,twilight?ink.rock:p.wallShadow);
 drawMinimapTransitionIcon(c,xAt(room.exit.x),yAt(room.exit.y),'door',.82,twilight);
 for(const player of [...g.players].reverse())if(!player.room)drawMinimapPlayer(c,xAt(player.x),yAt(player.y),player,.8);
 c.fillStyle=twilight?ink.title:'#eee0c6';c.font='600 8px system-ui';c.textAlign='center';c.fillText(room.name,x+mw/2,y-5,mw);c.restore();
 if(twilight)drawTwilightMinimapFrame(c,x-3,y-16,mw+6,mh+19,g.trainTest.time);
 return true;
}

export function drawScoobyCaseScene(renderer,g,w,h,bounds,party,actors,promptFor){
 const room=scoobyCase(g.trainTest.design.activeRoom),p=pigments[room.theme],c=renderer.ctx;
 const time=g.trainTest.time;
 c.save();c.translate(room.origin.x,room.origin.y);c.imageSmoothingEnabled=false;
 c.drawImage(roomRaster(room,p),0,0,room.width,room.height);
 if(room.theme==='harbor')harborAtmosphere(c,room,time);
 for(const clue of room.clues)paintEvidence(c,room,clue,time);
 c.restore();
 renderer.drawWorldLoot(g,w,h);renderer.drawCombatGround(g,w,h);
 const people=[...party,...actors,...renderedEnemyActors(g)].filter(a=>!a.room&&!a.controlledBy);
 const companions=expeditionCompanionSubjects(g);
 const subjects=[{exit:true,depth:room.exit.y},...people.map(actor=>({actor,depth:actor.y})),
  ...room.props.map(prop=>({prop,depth:room.origin.y+prop.y})),...companions].sort((a,b)=>a.depth-b.depth);
 for(const s of subjects){
  if(s.depth<bounds.top-160||s.depth>bounds.bottom+100)continue;
  if(s.companion){drawExpeditionCompanion(c,s.companion,g.time,PLAYER_RENDER_SIZE);continue;}
  if(s.actor){
   const a=chaseCostume(s.actor,room),size=a.size||PLAYER_RENDER_SIZE;
   c.save();c.translate(Math.round(a.x),Math.round(a.y));poly(c,p.contact,[[-12,-1],[8,-1],[12,3],[5,6],[-9,5]]);c.restore();
   drawActorGameplayFx(c,g,a,size,'back');renderer.animator.draw(c,a,g.time,size);drawActorGameplayFx(c,g,a,size,'front');
   continue;
  }
  c.save();c.translate(room.origin.x,room.origin.y);
  if(s.exit)drawExit(c,room,p,time);
  else{c.translate(s.prop.x,s.prop.y);plotProp(c,p,s.prop,time);}
  c.restore();
 }
 renderer.drawCombatProjectiles(g,w,h);renderer.drawCombatEffects(g);
 c.restore();drawTwilightWorld(renderer,g,w,h);drawScoobyCaseMap(renderer,g,w,h);
 drawCastlePrompts(c,renderer,w,h,party.map(player=>({player,prompt:promptFor(g,player)})));
 drawRailwayRoomNotice(c,renderer,g.trainTest,w,h);drawPortalFlash(c,g,w,h,renderer.cameraOwnerIds);
}
