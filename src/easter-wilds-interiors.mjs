import {EASTER_MAIN_PROPS} from './easter-wilds-layout.mjs';
import {drawInteriorFace,paintInteriorMaterial} from './interior-materials.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

const trim=['#4f3c32','#785644','#b0865f','#d1b286'];
const orchardFloor=['#755743','#987253','#ad8059','#bb8f66','#ddbc8c','#90694e'];
const cocoaTile=['#7b5e5a','#875c57','#c5a486','#a36e62','#e1b995','#705760'];
const greenTile=['#68736a','#768f7d','#c1b9a1','#9cad98','#dad0ad','#657268'];
const creamWall=['#736051','#ad8d73','#c1a184','#cead86','#e6c9a0','#9b7d69'];
const roseWall=['#725654','#a87d77','#b78e86','#c49a89','#ddb39b','#95736b'];
const sageWall=['#556b60','#7a9786','#a5b49a','#b0b59e','#c9cba9','#689183'];
const leaves=['#344e43','#557052','#769664','#9ea673'];

const fittings=(...items)=>items.map(([kind,x,y,w,d])=>Object.freeze({kind,x,y,w,d}));
const definitions={
 'orchard-cottage':{halfWidth:46,back:-25,front:24,doorHalf:14,furniture:fittings(
  ['preserve-hutch',28,-10,23,10],['orchard-table',-28,-4,25,10],['settle',29,16,19,8],
 )},
 'cocoa-workshop':{halfWidth:46,back:-25,front:24,doorHalf:14,furniture:fittings(
  ['cocoa-stove',-29,-7,20,11],['cocoa-table',27,-3,26,11],['cocoa-sacks',30,16,16,8],
 )},
 'butterfly-glasshouse':{halfWidth:56,back:-33,front:24,doorHalf:16,furniture:fittings(
  ['glass-bench',-37,-11,23,11],['glass-bench',35,-11,24,11],['propagation-table',-35,13,23,9],
  ['fern-planter',38,14,16,10],
 )},
};

export const EASTER_BUILDINGS=Object.freeze(EASTER_MAIN_PROPS.filter(prop=>Object.hasOwn(definitions,prop.kind))
 .map(prop=>Object.freeze({...prop,id:prop.kind,...definitions[prop.kind]})));

export function easterBuildingAt(x,y){
 return EASTER_BUILDINGS.find(building=>{
  const dx=x-building.x,dy=y-building.y;
  return Math.abs(dx)<building.halfWidth&&dy>building.back&&
   (dy<building.front||dy<=building.front+3&&Math.abs(dx)<building.doorHalf);
 })||null;
}

function overlaps(x,y,r,left,top,right,bottom){
 return x+r>left&&x-r<right&&y+r>top&&y-r<bottom;
}

export function easterBuildingBlocked(x,y,radius=0){
 for(const building of EASTER_BUILDINGS){
  const dx=x-building.x,dy=y-building.y,{halfWidth,back,front,doorHalf,furniture}=building;
  if(!overlaps(dx,dy,radius,-halfWidth,back,halfWidth,front+1))continue;
  if(overlaps(dx,dy,radius,-halfWidth,back,halfWidth,back+4)||
    overlaps(dx,dy,radius,-halfWidth,back,-halfWidth+4,front)||
    overlaps(dx,dy,radius,halfWidth-4,back,halfWidth,front)||
    overlaps(dx,dy,radius,-halfWidth,front-4,-doorHalf,front+1)||
    overlaps(dx,dy,radius,doorHalf,front-4,halfWidth,front+1))return true;
  if(furniture.some(({x,y,w,d})=>overlaps(dx,dy,radius,x-w/2,y-d,x+w/2,y)))return true;
 }
 return false;
}

const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const poly=(c,points,color)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const line=(c,x,y,a,b,color,width=1)=>pixelLine(c,{x,y},{x:a,y:b},color,width);

function archedPane(c,x,y,w,h,glass,beam=trim){
 const arch=(left,right,top,bottom)=>[[left,bottom],[left,top+6],[left+4,top+2],[left+7,top],
  [right-6,top],[right-3,top+2],[right,top+6],[right,bottom]];
 poly(c,arch(x-w/2,x+w/2,y-h,y),beam[0]);
 poly(c,arch(x-w/2+2,x+w/2-2,y-h+3,y-2),glass[0]);
 rect(c,x-w/2+4,y-h+7,2,h-10,glass[1]);
 rect(c,x-1,y-h+3,2,h-4,beam[1]);
 rect(c,x-w/2+2,y-h*.48,w-4,2,beam[1]);
 rect(c,x-w/2-2,y-1,w+4,3,beam[0]);
 rect(c,x-w/2-1,y-1,w+2,1,beam[3]);
}

