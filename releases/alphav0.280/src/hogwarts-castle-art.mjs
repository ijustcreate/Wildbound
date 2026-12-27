import {CASTLE_PLAN_SIZE, CASTLE_SCALE, CASTLE_COAST, CASTLE_CLIFFS, CASTLE_ROOFS} from './hogwarts-castle-plans.mjs';
import {forestHash as hash} from './forest-landscape.mjs';
import {castleFurniture,drawCastleMaterial,drawCastleRunner} from './wild-castle-interior-art.mjs';
import {paintHogwartsStair} from './hogwarts-stair-art.mjs';
import {paintHogwartsWayfinding} from './hogwarts-wayfinding.mjs';
import {drawHogwartsWallShade,paintHogwartsThresholds} from './hogwarts-castle-architecture.mjs';
import {drawGreyhavenFixture} from './wild-castle-furniture-stacks.mjs';
import {drawCastleStack} from './wild-castle-stack.mjs';
import {drawHogwartsLibraryFixture} from './hogwarts-library-fixtures.mjs';
import {paintHogwartsServiceFixture} from './hogwarts-service-fixtures-art.mjs';
import {paintAstronomyTowerFixture,paintAstronomyTowerFloor} from './hogwarts-astronomy-tower-art.mjs';
import {duellingClubFixtures,paintDuellingClubFloor,paintDuellingClubSubject} from './hogwarts-duelling-club-art.mjs';
import {paintPotionsClassroomFloor,paintPotionsClassroomSubject} from './hogwarts-potions-classroom-art.mjs';
import {potionsClassroomFixtures} from './hogwarts-potions-classroom.mjs';

const materials = {
  water: ['#142a39','#1b3945','#214655','#285966','#316f76','#429091'],
  grass: ['#293e33','#374e37','#425b3c','#506842','#627747','#78864f'],
  gravel: ['#746249','#85714e','#93805d','#a59267','#b29e72','#c4ae82'],
  rock: ['#333b40','#41494b','#4d5552','#555d57','#646960','#767967'],
  stone: ['#4e4b48','#605b52','#696359','#756c5e','#827965','#988a70'],
  marble: ['#595852','#6a655f','#746e62','#807669','#918375','#a69680'],
  oak: ['#48362c','#574133','#654b38','#73543e','#815f46','#97724f'],
  roof: ['#202e39','#293c49','#344b58','#395461','#46626c','#607b80'],
  greenhouse: ['#293f40','#364e4c','#435c57','#527069','#658379','#82968a'],
  bridge: ['#382c29','#4c3a30','#604431','#7d5639','#977047','#b48756'],
  viaduct: ['#464748','#535552','#60615a','#6b6b60','#7f7c70','#979281'],
};
const tiles=new Map(), floorLayers=new Map(), nativeTiles=new Map();
let terrainLayer=null;
const block=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));};
function trace(c,{type,x1,y1,x2,y2,x,y,rx,ry,points}) {
  c.beginPath();
  if(type==='rect') c.rect(x1,y1,x2-x1,y2-y1);
  else if(type==='circle') c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  else {
    c.moveTo(...points[0]);
    for(let i=1;i<points.length;i++) c.lineTo(...points[i]);
    c.closePath();
  }
}
function traceLine(c,points) {
  c.beginPath();c.moveTo(...points[0]);
  for(let i=1;i<points.length;i++) c.lineTo(...points[i]);
}
function stroke(c,color,width) {c.strokeStyle=color;c.lineWidth=width;c.stroke();}
function fill(c,color) {c.fillStyle=color;c.fill();}
function ellipse(c,x,y,rx,ry,color) {c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);fill(c,color);}
function poly(c,points,color) {traceLine(c,points);c.closePath();fill(c,color);}
function canvas(w,h=w) {
  const layer=document.createElement('canvas');layer.width=w;layer.height=h;
  const ctx=layer.getContext('2d');ctx.imageSmoothingEnabled=false;
  return {layer,ctx};
}

function materialTile(kind) {
  if(tiles.has(kind)) return tiles.get(kind);
  const {layer,ctx}=canvas(256), colors=materials[kind];
  const organic=['grass','water','rock','gravel'].includes(kind);
  const wood=kind==='oak'||kind==='bridge';
  block(ctx,0,0,256,256,colors[wood?1:2]);
  if(organic) {
    for(let y=0;y<256;y+=4) for(let x=0;x<256;x+=4) {
      const roll=hash(x+91,y-29), broad=hash(Math.floor(x/32),Math.floor(y/32));
      if(kind==='water') {
        if(roll>.92)block(ctx,x,y,6+Math.floor(broad*13),1,colors[3+Number(roll>.99)]);
        if(roll<.15)block(ctx,x,y,5,3,colors[1]);
      } else if(kind==='rock' && roll<.2) {
        block(ctx,x,y,5+Math.floor(broad*8),4,colors[Math.floor(hash(x,y)*4)]);
        block(ctx,x,y,4,1,colors[4]);
      } else if(kind!=='rock') {
        block(ctx,x,y,4,4,colors[1+Math.floor((broad*.5+roll*.5)*4)]);
        if(roll>.78){block(ctx,x,y,1,3,colors[5]);block(ctx,x+2,y+3,2,1,colors[1]);}
      }
    }
  } else {
    const cw=wood?64:kind==='marble'?32:16,ch=wood?8:kind==='marble'?16:8;
    for(let y=0;y<256;y+=ch) for(let x=-cw;x<256;x+=cw) {
      const row=y/ch, start=x+(row%2)*cw/2, roll=hash(start+37,y+1);
      const color=colors[2+Math.floor(roll*3)];
      block(ctx,start+1,y+1,cw-1,ch-1,color);
      block(ctx,start+2,y+1,cw-3,1,colors[2+Math.floor(roll*3)+(roll>.65?1:0)]);
      const fleck=5+Math.floor(hash(y+8,start)*Math.max(3,cw-15));
      block(ctx,start+fleck,y+ch-2,wood?12:3,1,colors[1]);
      if(roll>.8)block(ctx,start+cw/2,y+3,wood?11:4,1,colors[5]);
      if(kind==='marble'&&roll<.36) {
        block(ctx,start+8,y+4,12,1,colors[3]);block(ctx,start+19,y+5,8,1,colors[3]);
      }
    }
  }
  tiles.set(kind,layer);
  return layer;
}
function pattern(c,kind) {return c.createPattern(materialTile(kind),'repeat');}