function glazing(c,building){
 const {x,y,halfWidth,back}=building,top=y+back-37;
 const frame=['#40584e','#639484','#97ad91','#c9c69f'];
 for(const offset of [-34,0,34])archedPane(c,x+offset,y+back-4,28,28,['#a1c1b0','#d5ddbb'],frame);
 for(const dx of [-halfWidth+3,-halfWidth+10,halfWidth-11,halfWidth-4]){
  rect(c,x+dx,top-1,3,34,frame[0]);rect(c,x+dx,top,1,31,frame[3]);
 }
 line(c,x-halfWidth+3,y+back-1,x+halfWidth-3,y+back-1,frame[0],2);
}

function lightAcrossFloor(c,x,y,w,kind){
 const glass=kind==='butterfly-glasshouse';
 for(const offset of glass?[-33,0,33]:[-23,21]){
  const start=x+offset;
  poly(c,[[start-7,y],[start+7,y],[start+16,y+26],[start-2,y+26]],glass?'#e6e4ac1b':'#f2d49b19');
  line(c,start+1,y,start+9,y+24,glass?'#667e6628':'#865f3d25');
 }
 rect(c,x-w/2+4,y-1,w-8,6,'#38292638');
}

function threshold(c,building){
 const {x,y,doorHalf,front}=building,base=y+front;
 rect(c,x-doorHalf-1,base-4,doorHalf*2+2,6,trim[0]);
 rect(c,x-doorHalf,base-3,doorHalf*2,4,'#9d8f78');
 rect(c,x-doorHalf,base-3,doorHalf*2,1,'#e1c69e');
 for(const a of [-doorHalf,0,doorHalf-2])rect(c,x+a,base-2,1,3,'#746652');
}

export function drawEasterBuildingInterior(c,building){
 const {x,y,halfWidth,back,front,kind}=building;
 const room={x:x-halfWidth,y:y+back,w:halfWidth*2,h:front-back};
 const house=kind==='orchard-cottage',glass=kind==='butterfly-glasshouse';
 rect(c,room.x-2,room.y-1,room.w+5,room.h+5,'#403a2f6e');
 paintInteriorMaterial(c,room,house?'wood':'checker',house?orchardFloor:glass?greenTile:cocoaTile);
 if(house){
  paintInteriorMaterial(c,{x:x-12,y:y-8,w:24,h:29},'carpet',
   ['#5b534d','#63766a','#789084','#8a9a80','#c9b286','#5f716a']);
  for(const cy of [y+2,y+13]){
   poly(c,[[x-4,cy],[x,cy-3],[x+3,cy],[x,cy+3]],'#c5b37e');
   rect(c,x,cy,1,2,'#78917a');
  }
 }
 const wall={x:room.x+1,y:y+back+4,w:room.w-2,height:glass?43:40,
  material:glass?'panel':'plaster',palette:glass?sageWall:house?creamWall:roseWall,
  trim:glass?['#41564d','#748b77','#abae8c']:['#58443b','#997455','#c7ab83']};
 lightAcrossFloor(c,x,wall.y,room.w,kind);
 drawInteriorFace(c,wall);
 if(glass)glazing(c,building);
 else{
  archedPane(c,x-24,wall.y-8,22,25,['#d3b884','#f6ddb0']);
  archedPane(c,x+23,wall.y-8,22,25,['#dbb88c','#f5d9a0']);
  if(house){
   rect(c,x-8,wall.y-29,16,12,trim[0]);rect(c,x-7,wall.y-28,14,10,'#ceb28a');
   poly(c,[[x-4,wall.y-22],[x-1,wall.y-25],[x+3,wall.y-24],[x+5,wall.y-21],[x-2,wall.y-20]],'#869579');
  }else{
   rect(c,x-12,wall.y-17,24,2,trim[0]);rect(c,x-12,wall.y-18,24,1,trim[3]);
   vessels(c,x-9,wall.y-19,4,['#997075','#ab8b64','#778575']);
  }
 }
 for(const dx of [-halfWidth+1,halfWidth-5]){
  rect(c,x+dx,y+back+3,4,front-back-6,glass?'#6d8878':trim[1]);
  line(c,x+dx,y+back+3,x+dx,y+front-4,glass?'#afbc9e':trim[3]);
  rect(c,x+dx,y+back+6,2,front-back-13,'#51463836');
 }
 threshold(c,building);
}