function nativePattern(c,material){
  if(!['oak','stone','marble','viaduct'].includes(material))return pattern(c,material);
  const kind=material==='viaduct'?'stone':material;
  if(!nativeTiles.has(kind)){
    const {layer,ctx}=canvas(320);
    drawCastleMaterial(ctx,layer.width,layer.height,kind);
    nativeTiles.set(kind,layer);
  }
  const texture=c.createPattern(nativeTiles.get(kind),'repeat');
  texture.setTransform(new DOMMatrix().scale(1/CASTLE_SCALE));
  return texture;
}

function paintTerrain() {
  const {layer,ctx:c}=canvas(CASTLE_PLAN_SIZE);
  block(c,0,0,CASTLE_PLAN_SIZE,CASTLE_PLAN_SIZE,pattern(c,'water'));
  c.lineJoin='round';c.lineCap='round';
  trace(c,CASTLE_COAST);stroke(c,'#294f5b',30);stroke(c,'#34636a',18);stroke(c,'#507c75',7);
  fill(c,pattern(c,'grass'));
  for(const cliff of CASTLE_CLIFFS) {
    trace(c,cliff);stroke(c,'#626951',7);stroke(c,'#333e3e',4);fill(c,pattern(c,'rock'));
    c.save();c.clip();
    for(let y=cliff.y1;y<cliff.y2;y+=23) for(let x=cliff.x1;x<cliff.x2;x+=26) {
      const h=hash(x,y+9);
      if(h>.74) poly(c,[[x,y],[x+13,y-4],[x+23,y+5],[x+18,y+13],[x+4,y+14]],'#77796b');
      if(h>.74) poly(c,[[x,y],[x+8,y+7],[x+18,y+7],[x+18,y+13],[x+5,y+14]],'#383f41');
    }
    c.restore();
  }
  const grove=[[528,55,33],[556,69,19],[1053,51,16],[1091,65,13],[1149,103,18],[274,338,17],[304,352,13],[57,507,23],[39,477,16],[86,552,23],[134,639,19],[145,680,15],[51,717,24],[26,689,15],[44,1066,23],[92,1121,24],[151,1193,25],[183,1230,21],[894,1195,18],[1123,1161,20],[1164,1138,14]];
  for(const [x,y,r] of grove) tree(c,x,y,r);
  for(const {shape,material,feature} of CASTLE_ROOFS) {
    trace(c,shape);stroke(c,'#282f34',7);fill(c,pattern(c,material));stroke(c,'#687676',2);
    c.save();c.clip();
    const {x1,y1,x2,y2}=shape;
    if(material==='greenhouse') {
      const horizontal=x2-x1>y2-y1;
      for(let at=horizontal?x1:y1;at<(horizontal?x2:y2);at+=9) {
        if(horizontal)block(c,at,y1,1,y2-y1,'#99a79b');
        else block(c,x1,at,x2-x1,1,'#99a79b');
      }
      if(horizontal)block(c,x1,(y1+y2)/2,x2-x1,2,'#b4bba7');
      else block(c,(x1+x2)/2,y1,2,y2-y1,'#b4bba7');
    } else if(feature==='west-tower') {
      // A corner-to-corner ridge crosses the courtyard cutout on this roof.
      // Shade complete slate courses toward the library wall.
      const crest=528; // First full tile at the tower peak.
      for(let y=y1-y1%8;y<y2;y+=8){
        for(let x=crest+(y/8%2)*8;x<x2;x+=16){
          c.globalAlpha=.56*((x-crest)/(x2-crest))**2;
          block(c,x,y,16,8,'#102134');
        }
      }
      c.globalAlpha=1;
      trace(c,shape);stroke(c,'#17253555',6);
      stroke(c,'#92a7aa75',2);
    } else {
      poly(c,[[x1,y2],[x2,y2],[x2,y1],[x1,y2]],'#17253563');
      traceLine(c,[[x1,y2],[x2,y1]]);stroke(c,'#718587',2);
    }
    c.restore();
  }
  traceLine(c,[[887,67],[987,68],[1047,103],[1047,329],[1052,544],[921,544]]);stroke(c,'#454f4a',5);stroke(c,'#8b8a75',2);
  return layer;
}
function tree(c,x,y,r) {
  ellipse(c,x+r*.26,y+r*.3,r*1.14,r*.61,'#1a302b87');
  block(c,x-3,y-r*.15,6,r*.52,'#5d533d');
  for(let i=0;i<21;i++) {
    const a=2.4*i,d=r*Math.sqrt(hash(x+i,y))*.84, tx=x+Math.cos(a)*d,ty=y-r*.36+Math.sin(a)*d*.73;
    const rr=5+hash(x,y+i)*r*.34;
    poly(c,[[tx-rr,ty],[tx-rr*.61,ty-rr*.72],[tx+rr*.23,ty-rr],[tx+rr,ty-rr*.14],[tx+rr*.68,ty+rr*.67],[tx,ty+rr]],i%4===0?'#617547':i%3===0?'#465f3d':'#3e5639');
    block(c,tx-2,ty-rr*.63,3,1,'#8a935a');
  }
}
function paintRoom(c,room) {
  const {shape,material}=room;
  if(room.name.endsWith('Grounds')) return;
  trace(c,shape);
  fill(c,nativePattern(c,material));
  if(room.name==='Library Corridor')paintLibraryBorder(c,shape);
}
// Flush oak edging leaves the stair approaches open. The dining tower
// overlaps the south end and paints its own threshold over the border.
function paintLibraryBorder(c,{x1,x2,y1,y2}){
  // The existing west stone jamb already covers the plank ends.
  const x=x2-2;
  block(c,x-1,y1,6,y2-y1,'#32231f');
  block(c,x,y1,4,y2-y1,'#78543a');
  block(c,x,y1,1,y2-y1,'#ba8c5a');
  for(let y=y1+16;y<y2;y+=16){
    block(c,x,y,4,1,'#412e26');
    block(c,x+1,y+1,2,1,'#a87f50');
    block(c,x+2,y-10,1,6,'#67452e');
  }
  block(c,x1-2,y1-3,x2-x1+5,6,'#32231f');
  block(c,x1-2,y1-2,x2-x1+4,4,'#78543a');
  block(c,x1-2,y1-2,x2-x1+4,1,'#ba8c5a');
  block(c,x1+6,y1,9,1,'#946a44');
  block(c,x1+21,y1+1,15,1,'#603e2b');
  block(c,x-1,y1-3,6,6,'#472e24');
  block(c,x,y1-2,4,4,'#a67a43');
  block(c,x+1,y1-1,2,2,'#e3bd75');
}
function paintPath(c,path) {
  const {points,width,material}=path;
  const raised=material==='bridge'||material==='viaduct';
  traceLine(c,points);
  if(raised) {
    stroke(c,'#252829',width+8);
    stroke(c,material==='bridge'?'#ba976f':'#a79b84',width+4);
  }
  stroke(c,nativePattern(c,material),width);
}

const prop=(kind,x,y,w,h,blocks=true,dynamic=true)=>({kind,x,y,w,h,blocks,dynamic});
const mill=(room,kind,w,h)=>prop(kind,(room.shape.x1+room.shape.x2-w)/2,(room.shape.y1+room.shape.y2-h)/2,w,h);
const studyColors={
 'Classroom A':['#514053','#796579','#c7a981'],
 'Classroom B':['#31434b','#4e6b75','#bea16d'],
 'Classroom C':['#514051','#765b76','#c1a57d'],
 'Classroom D':['#3d4d40','#5d7362','#c1a36d'],
 'Academic Hall':['#374858','#536576','#c8a773'],
};

function paintStudyRunner(c,{x,y,w,h,variant}){
  const [cloth,selvage,stitch]=studyColors[variant];
  block(c,x-1,y+2,w+2,h,'#292829a9');
  block(c,x,y,w,h,selvage);
  block(c,x+2,y+2,w-4,h-4,stitch);
  block(c,x+3,y+3,w-6,h-6,cloth);
  for(let n=7;n<h-5;n+=8){
    for(const side of [x+4,x+w-5])block(c,side,y+n,1,2,selvage);
    if(n%16!==7)continue;
    const cx=x+w/2;
    if(variant==='Academic Hall'){
      // Mirror each stitch about the join between the two middle pixels.
      for(const left of [cx-4,cx]){
        block(c,left,y+n,4,1,stitch);
        block(c,left+1,y+n-1,2,3,selvage);
      }
      block(c,cx-1,y+n-2,2,5,stitch);
      block(c,cx-1,y+n,2,1,cloth);
      continue;
    }
    block(c,cx-3,y+n,7,1,stitch);block(c,cx,y+n-2,1,5,stitch);
    block(c,cx-2,y+n-1,1,3,selvage);block(c,cx+2,y+n-1,1,3,selvage);
  }
}

const serviceFeatures=new Set(['watch','washroom-oak','washroom-teal','watch-store','watch-foundation',
 'cold-stores','laundry','linen','scullery','animal-care']);
function decorateServiceRoom(room,objects){
  const {feature,shape:{x1,y1,x2,y2}}=room,cx=(x1+x2)/2,cy=(y1+y2)/2;
  const station=(kind,x,y,w,h,variant=0)=>objects.push({...prop(kind,x,y,w,h),variant});
  const sconce=(x,y)=>objects.push(prop('sconce',x,y,5,5,false,true));
  if(feature.startsWith('washroom')){
    const cool=feature==='washroom-teal';
    station('washroomBasin',x1+(cool?14:7),y1+4,cool?23:22,7,Number(cool));
    station('privacyScreen',x2-(cool?29:24),y2-12,cool?21:17,5,Number(cool));
    sconce(x2-11,y1+8);
  } else if(feature==='scullery'){
    station('scullerySink',cx-11,y1+12,22,9);
    station('prep',cx+10,cy+10,14,8);
    sconce(cx-13,y1+14);
  } else if(feature==='linen'||feature==='laundry'){
    const working=feature==='laundry';
    station('linenTrolley',x1+10,y1+8,22,11,Number(!working));
    station(working?'scullerySink':'shelves',x2-32,y1+12,21,9);
    station('linenTrolley',x2-30,y2-23,20,10,1);
    sconce(x1+8,y1+16);
  } else if(feature==='cold-stores'){
    station('coldChest',x1+8,y1+8,20,11);
    station('coldChest',x2-28,y2-19,18,10,1);
    station('shelves',x2-33,y1+8,23,9);
    sconce(x2-11,y1+14);
  } else if(feature==='animal-care'){
    station('animalPen',x1+13,y1+13,23,12);
    station('animalPen',cx+8,y2-25,19,11,1);
    station('barrels',x1+12,y2-19,14,8);
    sconce(x2-18,y1+13);
  } else {
    const foundation=feature==='watch-foundation';
    station('signalChest',x1+10,y1+10,18,11);
    station(foundation?'barrels':feature==='watch'?'desk':'shelves',x2-28,y2-20,19,10);
    sconce(x2-14,y1+13);
  }
}