function tabletop(c,w,d,z,palette=trim){
 const [dark,shade,body,rim]=palette,half=w/2;
 rect(c,-half,-d,w+2,d+3,'#392f2e53');
 for(const x of [-half+2,half-4]){rect(c,x,-z,4,z,dark);rect(c,x,-z+3,1,z-4,body);}
 poly(c,[[-half-1,-z+1],[-half+1,-z-5],[half-2,-z-5],[half+1,-z+1]],body);
 rect(c,-half-1,-z+1,w+2,4,shade);
 rect(c,-half,-z+1,w,1,rim);
 rect(c,-half+3,-z-3,w*.35,1,rim);
 rect(c,half-8,-z+2,5,1,dark);
}

function vessels(c,x,y,count,colors){
 for(let i=0;i<count;i++){
  const a=x+i*5,b=y-i%2,h=4+i%3,col=colors[i%colors.length];
  rect(c,a-1,b-h+1,5,h,trim[0]);rect(c,a,b-h+1,3,h-1,col);
  rect(c,a,b-h,3,1,trim[3]);rect(c,a,b-h+2,1,2,'#dfccab');
 }
}

function orchardTable(c,fixture){
 tabletop(c,fixture.w,fixture.d,10);
 poly(c,[[-10,-15],[-8,-17],[-1,-17],[1,-15],[-1,-12],[-9,-12]],'#76564a');
 for(const [x,y,col] of [[-8,-16,'#b7ab63'],[-5,-17,'#d0b96c'],[-2,-16,'#d99c72'],[-5,-15,'#b7955e']]){
  rect(c,x,y,3,2,col);rect(c,x+1,y-1,1,1,'#6b7853');
 }
 poly(c,[[3,-16],[10,-16],[11,-14],[3,-13]],'#e6d2a3');
 rect(c,5,-15,4,1,'#9a895e');
}

function preserveHutch(c,fixture){
 const w=fixture.w,half=w/2;
 rect(c,-half,-fixture.d,w+2,fixture.d+2,'#3e302c60');
 rect(c,-half,-23,w,24,trim[0]);rect(c,-half+1,-22,w-2,20,trim[1]);
 for(const y of [-23,-14,-7]){
  rect(c,-half-1,y,w+2,2,trim[0]);rect(c,-half,y,w,1,trim[3]);
 }
 vessels(c,-half+3,-15,4,['#867594','#b48378','#bfa17b']);
 vessels(c,-half+3,-8,4,['#879777','#ac875d','#bb7973']);
 for(const x of [-half+2,2]){rect(c,x,-5,7,5,trim[2]);rect(c,x+3,-4,1,2,'#e5be7d');}
}

function settle(c,fixture){
 tabletop(c,fixture.w,fixture.d,7);
 rect(c,-fixture.w/2,-14,fixture.w,6,trim[0]);
 rect(c,-fixture.w/2+1,-14,fixture.w-2,3,trim[2]);
 rect(c,-fixture.w/2+3,-8,fixture.w-6,3,'#9c756d');
 rect(c,-fixture.w/2+3,-8,fixture.w-6,1,'#ceaa94');
}

function cocoaStove(c,fixture,time){
 const warm=['#423634','#67504a','#8d6656','#b48b74'];
 const half=fixture.w/2;
 rect(c,-half-1,-fixture.d,fixture.w+4,fixture.d+2,'#4a363654');
 rect(c,-5,-33,6,19,warm[0]);rect(c,-4,-32,4,16,warm[2]);
 rect(c,-5,-27,6,1,warm[3]);rect(c,-4,-31,1,16,'#ba8f72');
 rect(c,-half,-16,fixture.w,17,warm[0]);
 rect(c,-half+2,-15,fixture.w-4,12,warm[1]);
 rect(c,-half-1,-17,fixture.w+2,3,warm[2]);rect(c,-half,-17,fixture.w,1,warm[3]);
 rect(c,-7,-11,14,7,'#372d32');rect(c,-5,-9,10,4,'#a35d45');
 rect(c,-4,-8,7,2,'#d78458');rect(c,-3+Math.round(Math.sin(time*6)),-8,4,1,'#f4ba6e');
 rect(c,5,-11,3,2,'#c6a46e');
}

function cocoaTable(c,fixture){
 tabletop(c,fixture.w,fixture.d,10,['#4b3d39','#68544c','#8a776c','#c2a591']);
 rect(c,-10,-15,13,3,'#4e3938');rect(c,-9,-14,11,1,'#ae765c');
 for(const x of [-8,-5,-2])rect(c,x,-15,2,2,'#765148');
 poly(c,[[6,-12],[6,-19],[9,-21],[13,-19],[12,-12]],'#8f6254');
 rect(c,9,-19,3,5,'#bb8a6a');rect(c,8,-21,5,2,'#b8957a');
}