function decorateRoom(room, objects, rooms) {
  if(room.feature==='potions-classroom'){
    objects.push(...potionsClassroomFixtures());
    return;
  }
  if(room.feature==='duelling-club'){
    objects.push(...duellingClubFixtures());
    return;
  }
  const {feature,shape:{x1,y1,x2,y2}}=room;
  if(!feature) return;
  if(serviceFeatures.has(feature)){
    decorateServiceRoom(room,objects);
    return;
  }
  const w=x2-x1,h=y2-y1,cx=(x1+x2)/2,cy=(y1+y2)/2;
  const add=(kind,x,y,w,h,blocks,dynamic)=>objects.push(prop(kind,x,y,w,h,blocks,dynamic));
  const rug=(relX,relY,w,h)=>add('rug',cx+relX,cy+relY,w,h,false,false);
  const lamp=(x,y)=>add('sconce',x,y,5,5,false,true);
  const furniture=(kind,x,y,w,h)=>add(kind,x,y,w,h,true,true);
  if(feature==='reading-nook'){
    for(const side of [-1,1]){
      furniture('shelves',cx+side*26-12,y1+9,24,10);
      lamp(cx+side*38,cy+4);
      objects.push({...prop('readingChair',cx+side*27-4,cy+8,9,9),angle:Math.PI*(side<0 ? .32 : .68),variant:side>0?1:0});
    }
    objects.push({...prop('rug',cx-19,cy-5,38,25,false,false),variant:'crest'});
    return;
  }
  if(room.name==='Reading Room'){
    objects.push({...prop('rug',830,474,87,45,false,false),variant:'crest'});
    furniture('shelves',812,433,39,10);
    furniture('shelves',896,433,29,10);
    furniture('shelves',916,456,10,43);
    furniture('desk',833,487,27,15);
    furniture('desk',894,492,21,14);
    objects.push({...prop('readingChair',818,492,9,9),angle:Math.PI*.32});
    objects.push({...prop('readingChair',882,493,9,9),angle:Math.PI*.68,variant:1});
    objects.push({...prop('bookCart',812,464,12,10),angle:Math.PI/11,variant:1});
    objects.push({...prop('standingLamp',851,465,8,8),variant:1});
    objects.push({...prop('globe',907,470,10,10),angle:-Math.PI/8});
    lamp(853,432);lamp(891,432);
    return;
  }
  if(room.name==='Repair Workshop'){
    objects.push({...prop('rug',299,867,72,28,false,false),variant:'arcaneRug'});
    furniture('shelves',291,830,45,10);furniture('bench',351,837,36,12);
    furniture('crates',261,915,23,13);furniture('prep',338,923,28,13);
    furniture('barrels',393,907,16,14);furniture('vitrine',389,855,22,11);
    lamp(290,834);lamp(400,834);
    return;
  }
  if(room.name==='Archive Vault'&&room.shape.type==='circle'){
    objects.push({...prop('rug',506,961,52,36,false,false),variant:'arcaneRug'});
    furniture('shelves',482,928,31,11);furniture('shelves',552,928,27,11);
    furniture('shelves',460,951,12,34);furniture('shelves',578,953,10,32);
    furniture('vitrine',486,993,18,11);furniture('vitrine',552,997,21,10);
    lamp(489,943);lamp(560,944);
    return;
  }
  if(feature==='alchemy'){
    objects.push({...prop('rug',324,768,77,39,false,false),variant:'arcaneRug'});
    furniture('shelves',308,713,32,10);furniture('copper',391,715,34,15);
    furniture('alchemyBench',316,782,26,16);furniture('alchemyBench',388,777,36,16);
    furniture('crates',309,806,18,13);
    lamp(316,716);lamp(406,763);
    return;
  }
  if(feature==='gathering-hall'){
    rug(-13,-27,26,54);
    for(const side of [-1,1]){
      const x=cx+side*23-7;
      furniture('dining',x,cy-15,14,28);
      furniture('bench',x+1,cy+16,12,6);
      lamp(cx+side*16-2,cy-28);
    }
    return;
  }
  if(feature==='library'||feature==='stacks') {
    const westShelf=room.name==='Library Stacks'?x1+35:x1+21;
    for(let y=y1+55;y<y2-36;y+=19){
      furniture('shelves',westShelf,y,Math.min(67,w*.25),8);
      furniture('shelves',x2-88,y,67,8);
    }
    for(const side of [0,1]){
      const x=side?x2-86:westShelf+5;
      furniture('desk',x,y1+32,25,12);
      objects.push({...prop('vitrine',x+36,y2-25,16,9),variant:side});
      objects.push({...prop('bookCart',x+30,y1+34,11,9),angle:side?-.23:.23,variant:side});
      for(const y of [y1+23,y1+146,y1+250])lamp(side?x2-40:x1+34,y);
    }
    return;
  }
  if(['archives','stores','lockers','plants'].includes(feature)) {
    const kind=feature==='plants'?'plant':feature==='archives'||feature==='lockers'?'shelves':'crates';
    if(w>=60)furniture(kind,x1+9,y1+8,Math.min(33,w/3),9);
    if(w>=90)furniture(kind,x2-35,y1+9,24,10);
    if(h>62)furniture(kind,x1+8,y2-21,17,12);
    if(w>90&&h>43)furniture(feature==='stores'?'barrels':kind,x2-25,y2-18,15,10);
    if(feature==='archives'&&w>95&&h>52)furniture('vitrine',cx+9,cy+4,20,11);
    lamp(x1+9,y1+15);
  } else if(['tea','office','kitchen','study','studio','music','workshop','alchemy','classroom','carrels','training'].includes(feature)) {
    if(feature==='classroom')objects.push({...prop('rug',cx-w*.32,cy-h*.13,w*.64,h*.26,false,false),variant:room.name});
    else rug(-w*.27,-h*.16,w*.54,h*.32);
    const kind=feature==='music'?'harpsichord':feature==='alchemy'?'copper':feature==='kitchen'?'prep':'desk';
    if(feature==='classroom'||feature==='carrels'||feature==='training') {
      for(const row of [.25,.65])for(const col of [.22,.65]) {
        const sx=x1+w*col,sy=y1+h*row;
        furniture('desk',sx,sy,16,9);
        if(feature!=='training')objects.push({...prop('readingChair',sx+3,sy+11,8,8),angle:row>.5?Math.PI:0,variant:Number(col>.5)});
      }
      if(w>90)furniture(feature==='training'?'knight':'shelves',x2-31,y1+11,20,10);
    } else {
      furniture(kind,x1+10,y1+10,Math.min(25,w*.4),11);
      if(w>90) furniture(feature==='kitchen'?'barrels':feature==='tea'?'plant':'shelves',x2-38,y1+10,27,10);
      if(w>100 && h>75) furniture(feature==='study'?'dining':'desk',x1+12,y2-26,19,11);
      if(feature==='kitchen')furniture('copper',x2-30,y2-22,18,12);
      if(feature==='workshop'||feature==='studio') {
        furniture('vitrine',x2-42,cy+8,26,12);
        furniture('crates',x1+17,y2-22,16,11);
      }
      if(feature==='music'||feature==='study')objects.push({...prop('standingLamp',x2-22,y2-24,8,8),variant:1});
    }
    lamp(x1+9,y1+14);
  } else if(feature==='beds') {
    for(let i=0;i<4;i++)for(const side of [0,1]) {
      furniture(side?'redBed':'greenBed',x1+8+i*28,y1+(side?87:15),24,13);
    }
    rug(-49,-7,84,15);lamp(x1+12,y1+44);lamp(x2-16,y1+23);
    furniture('bedsideChest',x1+10,y2-19,12,9);
  } else if(feature==='fountain') {
    objects.push(mill(room,'fountain',27,19));
    if(w>120&&room.material==='grass') {
      furniture('plant',x2-27,y1+40,15,11);furniture('plant',x1+13,y2-23,13,12);
    }
  } else if(['stars','astronomy','spiral','dining','yard','clock'].includes(feature)) {
    const kind=feature==='dining'?'roundTable':feature==='clock'?'clock':null;
    if(!kind&&feature!=='astronomy') objects.push({...prop('rug',cx-16,cy-15,32,30,false,false),variant:'arcaneRug'});
    else if(feature==='astronomy') {
      objects.push({...prop('orrery',cx+14,cy-29,16,13),angle:Math.PI/8,astronomy:true});
      objects.push({...prop('globe',cx-27,cy-18,12,10),angle:-Math.PI/9,astronomy:true});
      objects.push({...prop('vitrine',cx+27,cy-6,17,9),astronomy:true});
    }
    else if(feature==='dining') {
      furniture(kind,cx+8,cy-40,28,18);
      objects.push({...prop('readingChair',cx+42,cy-33,8,8),angle:Math.PI*.68});
      objects.push({...prop('readingChair',cx-6,cy-33,8,8),angle:Math.PI*.32,variant:1});
    }
    else {
      furniture(kind,cx-11,cy-21,22,19);
      if(w>90){
        furniture('shelves',x1+10,y1+12,24,10);furniture('prep',x2-37,y1+14,24,12);
        furniture('barrels',x2-28,y2-24,16,13);furniture('crates',x2-53,y2-21,17,12);
      }
    }
    if(w>=70){lamp(x1+16,cy);lamp(x2-18,cy);}
  } else if(feature==='pumps') {
    if(room.name==='Cistern and Pumps'){
      for(const x of [x1+25,x2-39]) {
        // Keep existing editor references when moving the pumps onto the north wall.
        const mountX=x<cx?x+3:x-4;
        objects.push({...prop('copper',mountX,y1,13,9,false,true),editorKey:`copper:${x}:${y1+31}`});
      }
    } else if(room.name==='Fountain Cistern'){
      objects.push({...prop('fountain',cx-12,cy-9,24,18,false,true),waterMounted:true});
    } else {
      for(const x of [x1+12,x2-21])for(const y of [y1+16,y2-23]) furniture('copper',x,y,11,12);
    }
    if(w>70)lamp(x1+12,y1+25);
  } else if(feature==='lecture') {
    for(let i=0;i<3;i++)for(const side of [-1,1]) furniture('bench',cx-12+side*(22+i*7),cy-23+i*18,22,7);
    rug(-13,-43,27,31);lamp(cx-11,y1+23);
  } else if(feature==='armor'||feature==='honors'||feature==='dungeon') {
    for(let x=x1+12;x<x2-15;x+=27) furniture(feature==='dungeon'?'bars':feature==='armor'?'knight':'orb',x,y1+9,12,10);
  } else if(feature==='balcony') {
    for(const dx of [21,75,w-100,w-45])furniture('shelves',x1+dx,y1+34,24,8);
    for(const dx of [13,w-21])for(const dy of [76,162,242])lamp(x1+dx,y1+dy);
  } else if(feature==='academic'||feature==='gallery'||feature==='foyer') {
    if(w>140&&feature!=='academic')rug(-w*.25,-9,w*.5,18);
    if(feature==='academic'){
      // The cross hall extends east beyond the aisle between the classrooms.
      const west=rooms.find(r=>r.name==='Classroom A').shape;
      const east=rooms.find(r=>r.name==='Classroom D').shape;
      const aisleCenter=(west.x2+east.x1)/2;
      const length=159;
      const top=Math.round((west.y1+east.y2-length)/2);
      objects.push({...prop('rug',aisleCenter-10,top,20,length,false,false),variant:room.name});
    }
    lamp(x1+8,y1+17);lamp(x2-16,y1+17);
    if(feature==='foyer') {
      furniture('knight',x1+79,y1+9,11,10);
      furniture('knight',x2-92,y1+9,11,10);
      furniture('vitrine',x2-51,y1+10,15,10);
    }
  }
}

export function hogwartsDecoration(plan,contains) {
  const objects=[];
  for(const [index,room] of plan.rooms.entries()){
    const items=[];
    decorateRoom(room,items,plan.rooms);
    for(const item of items){
      const {x,y,w,h}=item,cx=x+w/2,cy=y+h/2;
      if(!contains(room.shape,cx,cy))continue;
      if(!item.waterMounted&&plan.voids.some(opening=>contains(opening.shape,cx,cy)))continue;
      if(plan.rooms.slice(index+1).some(other=>contains(other.shape,cx,cy)))continue;
      if(item.blocks&&![ [x+1,y+1],[x+w-1,y+1],[x+1,y+h-1],[x+w-1,y+h-1] ].every(([px,py])=>contains(room.shape,px,py)))continue;
      objects.push({...item,shape:room.shape});
    }
  }
  for(const hearth of plan.hearths) objects.push({...prop('hearth',hearth.x-12,hearth.y-12,24,12),hearth});
  for(const port of plan.ports) if(port.style==='statue') objects.push({...prop('passageStatue',port.x-7,port.y+3,14,9),port});
  return objects.filter(object=>!object.blocks||object.kind==='passageStatue'||object.kind==='hearth'||
    !plan.paths.some(({points})=>points.some(([x,y],i)=>{
      if(!i)return false;
      const [ax,ay]=points[i-1],dx=x-ax,dy=y-ay;
      const cx=object.x+object.w/2,cy=object.y+object.h/2;
      const t=Math.max(0,Math.min(1,((cx-ax)*dx+(cy-ay)*dy)/(dx*dx+dy*dy)));
      return Math.abs(cx-ax-dx*t)<object.w/2+3&&Math.abs(cy-ay-dy*t)<object.h/2+3;
    })));
}