function cocoaSacks(c){
 for(const [x,y] of [[-4,0],[4,-1]]){
  poly(c,[[x-5,y],[x-5,y-6],[x-3,y-9],[x+2,y-9],[x+5,y-5],[x+5,y-1],[x+3,y+1]],'#75544b');
  poly(c,[[x-4,y-1],[x-3,y-6],[x-2,y-8],[x+2,y-8],[x+4,y-3],[x+2,y]],'#a58367');
  rect(c,x-3,y-8,5,1,'#dcc2a0');rect(c,x-1,y-4,2,2,'#684739');
 }
}

function stem(c,x,y,height,spread,variant=0){
 const peak=y-height;
 line(c,x,y,x+spread*.2,peak,leaves[1]);
 poly(c,[[x,y-4],[x-spread,y-8],[x-spread-2,y-11],[x-4,y-11],[x-1,y-7]],leaves[0]);
 poly(c,[[x,y-6],[x+spread,y-11],[x+spread+1,y-13],[x+3,y-12],[x+1,y-8]],leaves[2]);
 poly(c,[[x+1,peak+1],[x-2,peak-2],[x+1,peak-5],[x+4,peak-3],[x+5,peak],[x+3,peak+1]],
  variant%2?'#d2ab9c':'#d4bd78');
 rect(c,x+1,peak-3,2,2,'#ecd8a6');
}

function glassBench(c,fixture,passed){
 const w=fixture.w,half=w/2;
 tabletop(c,w,fixture.d,8,['#485445','#657460','#829174','#c0b99a']);
 rect(c,-half+1,-15,w-2,9,'#485343');
 rect(c,-half+2,-14,w-4,6,'#886a56');
 rect(c,-half+3,-13,w-6,2,'#4d5040');
 for(let i=0;i<3;i++)stem(c,-half+6+i*6,-11,8+i%2*3,4,i+passed);
 rect(c,-half+2,-9,w-4,2,'#a79173');
}

function propagationTable(c,fixture){
 tabletop(c,fixture.w,fixture.d,8,['#485445','#657460','#829174','#c0b99a']);
 for(const [i,x] of [-7,0,7].entries()){
  rect(c,x-3,-11,6,4,i%2?'#926d5c':'#a78466');
  rect(c,x-3,-11,6,1,'#c49d7a');
  line(c,x,-11,x+1,-15,leaves[1]);
  rect(c,x-2,-14,3,1,leaves[3]);
 }
}

function fernPlanter(c){
 poly(c,[[-8,-7],[7,-7],[6,1],[-5,1]],'#574a41');
 poly(c,[[-7,-6],[6,-6],[5,-1],[-4,0]],'#9a775d');
 rect(c,-8,-8,15,2,'#c18f68');
 for(const [x,y] of [[-9,-16],[-5,-20],[5,-22],[8,-16]]){
  line(c,0,-7,x,y,leaves[1],2);
  line(c,x,y,x+2,y+5,leaves[3]);
  rect(c,x-1,y+2,3,2,leaves[2]);
 }
}

function drawFixture(c,fixture,time){
 switch(fixture.kind){
  case 'orchard-table':orchardTable(c,fixture);break;
  case 'preserve-hutch':preserveHutch(c,fixture);break;
  case 'settle':settle(c,fixture);break;
  case 'cocoa-stove':cocoaStove(c,fixture,time);break;
  case 'cocoa-table':cocoaTable(c,fixture);break;
  case 'cocoa-sacks':cocoaSacks(c);break;
  case 'glass-bench':glassBench(c,fixture,fixture.x>0?1:0);break;
  case 'propagation-table':propagationTable(c,fixture);break;
  case 'fern-planter':fernPlanter(c);break;
 }
}

function cutaway(c,building){
 const {x,y,halfWidth,front,doorHalf,kind}=building,edge=y+front;
 const glass=kind==='butterfly-glasshouse';
 const dark=glass?'#41594e':trim[0],side=glass?'#748e7b':trim[1],top=glass?'#abbba0':trim[3];
 for(const [left,right] of [[x-halfWidth,x-doorHalf],[x+doorHalf,x+halfWidth]]){
  rect(c,left,edge-4,right-left,8,dark);rect(c,left+1,edge-5,right-left-2,4,side);
  rect(c,left+1,edge-5,right-left-2,1,top);
  for(const stop of [left+1,right-4]){rect(c,stop,edge-8,3,8,dark);rect(c,stop,edge-8,2,2,top);}
 }
}

export function easterInteriorSubjects(building,time=0){
 const subjects=building.furniture.map(fixture=>{
  const x=building.x+fixture.x,y=building.y+fixture.y;
  return {x,y,depth:y,paint:c=>{
   c.save();c.translate(x,y);drawFixture(c,fixture,time);c.restore();
  }};
 });
 const y=building.y+building.front;
 subjects.push({x:building.x,y,depth:y+1,paint:c=>cutaway(c,building)});
 return subjects;
}