const builtFixtures=new Map();
const supportColors={stone:'#554e48',light:'#a39880',oak:'#734e36',iron:'#363941',brass:'#a9854e'};
function fixtureModel(kind,w,h){
  const pixels=Array.from({length:40},()=>[]), p=supportColors;
  const slab=(z,x,y,w,h,color)=>pixels[z].push([x,y,w,h,color]);
  const column=(z,top,x,y,w,h,color)=>{for(let i=z;i<top;i++)slab(i,x,y,w,h,color);};
  const disc=(z,rx,ry,color)=>{
    for(let row=-ry;row<=ry;row++){
      const side=Math.round(Math.sqrt(Math.max(0,1-(row/ry)**2))*rx);
      slab(z,w/2-side,h/2+row,side*2+1,1,color);
    }
  };
  if(kind==='fountain'){
    for(let z=0;z<8;z++)disc(z,Math.floor(w/2)-z%3,Math.floor(h/2)-1-z%2,z>5?'#b1a38d':p.stone);
    disc(7,Math.floor(w*.39),Math.floor(h*.35),'#3d6b73');
    disc(7,Math.floor(w*.32),Math.floor(h*.27),'#4f8187');
    slab(7,10,h/2-4,6,1,'#9cc1b8');slab(7,w-16,h/2+4,6,1,'#8db5b2');
    column(8,23,w/2-4,h/2-3,8,6,p.stone);
    column(9,23,w/2-3,h/2-3,2,6,p.light);
    disc(23,7,5,p.light);disc(24,5,3,'#6e9694');
    slab(26,w/2-1,h/2-1,2,2,'#a5d4c8');
  }else if(kind==='clock'){
    const mid=w/2,front=h-6;
    column(0,3,0,13,w,h-13,'#332326');
    slab(3,1,14,w-2,h-15,p.oak);
    slab(3,2,h-3,w-4,1,p.brass);
    for(const x of [5,w-11]){
      column(4,24,x,16,6,14,'#432c28');
      column(4,24,x+1,29,2,1,'#996341');
      for(const z of [4,5,12,13])slab(z,x-1,16,8,15,p.brass);
    }
    column(4,11,10,18,w-20,7,'#39262a');
    slab(5,mid-3,26,7,3,p.brass);
    for(let z=9;z<=39;z++){
      const len=Math.round(Math.sqrt(225-(z-24)**2));
      slab(z,mid-len-1,front-7,len*2+3,7,z>28?'#805037':'#422d2a');
      slab(z,mid-len,front,len*2+1,1,z>24?'#e3bb75':'#ab7743');
      if(len>3&&z>=12&&z<=36)slab(z,mid-len+3,front,len*2-5,1,'#293038');
    }
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      slab(24+Math.round(10*Math.cos(a)),mid+Math.round(11*Math.sin(a))-1,front+1,2,1,'#e3bc7e');
    }
    for(let z=24;z<=32;z++)slab(z,mid+(z-24),front+1,2,1,'#ffe1a0');
    slab(24,mid-7,front+1,8,1,'#f2d399');
    slab(25,mid-1,front+1,3,3,p.brass);
  }else if(kind==='bars'){
    column(0,5,0,h/2,w,4,p.stone);
    for(let x=1;x<w;x+=5){column(3,27,x,h/2,2,2,p.iron);slab(26,x,h/2-1,2,3,'#8f8774');}
    column(23,25,0,h/2,w,3,'#777064');
  }else{
    for(const x of [2,w-5])for(const y of [2,h-5])column(0,9,x,y,3,3,p.oak);
    column(7,11,0,0,w,h,p.oak);slab(10,1,1,w-2,h-2,'#916247');
    if(kind==='harpsichord'){
      column(9,16,1,0,w-2,h-7,'#4e342d');slab(15,2,1,w-4,h-10,'#6a4430');
      for(let x=2;x<w-2;x+=2){slab(11,x,h-7,1,5,'#d3c49e');if(x%6===0)slab(12,x,h-7,1,3,'#3b3030');}
      slab(15,w*.34,1,w*.32,1,'#bea174');
    }
  }
  return pixels;
}
function paintBuiltFixture(c,{kind,x,y,w,h}){
  const key=`${kind}:${w}:${h}`;
  if(!builtFixtures.has(key))builtFixtures.set(key,fixtureModel(kind,w,h));
  drawCastleStack(c,x,y,builtFixtures.get(key));
}
const deskTops=new Map();
function drawDesk(c,p,kind){
  drawGreyhavenFixture(c,p,'table');
  const {x,y,w,h}=p, key=`${w},${h},${kind}`;
  if(!deskTops.has(key)){
    const surface=Array.from({length:16},()=>[]), w2=Math.min(17,w-14), h2=Math.min(12,h-8);
    if(kind==='desk'){
      surface[12].push([4,4,w2,h2,'#5b4338'],[5,4,w2-2,h2-1,'#c9b486'],[5+w2/2,4,1,h2-1,'#7e654c']);
      for(let row=6;row<4+h2-2;row+=3)surface[12].push([7,row,Math.max(2,w2/2-3),1,'#998465']);
      surface[13].push([w-12,5,7,7,'#263137'],[w-11,5,5,2,'#627875']);
      surface[15].push([w-9,2,1,5,'#d1b78a'],[w-8,1,2,2,'#e3cda0']);
    }else if(kind==='alchemyBench'){
      for(let x=5;x<w-7;x+=8){
        const color=['#795789','#5e9278','#a5684f'][Math.floor(x/8)%3];
        surface[12].push([x,7,6,6,'#39333a'],[x+1,7,4,5,color]);
        surface[13].push([x+1,8,4,3,color],[x+2,8,1,3,'#c8bba1']);
        surface[15].push([x+2,8,2,2,'#b2916e']);
      }
    }else{
      surface[12].push([4,4,w2,h2,'#a77a52'],[5,5,w2-2,h2-2,'#bf9764']);
      surface[13].push([7,6,8,4,'#826047'],[8,6,7,2,'#be8d57'],[w-11,5,6,6,'#4e635c']);
    }
    deskTops.set(key,surface);
  }
  drawCastleStack(c,x,y,deskTops.get(key));
}
export function paintHogwartsSubject(c,p,time=0,flooGreen,active=false) {
  const {kind,x,y,w,h}=p;
  if(paintHogwartsServiceFixture(c,p))return;
  if(paintPotionsClassroomSubject(c,p,time,active))return;
  if(paintDuellingClubSubject(c,p,time))return;
  if(paintAstronomyTowerFixture(c,p,time,flooGreen))return;
  if(drawHogwartsLibraryFixture(c,p))return;
  c.save();c.translate(x,y);c.scale(1/CASTLE_SCALE,1/CASTLE_SCALE);
  const native={x:0,y:0,w:Math.round(w*CASTLE_SCALE),h:Math.round(h*CASTLE_SCALE),kind};
  if(kind==='desk'||kind==='prep'||kind==='alchemyBench')drawDesk(c,native,kind);
  else if(['fountain','clock','harpsichord','bench','bars'].includes(kind))paintBuiltFixture(c,native);
  else castleFurniture(c,native,time,false,p.hearth&&flooGreen?.(p.hearth.id));
  c.restore();
}

function mistLight(c,x,y,range,color) {
  const light=c.createRadialGradient(x,y,2,x,y,range);
  light.addColorStop(0,color);light.addColorStop(1,'#00000000');
  block(c,x-range,y-range,range*2,range*2,light);
}
function stairs(c,port,ports) {
  const {x,y,style}=port;
  if(style==='trapdoor')return;
  if(style==='statue') {
    block(c,x-12,y-12,24,20,'#302c36');block(c,x-9,y-9,18,14,'#443849');
    block(c,x-9,y-10,18,2,'#a5998e');block(c,x-11,y-7,3,13,'#7f7674');
    block(c,x+8,y-7,3,13,'#655e65');block(c,x-7,y-7,14,11,'#272431');
    block(c,x-8,y+5,16,2,'#918276');block(c,x-6,y-4,2,3,'#8a7897');
    return;
  }
  if(style==='gate') {
    if(port.id==='clock-exit'){
      // This doorway faces west. Keep the passage between the jambs open.
      block(c,x-7,y-10,3,21,'#988d74');
      for(const dy of [-12,12]){
        block(c,x-8,y+dy-6,5,10,'#4b4741');
        block(c,x-9,y+dy-7,7,3,'#aa9780');
        block(c,x-7,y+dy-10,3,4,'#efc28a');
      }
      return;
    }
    for(const dx of [-11,9]) {
      block(c,x+dx,y-10,4,17,'#4b4741');block(c,x+dx-1,y-11,6,3,'#aa9780');
      block(c,x+dx+1,y-13,2,3,'#efc28a');
    }
    block(c,x-8,y-1,17,2,'#988d74');
    return;
  }
  paintHogwartsStair(c,port,ports);
}

function paintFloor(c,id,plan,decoration,architecture) {
  const ground=id==='hogwarts-floor-1',underground=id==='hogwarts-b1'||id==='hogwarts-b2';
  terrainLayer ||= paintTerrain();
  c.drawImage(terrainLayer,0,0);
  if(!ground)block(c,0,0,CASTLE_PLAN_SIZE,CASTLE_PLAN_SIZE,underground?'#141820d4':'#192634aa');
  c.lineCap='round';c.lineJoin='round';
  for(const passage of plan.paths)paintPath(c,passage);
  for(const room of plan.rooms)paintRoom(c,room);
  for(const opening of plan.voids) {
    trace(c,opening.shape);
    fill(c,nativePattern(c,opening.material));
    // The balcony is open to the library. Show the reading floor below the
    // rail without placing collision or navigation props on this level.
    if(opening.name==='Library, open below'){
      c.save();c.clip();c.scale(1/CASTLE_SCALE,1/CASTLE_SCALE);
      for(const x of [1376,1630]){
        for(const y of [410,475,545,620,685])castleFurniture(c,{kind:'shelves',x:x-70,y,w:140,h:20},0,false);
      }
      drawCastleRunner(c,{kind:'runner',x:1476,y:384,w:54,h:365});
      for(const y of [443,568,693])for(const x of [1447,1540])castleFurniture(c,{kind:'sconce',x,y,w:8,h:8},0,false);
      c.restore();
    }
    const shadow=c.createLinearGradient(0,opening.shape.y1,0,opening.shape.y2);
    shadow.addColorStop(0,'#131722cf');shadow.addColorStop(.32,'#171a2561');shadow.addColorStop(1,'#1317229d');
    fill(c,shadow);
  }
  if(plan.rooms.some(room=>room.feature==='duelling-club'))paintDuellingClubFloor(c);
  if(plan.rooms.some(room=>room.feature==='potions-classroom'))paintPotionsClassroomFloor(c);
  for(const wall of architecture.walls)drawHogwartsWallShade(c,wall);
  paintHogwartsThresholds(c,architecture.thresholds);
  if(id==='hogwarts-b2'){
    for(let i=0;i<3;i++){
      block(c,424,557+i*3,18,3,i%2?'#684938':'#725140');
      block(c,424,557+i*3,18,.5,'#967359');
    }
  }
  if(id==='hogwarts-b1'||id==='hogwarts-b2'){
    const stacks=id==='hogwarts-b2',x=stacks?714:501,y=stacks?383:923;
    block(c,x-9,y+7,18,2,'#231f24');
    for(const dx of [-7,5])block(c,x+dx,y,2,8,'#684834');
    block(c,x-17,y-9,34,15,'#362625');block(c,x-16,y-8,32,13,'#845234');
    block(c,x-16,y-8,32,1,'#dca368');
    c.save();c.fillStyle='#ffdfa1';c.font='bold 5px monospace';c.textAlign='center';
    c.fillText(stacks?'← A–M':'↖ REPAIR',x,y-2);
    c.fillText(stacks?'N–Z →':'HALL ↗',x,y+4);c.restore();
  }
  if(id==='hogwarts-floor-3')paintAstronomyTowerFloor(c);
  for(const object of decoration) {
    if(object.kind==='rug'){
      const {x,y,w,h,shape}=object;
      c.save();trace(c,shape);c.clip();
      if(Object.hasOwn(studyColors,object.variant))paintStudyRunner(c,object);
      else{
        c.scale(1/CASTLE_SCALE,1/CASTLE_SCALE);
        drawCastleRunner(c,{x:x*CASTLE_SCALE,y:y*CASTLE_SCALE,w:w*CASTLE_SCALE,h:h*CASTLE_SCALE,kind:object.variant||'runner'});
      }
      c.restore();
    }
    if(object.kind==='sconce')mistLight(c,object.x,object.y,26,'#edac5e48');
    if(object.kind==='standingLamp')mistLight(c,object.x+object.w/2,object.y+object.h/2,23,'#efcb7860');
    if(object.kind==='hearth')mistLight(c,object.hearth.x,object.hearth.y,50,'#f7a25160');
  }
  for(const port of plan.ports) stairs(c,port,plan.ports);
  paintHogwartsWayfinding(c,id);
}

export function drawHogwartsFloor(c,id,plan,decoration,bounds,architecture) {
  let layer=floorLayers.get(id);
  if(!layer) {
    const target=canvas(CASTLE_PLAN_SIZE*CASTLE_SCALE);
    target.ctx.scale(CASTLE_SCALE,CASTLE_SCALE);
    paintFloor(target.ctx,id,plan,decoration,architecture);
    layer=target.layer;
    if(floorLayers.size>=2)floorLayers.delete(floorLayers.keys().next().value);
    floorLayers.set(id,layer);
  }
  const area=CASTLE_PLAN_SIZE*CASTLE_SCALE;
  c.imageSmoothingEnabled=false;
  if(!bounds){c.drawImage(layer,0,0,area,area);return;}
  const left=Math.max(0,Math.floor(bounds.left)),top=Math.max(0,Math.floor(bounds.top));
  const right=Math.min(area,Math.ceil(bounds.right)),bottom=Math.min(area,Math.ceil(bounds.bottom));
  if(right>left&&bottom>top)c.drawImage(layer,left,top,right-left,bottom-top,left,top,right-left,bottom-top);
}

export function drawHogwartsPlan(c,plan) {
  c.save();c.scale(CASTLE_SCALE,CASTLE_SCALE);
  block(c,0,0,CASTLE_PLAN_SIZE,CASTLE_PLAN_SIZE,'#19272d');
  trace(c,CASTLE_COAST);fill(c,'#283933');
  c.lineCap='round';c.lineJoin='round';
  for(const room of plan.rooms) {
    trace(c,room.shape);fill(c,room.material==='grass'?'#657450':room.material==='oak'?'#ad8662':'#a6a08f');
    stroke(c,'#5e544b',4);
  }
  for(const path of plan.paths) {
    traceLine(c,path.points);stroke(c,path.material==='gravel'?'#92916c':'#b8a88e',path.width);
  }
  for(const {shape,material} of plan.voids) {
    trace(c,shape);fill(c,material==='water'?'#355b67':'#413c41');stroke(c,'#716253',4);
  }
  c.restore();
}
