import {paintActorAO,paintSceneryAO,paintAORoomRim,ambientOcclusionStrength} from './ambient-occlusion.mjs';
import {drawToys,pondEnding} from './miniature-railway.mjs';
import {drawHolidayWork} from './holiday-work-art.mjs';
import {drawInteractionPrompts} from './interaction-prompts.mjs';
import {renderedEnemyActors} from './editor-render-visibility.mjs';
import {drawForestTree} from './forest-tree-art.mjs';
import {drawChristmasTree} from './holiday-decor.mjs';
import {drawItem} from './item-art.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {drawPortalFlash} from './portal-transition.mjs';
import {drawTwilightWorld} from './twilight-reality-art.mjs';
import {drawTwilightClearingSpiral} from './twilight-environment-art.mjs';
import {festivalGround,festivalSubjects,festivalAir} from './holiday-festival-art.mjs';
import {drawHolidayMist,drawSeasonalVerge} from './holiday-mist.mjs';
import {holidayGroves,creekOpening,HOLIDAY_BOUNDS,HOLIDAY_DOORS,HOLIDAY_EXIT,HOLIDAY_HOUSES,HOLIDAY_HUB,HOLIDAY_TREES,holidayRoom} from './holiday-layout.mjs';
import {holidayResidents,visibleHuntEggs} from './holiday-world.mjs';
import {drawPocketConsole,pocketConsoleSubject} from './holiday-console-prop.mjs';
import {EASTER_DETAIL_PROPS,EASTER_MAIN_PROPS} from './easter-wilds-layout.mjs';
import {drawEasterGround} from './easter-wilds-ground-art.mjs';
import {drawEasterMajor} from './easter-wilds-prop-art.mjs';
import {drawEasterDetail} from './easter-village-detail-art.mjs';
import {drawHolidayParticles} from './holiday-town-particles.mjs';
import {easterButterflySubjects} from './easter-butterflies.mjs';
import {EASTER_BUILDINGS,drawEasterBuildingInterior,easterBuildingAt,easterInteriorSubjects} from './easter-wilds-interiors.mjs';
import {HALLOWEEN_BEACON,HALLOWEEN_HOUSES,HALLOWEEN_ROCKS,HALLOWEEN_TREES,halloweenBuildingAt} from './halloween-town-layout.mjs';
import {drawHalloweenGround,drawHalloweenRock,drawHalloweenTree} from './halloween-ground-art.mjs';
import {drawHalloweenFixture,drawHalloweenReturnArch,drawHalloweenStructure,HALLOWEEN_SCENERY} from './halloween-scene-art.mjs';
import {holidayLayoutPoint,holidayLayoutView,holidaySceneScale,holidayWorldPoint,paintHolidayLayout} from './holiday-size.mjs';
import {THANKSGIVING_BUILDINGS,THANKSGIVING_YARD_PROPS,drawThanksgivingBuilding,drawThanksgivingGround,
 drawThanksgivingInterior,drawThanksgivingYardProp,thanksgivingBuildingAt,thanksgivingInteriorSubjects} from './thanksgiving-town-art.mjs';
import {houseTrim,roomTrim,furnishingTrim,christmasInterior,christmasSubjects} from './holiday-house-art.mjs';
import {CHRISTMAS_BUILDINGS,CHRISTMAS_YARD_PROPS,christmasBuildingAt} from './christmas-town-layout.mjs';
import {drawChristmasBuilding,drawChristmasGround,drawChristmasYardProp} from './christmas-town-art.mjs';
import {drawHalloweenBuildingInterior,halloweenInteriorSubjects} from './halloween-town-interiors.mjs';
import {drawHolidayCast} from './holiday-cast-art.mjs';
import {activeCarolStop} from './holiday-routines.mjs';
import {drawWorldSpeech} from './pixel-chat.mjs';
import {PLAYER_RENDER_SIZE} from './render-settings.mjs';

const shape=(c,points,color)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const daylight = {
 halloween: ['#312b40','#5d4657','#a16b59','#cf8e61','#f0af72'],
 christmas: ['#31454d','#4d6774','#9ebfbb','#e1e2cb','#f6edd1'],
 thanksgiving: ['#443a36','#71583e','#89684b','#c1935e','#e3bd7f'],
 easter: ['#505059','#816d87','#b687ac','#dabca9','#fae4ba'],
};
const emblemColor={pumpkin:'#dd9950',evergreen:'#b0c993',harvest:'#d6ac66',easter:'#e8a9c0'};
const halloweenScenery=[
 ...HALLOWEEN_HOUSES.map(p=>({...p,halloweenHouse:true})),
 ...HALLOWEEN_TREES.map(tree=>({x:tree.x,y:tree.y,halloweenTree:tree})),
 ...HALLOWEEN_ROCKS.map(p=>({...p,halloweenRock:true})),
 ...HALLOWEEN_SCENERY.map(p=>({...p,halloweenFixture:true})),
 {...HALLOWEEN_BEACON,kind:'square-beacon',halloweenFixture:true},
 ...[[7840,5141],[7950,5142],[7780,5070],[8015,5070],[7938,4948],[7683,4870],[8151,4874]]
  .map(([x,y])=>({x,y,kind:'batwood-lantern',halloweenFixture:true})),
 {...HOLIDAY_EXIT,depth:HOLIDAY_EXIT.y-58,halloweenGate:true},
];

function arch(c,x,y,width,height,fill) {
 const r=width/2;
 shape(c,[[x-r,y],[x-r,y-height+r],[x-r+3,y-height+3],[x-r+7,y-height],[x+r-7,y-height],[x+r-3,y-height+3],[x+r,y-height+r],[x+r,y]],fill);
}

function emblem(c,id,x,y){
 const color=emblemColor[id];
 if(!color)return;
 if(id==='pumpkin'){
  rect(c,x-5,y-2,11,6,'#a35f47');rect(c,x-3,y-3,7,7,color);rect(c,x+1,y-5,2,2,'#91a16d');
  rect(c,x-2,y-1,1,2,'#603f4f');rect(c,x+3,y-1,1,2,'#603f4f');
 }else if(id==='evergreen'){
  shape(c,[[x,y-6],[x+6,y+4],[x-6,y+4]],color);rect(c,x-1,y+4,3,3,'#b2926d');
 }else if(id==='harvest'){
  shape(c,[[x-2,y-5],[x+3,y-4],[x+6,y],[x+4,y+4],[x-4,y+4],[x-6,y]],color);rect(c,x-2,y,5,2,'#79734b');
 }else{
  shape(c,[[x-2,y-5],[x+2,y-5],[x+5,y-1],[x+5,y+4],[x+2,y+6],[x-3,y+6],[x-5,y+3],[x-5,y-1]],color);
  rect(c,x-4,y+1,9,2,'#f4d79a');
 }
}

let hubFloor;
function paintHolidayHubGround(c){
 const {x,y}=HOLIDAY_HUB;
 const ellipse=(rx,ry,phase=0)=>Array.from({length:40},(_,i)=>{
  const a=i/40*Math.PI*2,grain=1+Math.sin(a*5+phase)*.035+Math.cos(a*9)*.019;
  return [x+Math.round(Math.cos(a)*rx*grain),y+Math.round(Math.sin(a)*ry*grain)];
 });
 shape(c,ellipse(135,72),'#665f46');shape(c,ellipse(129,67,.4),'#807255');shape(c,ellipse(120,62,.7),'#9b8661');
 for(let i=0;i<72;i++){
  const a=i*2.399,dx=Math.cos(a)*(123+i%15),dy=Math.sin(a)*(63+i%10);
  rect(c,x+dx,y+dy,2+i%4,1,['#6c7049','#59633d','#8e8257'][i%3]);
  if(i%3===0)rect(c,x+dx+1,y+dy-2,2,2,'#7d8051');
 }
 for(let i=0;i<160;i++){
  const dx=(i*53)%240-120,dy=(i*37)%123-61;
  if((dx/119)**2+(dy/61)**2>1)continue;
  rect(c,x+dx,y+dy,1+(i%5),1+(i%11===0?1:0),['#74694e','#a79067','#b79d75','#897855'][i%4]);
 }
 let last=null;
 for(let i=0;i<=218;i++){
  const a=i/218*Math.PI*5.4-1.2,scale=i/218,r=6+scale*108;
  const point={x:x+Math.cos(a)*r,y:y+Math.sin(a)*r*.49};
  if(last){
   pixelLine(c,{x:last.x,y:last.y+2},{x:point.x,y:point.y+2},'#685740',5);
   pixelLine(c,last,point,i%21<7?'#c6a574':'#b69465',3);
  }
  last=point;
 }
 for(const door of HOLIDAY_DOORS){
  const p=door.threshold,nx=door.faceX,ny=door.faceY;
  for(let i=0;i<4;i++){
   const dx=p.x+nx*(7+i*7),dy=p.y+ny*(7+i*7);
   rect(c,dx-4,dy-1,9,4,'#635d49');rect(c,dx-3,dy-2,7,2,'#a89a71');
  }
 }
}

export function drawHolidayHubGround(c,g,visible){
 const t=g.trainTest;
 if(!t?.design.wildLands||t.design.activeRoom||t.wildLandsOverview||!visible(HOLIDAY_HUB,230))return;
 const left=HOLIDAY_HUB.x-154,top=HOLIDAY_HUB.y-104;
 if(!hubFloor){
  hubFloor=document.createElement('canvas');hubFloor.width=308;hubFloor.height=208;
  const pen=hubFloor.getContext('2d');pen.translate(-left,-top);paintHolidayHubGround(pen);
 }
 c.drawImage(hubFloor,left,top);
 if(t.activeTwilightReality){drawTwilightClearingSpiral(c,HOLIDAY_HUB,t.time);return;}
 const motion=t.holidayDoorMotion;
 if(motion?.until>t.time){
  const p=HOLIDAY_DOORS.find(door=>door.id===motion.id)?.threshold;
  if(p){c.save();c.globalAlpha=(motion.until-t.time)*.7;rect(c,p.x-7,p.y-2,14,3,emblemColor[motion.id]);c.restore();}
 }
}

export function drawHolidayHubDoor(c,door,t){
 const tree={kind:'tree',x:door.x,y:door.y-48,rootY:door.y-12,size:98,treeType:'pine',season:'summer',variant:'redwood'};
 drawForestTree(c,tree,t.time,{generatedEnvironment:'forest'});
 const x=door.x,y=door.y-10,opening=t.holidayDoorMotion?.id===door.id?Math.max(0,Math.min(1,(t.holidayDoorMotion.until-t.time)/.55)):0;
 shape(c,[[x-19,y+3],[x-18,y-25],[x-13,y-40],[x-6,y-44],[x+8,y-43],[x+16,y-37],[x+20,y-17],[x+20,y+3]],'#4a342e');
 shape(c,[[x-17,y+1],[x-15,y-29],[x-9,y-40],[x-6,y-40],[x-10,y-24],[x-9,y+2]],'#ae704f');
 rect(c,x+12,y-31,4,31,'#624334');
 arch(c,x,y,33,36,'#b07c53');arch(c,x,y,29,32,'#332938');
 const face=Math.max(5,Math.round(26*(1-opening*.85))),fx=x-(26-face)/2;
 arch(c,fx,y-1,face,29,door.room?'#755243':'#60463f');
 for(let i=0;i<face-3;i+=4)rect(c,fx-face/2+i+1,y-19,1,16,'#9b6a4d');
 if(opening>.3)arch(c,x+6,y-1,12,24,emblemColor[door.id]||'#887b75');
 else emblem(c,door.id,fx,y-16);
 rect(c,fx+face/2-4,y-13,2,4,'#c99165');
}

function ground(c,room,bounds){
 const {left,top,right,bottom}=HOLIDAY_BOUNDS, palette=daylight[room.theme];
 rect(c,bounds.left,bounds.top,bounds.right-bounds.left,bounds.bottom-bounds.top,palette[0]);
 shape(c,[[left,top+26],[left+29,top],[right-22,top],[right,top+26],[right,bottom-33],[right-26,bottom],[left+20,bottom],[left,bottom-25]],room.floor);
 c.save();c.beginPath();c.rect(left,top,right-left,bottom-top);c.clip();
 for(let y=Math.max(top,Math.floor(bounds.top/18)*18);y<Math.min(bottom,bounds.bottom+18);y+=18){
  for(let x=Math.max(left,Math.floor(bounds.left/16)*16);x<Math.min(right,bounds.right+16);x+=16){
   const n=(Math.imul(x,13399)^Math.imul(y,19507))>>>0;
   if(n%7<4)rect(c,x+n%14,y+n%13,n%5+1,1,n%2?`${palette[1]}55`:`${palette[3]}73`);
   if(n%17===0){rect(c,x-1,y,2,4,palette[2]);rect(c,x,y-1,2,2,palette[4]);}
  }
 }
 shape(c,[[7876,5320],[7869,5210],[7875,5164],[7842,5116],[7780,5107],[7730,5082],[7738,5067],[7804,5080],[7869,5063],[7881,5021],[7876,4922],[7884,4878],[7914,4878],[7921,4920],[7915,5022],[7928,5064],[7980,5077],[8041,5070],[8069,5088],[8063,5107],[7972,5116],[7927,5147],[7919,5214],[7924,5320]],room.road);
 for(let y=5148;y<5290;y+=12)rect(c,7880+y%9,y,14+(y%13),2,`${palette[4]}67`);
 if(room.theme==='thanksgiving'){
  for(const [x,y] of [[8048,5080],[8074,5074],[8117,5079]]){
   shape(c,[[x-11,y-3],[x+11,y-3],[x+10,y+6],[x-9,y+7]],'#a4937b');rect(c,x-7,y,14,2,'#c3b499');
  }
 }
 c.restore();
}

function cottage(c,room,p,time){
 const [dark,shade,mid,light,lit]=daylight[room.theme],{x,y,w,h}=p;
 const l=x-w*.5,r=x+w*.5,top=y-h*.52,floor=y+h*.49,peak=top-h*.85;
 shape(c,[[l-9,floor-8],[r+15,floor-7],[r+28,floor+4],[r+8,floor+10],[l-13,floor+8]],'#20283455');
 shape(c,[[l,top],[r,top],[r,floor],[l,floor]],shade);
 shape(c,[[r,top],[r+9,top-7],[r+9,floor-8],[r,floor]],dark);
 for(let u=top+6;u<floor;u+=6)rect(c,l+4,u,w-5,1,dark);
 rect(c,l+4,top+1,4,h-1,mid);rect(c,r-7,top+1,4,h-1,dark);
 const roof=[[l-8,top+1],[x-10,peak+3],[x+4,peak],[r+10,top-1],[r+3,top+9],[l-9,top+8]];
 shape(c,roof,dark);
 shape(c,[[l-5,top+1],[x-9,peak+6],[x+1,peak+3],[x-5,top+4]],mid);
 shape(c,[[x+1,peak+3],[r+5,top+1],[r+2,top+5],[x-5,top+4]],shade);
 if(room.theme!=='halloween')shape(c,[[l-5,top-1],[x-9,peak+5],[x+3,peak+2],[x-13,peak+16],[l+12,top-2]],light);
 for(const side of [-1,1]){
  const wx=x+side*w*.28;
  arch(c,wx,top+27,15,18,dark);arch(c,wx,top+24,10,13,lit);
  rect(c,wx,top+13,1,11,shade);rect(c,wx-4,top+18,10,1,shade);
 }
 arch(c,x,floor,21,31,dark);arch(c,x,floor-2,15,27,mid);rect(c,x+4,floor-15,2,2,lit);
 rect(c,x-13,floor,29,3,dark);rect(c,x-11,floor+3,25,2,light);
 for(let i=0;i<2;i++){
  const m=((time*14+i*17)%39);
  if(room.theme==='christmas')rect(c,r-11+m*.22,peak+12-m,3,2,'#e7e9df82');
 }
}

function localTree(c,room,t,x,y,i){
 const [shade,mid,light,highlight]=daylight[room.theme];
 const scale=1+(i%3)*.12;
 if(room.theme==='christmas'||room.theme==='thanksgiving'){
  const winter=room.theme==='christmas';
  drawForestTree(c,{kind:winter?'snow_tree':'tree',treeType:winter?'pine':'maple',season:winter?'winter':'autumn',x,y:y-35,rootY:y,size:80*scale},t.time,{generatedEnvironment:winter?'ice':'forest'});
  return;
 }
 c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);
 shape(c,[[-10,2],[-6,-12],[-6,-49],[-2,-59],[4,-45],[6,-10],[11,2],[4,0],[-1,5]],shade);
 rect(c,-5,-43,3,42,mid);rect(c,2,-38,2,37,shade);
 for(const [dx,dy] of [[-18,-37],[19,-45],[-2,-57]]){
  shape(c,[[-1,-17],[dx-2,dy],[dx+3,dy-1],[4,-27]],mid);
  if(room.theme==='halloween'&&i%3===1)continue;
  shape(c,[[dx-21,dy],[dx-16,dy-13],[dx-8,dy-19],[dx+8,dy-19],[dx+18,dy-11],[dx+23,dy+1],[dx+8,dy+7],[dx-12,dy+7]],room.flora);
  shape(c,[[dx-15,dy-9],[dx-8,dy-15],[dx+5,dy-16],[dx+13,dy-12],[dx+4,dy-10],[dx-6,dy-10]],highlight);
  shape(c,[[dx-19,dy],[dx-4,dy+2],[dx+6,dy+1],[dx+18,dy-4],[dx+16,dy+3],[dx+6,dy+8],[dx-12,dy+7]],light);
 }
 c.restore();
}

function seasonalDetails(c,room,t){
 if(room.theme==='christmas')drawChristmasTree(c,{x:7925,y:4953,w:44,h:28});
 if(room.theme==='halloween')for(const [x,y] of [[7780,5070],[7840,5141],[7950,5142],[8015,5070],[7938,4948]]){
  rect(c,x-1,y-25,2,25,'#372c40');rect(c,x-4,y-30,9,9,'#da975e');rect(c,x-3,y-28,7,5,'#f9b873');
  const glow=.78+Math.sin(t.time*4+x)*.13;rect(c,x-2,y-27,4,3,`rgba(255,231,154,${glow})`);
 }
 if(room.theme==='thanksgiving'){
  rect(c,8120,5091,2,15,'#573d32');rect(c,8111,5083,23,10,'#805938');
  rect(c,8113,5084,18,2,'#c8995b');rect(c,8116,5088,12,2,'#e4bd76');
 }
 const {x,y}=HOLIDAY_EXIT;
 shape(c,[[x-21,y+10],[x-22,y-10],[x-18,y-38],[x-8,y-52],[x+6,y-55],[x+16,y-42],[x+20,y-20],[x+20,y+7]],'#634536');
 shape(c,[[x-19,y+7],[x-16,y-37],[x-10,y-48],[x-6,y-49],[x-10,y-37],[x-9,y+7]],'#b1825e');
 arch(c,x,y+6,30,31,'#a77c64');arch(c,x,y+5,25,27,'#423346');
 rect(c,x-11,y+5,23,3,'#e5c297');
}

function turkeyShadow(c,actor){
 const {x,y}=actor;
 shape(c,[[x-14,y+2],[x-9,y-2],[x+4,y-3],[x+13,y-1],[x+13,y+4],[x+5,y+6],[x-8,y+5]],'#2b322848');
 shape(c,[[x-8,y+1],[x-4,y-2],[x+5,y-2],[x+8,y+1],[x+3,y+4],[x-6,y+4]],'#242a254e');
}

export function drawHolidayRoom(renderer,g,w,h,bounds,party,prompt){
 const room=holidayRoom(g.trainTest.design.activeRoom),t=g.trainTest,c=renderer.ctx;
 const visible=({x,y},pad=100)=>x+pad>=bounds.left&&x-pad<=bounds.right&&y+pad>=bounds.top&&y-pad<=bounds.bottom;
 const easter=room.theme==='easter',halloween=room.theme==='halloween',thanksgiving=room.theme==='thanksgiving',christmas=room.theme==='christmas';
 const scale=holidaySceneScale(room.id),layoutBounds=holidayLayoutView(room.id,bounds);
 const layoutParty=party.map(p=>holidayLayoutPoint(room.id,p));
 const layoutVisible=(p,pad)=>visible(holidayWorldPoint(room.id,p),pad*scale);
 const paintLayout=paint=>paintHolidayLayout(c,room.id,paint);
 const viewer=layoutParty.find(p=>!renderer.cameraOwnerIds?.length||renderer.cameraOwnerIds.includes(p.id));
 const ending=viewer?.field?.holidayProgress?.stories?.[room.theme];
 const openBuildings=new Map();
 const buildingAt=easter?easterBuildingAt:halloween?halloweenBuildingAt:thanksgiving?thanksgivingBuildingAt:christmasBuildingAt;
 for(const p of layoutParty){
  if(p.hp<=0||renderer.cameraOwnerIds?.length&&!renderer.cameraOwnerIds.includes(p.id))continue;
  const building=buildingAt(p.x,p.y);
  if(building&&layoutVisible(building,160))openBuildings.set(building.id,building);
 }
 // Clip exterior art at the cutaway. Large conifers and lamps can extend
 // across a wall even when their roots are well outside the building.
 const outdoors=openBuildings.size?new Path2D():null;
 if(outdoors){
  const {left,top,right,bottom}=layoutBounds;
  outdoors.rect(left,top,right-left,bottom-top);
  for(const b of openBuildings.values()){
   const half=b.halfWidth||b.w/2,front=b.h?b.h/2:b.front,back=b.back??-front;
   const roof=b.id==='bell-chapel'?51:christmas?44:40;
   outdoors.rect(b.x-half-2,b.y+back-roof,2*half+4,front-back+roof+4);
  }
 }
 paintLayout(()=>{
  const drawGround=easter?drawEasterGround:halloween?drawHalloweenGround:thanksgiving?drawThanksgivingGround:drawChristmasGround;
  drawGround(c,layoutBounds,t.time);
  festivalGround(c,room.theme,layoutBounds,ending);
  if(easter)for(const prop of EASTER_MAIN_PROPS)if(prop.kind==='spring-creek-bridge'&&layoutVisible(prop,75))drawEasterMajor(c,prop,g,t.time);
  for(const b of openBuildings.values()){
   if(easter)drawEasterBuildingInterior(c,b,t.time);
   if(halloween)drawHalloweenBuildingInterior(c,b,t.time);
   if(thanksgiving)drawThanksgivingInterior(c,b,t.time,{furniture:false});
   if(christmas)christmasInterior(c,b,t.time);
   else roomTrim(c,b,room.theme,t.time);
   if(g.liveEditView?.shadows!==false){const half=b.halfWidth||b.w/2,front=b.h?b.h/2:b.front,back=b.back??-front;paintAORoomRim(c,{left:b.x-half,top:b.y+back,right:b.x+half,bottom:b.y+front},{material:'wood',depth:8});}
  }
 });
 paintLayout(()=>drawSeasonalVerge(c,room.theme,layoutBounds,t.time));
 renderer.drawWorldLoot(g,w,h);
 renderer.drawCombatGround(g,w,h);
 if(easter){
  const ownedParty=party.filter(p=>!renderer.cameraOwnerIds?.length||renderer.cameraOwnerIds.includes(p.id));
  const eggs=new Map();
  for(const p of ownedParty)for(const egg of visibleHuntEggs(p))eggs.set(egg.id,egg);
  for(const egg of eggs.values())if(visible(egg,10))drawItem(c,'easter_egg',egg.x,egg.y-3,16);
 }
 const scenery=easter?[
  ...EASTER_MAIN_PROPS.filter(p=>p.kind!=='spring-creek-bridge'&&!openBuildings.has(p.kind)).map(p=>({...p,easterMajor:true})),
  ...EASTER_DETAIL_PROPS.map(p=>({...p,easterDetail:true})),
  ...[...openBuildings.values()].flatMap(building=>easterInteriorSubjects(building,t.time).map(p=>({...p,easterInterior:true}))),
 ]:halloween?[
  ...halloweenScenery.filter(p=>!p.halloweenHouse||!openBuildings.has(p.id)),
  ...[...openBuildings.values()].flatMap(p=>halloweenInteriorSubjects(p,t.time).map(a=>({...a,halloweenInterior:true}))),
 ]:thanksgiving?[
  ...THANKSGIVING_BUILDINGS.filter(p=>!openBuildings.has(p.id)).map(p=>({...p,thanksgivingBuilding:true})),
  ...[...openBuildings.values()].flatMap(p=>thanksgivingInteriorSubjects(p,t.time).map(a=>({...a,thanksgivingInterior:true}))),
  ...THANKSGIVING_YARD_PROPS.map(p=>({...p,thanksgivingYard:true})),
  ...HOLIDAY_TREES.map(([x,y],i)=>({x,y,tree:i})),
  {...HOLIDAY_EXIT,depth:HOLIDAY_EXIT.y-58,seasonalGate:'harvest'},
 ]:christmas?[
  ...CHRISTMAS_BUILDINGS.filter(p=>!openBuildings.has(p.id)).map(p=>({...p,christmasBuilding:true})),
  ...[...openBuildings.values()].flatMap(b=>christmasSubjects(b,t.time).map(p=>({...p,christmasInterior:true}))),
  ...CHRISTMAS_YARD_PROPS.filter(p=>p.kind!=='town-tree').map(p=>({...p,christmasYard:true})),
  {...HOLIDAY_EXIT,depth:HOLIDAY_EXIT.y-58,seasonalGate:'evergreen'},
 ]:[...HOLIDAY_HOUSES.map(house=>({...house,house:true})),...HOLIDAY_TREES.map(([x,y],i)=>({x,y,tree:i}))];
 // Attach small tabletop accents to the same depth as the furniture.
 if(!christmas)for(const b of openBuildings.values())for(const f of b.furniture){
  scenery.push({x:b.x+f.x,y:b.y+f.y,furnishing:true,paint:c=>furnishingTrim(c,b,f,t.time)});
 }
 const scene=[...scenery.map(prop=>({...prop,layoutProp:true})),
  ...holidayResidents(g),...renderedEnemyActors(g).filter(enemy=>enemy.hp>0&&!enemy.carriedBy&&!enemy.holidayTurkeyResident),...party];
 drawToys(c,g);
 scene.push(...festivalSubjects(room.theme,t.time,room.theme==='christmas'?pondEnding(g)||ending:ending,layoutVisible,layoutParty));
 for(const tree of holidayGroves){
  if(!layoutVisible(tree,195)||easter&&creekOpening(tree))continue;
  const {x,y,grove:i}=tree;
  const prop=easter?{easterMajor:true,kind:['blossom-apple','willow-lilac','golden-pear'][i%3],scale:1+i%4*.13,variant:i%5}:
   halloween?{halloweenTree:{...HALLOWEEN_TREES[i%HALLOWEEN_TREES.length],x,y,rootY:y,seed:i*71+12}}:{tree:i};
  scene.push({x,y,...prop,grove:i,layoutProp:true});
 }
 if(easter)for(const butterfly of easterButterflySubjects(g,t.time,layoutBounds))scene.push({...butterfly,easterButterfly:true,layoutProp:true});
 const pocket=pocketConsoleSubject(g,visible);if(pocket)scene.push({...pocket.station,pocket:true,y:pocket.depth});
 if(ambientOcclusionStrength()&&g.liveEditView?.shadows!==false)paintLayout(()=>{
  const props=scene.filter(a=>a.layoutProp).map(a=>a.tree!==undefined||a.halloweenTree?{...a,kind:'tree',size:a.halloweenTree?.size||a.size||92}:a.halloweenRock?{...a,kind:'rock'}:a.halloweenHouse||a.thanksgivingBuilding||a.christmasBuilding||a.house?{...a,kind:'house',size:a.w||a.halfWidth*2||80}:a);
  if(outdoors)c.clip(outdoors,'evenodd');
  paintSceneryAO(c,renderer,props,{bounds:layoutBounds,visible:layoutVisible,cacheKey:'holiday:'+room.id,materialFor:()=>christmas?'snow':'grass'});
 });
 const sortDepth=actor=>{
  const depth=actor.depth??actor.y;
  // The exit presents its opening to players approaching from north of the sill.
  if(easter&&Math.abs(actor.x-HOLIDAY_EXIT.x)<=22*scale&&actor.y>=HOLIDAY_EXIT.y-60*scale&&actor.y<=HOLIDAY_EXIT.y&&party.includes(actor)){
   return HOLIDAY_EXIT.y+1;
  }
  return actor.layoutProp?holidayWorldPoint(room.id,{x:actor.x,y:depth}).y:depth;
 };
 scene.sort((a,b)=>sortDepth(a)-sortDepth(b));
 for(const actor of scene){
  if(actor.layoutProp){
   if(!layoutVisible(actor,actor.grove===undefined?140:195))continue;
   paintLayout(()=>{
    if(outdoors&&!actor.furnishing&&!actor.easterInterior&&!actor.christmasInterior&&
     !actor.halloweenInterior&&!actor.thanksgivingInterior)c.clip(outdoors,'evenodd');
    // Adjacent orchard crowns overlap. Fade every intervening layer as a group.
    if(actor.grove!==undefined&&layoutParty.some(p=>Math.abs(p.x-actor.x)<(easter?94:66)&&
     p.y<actor.y&&p.y>actor.y-(easter?185:140)))c.globalAlpha*=.21;
    // Keep tall outdoor sprites from masking a room when its roof lifts.
    const tall=actor.tree!==undefined||actor.halloweenTree||actor.kind==='snow_tree'||
     actor.easterMajor&&['golden-pear','blossom-apple','willow-lilac'].includes(actor.kind);
    if(tall){
     const size=actor.size||actor.halloweenTree?.size||105;
     for(const b of openBuildings.values()){
      if(Math.abs(actor.x-b.x)<(b.halfWidth||b.w/2)+size*.55&&actor.y>b.y&&actor.y-b.y<size*1.7+45){
       c.globalAlpha*=.09;break;
      }
     }
     if(actor.christmasYard&&layoutParty.some(p=>Math.abs(p.x-actor.x)<size*.5&&p.y<actor.y&&p.y>actor.y-size*1.55))c.globalAlpha*=.17;
    }
    if(actor.festival)actor.festival(c);
    else if(actor.christmasInterior||actor.furnishing)actor.paint(c);
    else if(actor.easterMajor)drawEasterMajor(c,actor,g,t.time);
    else if(actor.easterDetail)drawEasterDetail(c,actor,t.time);
    else if(actor.easterInterior||actor.easterButterfly||actor.halloweenInterior)actor.paint(c);
    else if(actor.halloweenHouse)drawHalloweenStructure(c,actor,t.time);
    else if(actor.halloweenTree)drawHalloweenTree(c,actor.halloweenTree,t.time,layoutParty);
    else if(actor.halloweenRock)drawHalloweenRock(c,actor);
    else if(actor.halloweenFixture)drawHalloweenFixture(c,actor,t.time);
    else if(actor.halloweenGate)drawHalloweenReturnArch(c,actor,t.time,layoutParty);
    else if(actor.thanksgivingBuilding)drawThanksgivingBuilding(c,actor,t.time);
    else if(actor.thanksgivingYard)drawThanksgivingYardProp(c,actor,t.time);
    else if(actor.thanksgivingInterior)actor.paint(c);
    else if(actor.christmasBuilding)drawChristmasBuilding(c,actor,t.time,activeCarolStop(g));
    else if(actor.christmasYard)drawChristmasYardProp(c,actor,t.time);
    else if(actor.seasonalGate)drawHolidayHubDoor(c,{...actor,id:actor.seasonalGate,room:room.id},t.time);
    else if(actor.house)cottage(c,room,actor,t.time);
    else if(actor.tree!==undefined)localTree(c,room,t,actor.x,actor.y,actor.tree);
    const building=actor.easterMajor?EASTER_BUILDINGS.find(b=>b.id===actor.kind):
     actor.halloweenHouse||actor.thanksgivingBuilding||actor.christmasBuilding?actor:null;
    if(building)houseTrim(c,building,room.theme,t.time);
   });
   continue;
  }
  if(!visible(actor,140))continue;
  if(g.liveEditView?.shadows!==false&&!actor.pocket)paintActorAO(c,actor,party.includes(actor)?PLAYER_RENDER_SIZE:actor.size||43,{},christmas?'snow':'grass');
  if(actor.figure==='turkey'||actor.holidayTurkey)turkeyShadow(c,actor);
  if(actor.pocket)drawPocketConsole(c,g.pocketConsole);
  else if(actor.holidayCast){
   drawHolidayWork(c,actor);
   drawHolidayCast(c,actor,g.time,renderer.animator);
   if(actor.caroling){
    const phase=(g.time*.95+(actor.id==='buddy'?.43:0))%1;
    const x=Math.round(actor.x+(actor.id==='buddy'?-12:10)+Math.sin(phase*6.3)*3),y=Math.round(actor.y-53-phase*15);
    c.save();c.globalAlpha=Math.sin(Math.PI*phase);
    rect(c,x,y,2,7,'#d9b16f');rect(c,x-3,y+5,4,3,'#fbdf9f');rect(c,x+2,y,3,2,'#edca86');
    c.restore();
   }
  }
  else {
   const size=party.includes(actor)?PLAYER_RENDER_SIZE:actor.kind==='bat'?48:actor.holidayTurkey?42:71;
   renderer.animator.draw(c,actor.kind?actor:{...actor,kind:'player'},g.time,size);
   const turkey=actor.heldChickenId&&g.enemies.find(enemy=>enemy.id===actor.heldChickenId&&enemy.holidayTurkey);
   if(turkey){
    const carried={...turkey,x:actor.x+6,y:actor.y-18,faceX:actor.faceX,faceY:actor.faceY,carriedFlap:true};
    if(turkey.holidayTurkeyResident)drawHolidayCast(c,{...carried,id:turkey.holidayTurkeyResident,figure:'turkey'},g.time,renderer.animator);
    else renderer.animator.draw(c,carried,g.time,39);
    if(turkey.holidayProtestUntil>g.time)drawWorldSpeech(c,{text:'Put me down, put me down!',
     anchorX:carried.x,anchorY:carried.y-15,bounds,maxWidth:120,
     avoid:[{x:actor.x-22,y:actor.y-57,w:44,h:56}]});
   }
  }
 }
 paintLayout(()=>{
  drawHolidayParticles(c,room.theme,layoutBounds,t.time);
  if(outdoors){
   const {left,top,right,bottom}=layoutBounds;
   c.save();c.clip(outdoors,'evenodd');
   c.fillStyle='#22162d46';c.fillRect(left,top,right-left,bottom-top);
   festivalAir(c,room.theme,layoutBounds,t.time);
   c.restore();
  }else festivalAir(c,room.theme,layoutBounds,t.time);
 });
 paintLayout(()=>drawHolidayMist(c,room.theme,layoutBounds,t.time));
 for(const actor of scene)if(actor.say&&actor.holidayCast&&visible(actor,0)){
  drawWorldSpeech(c,{text:actor.say,anchorX:actor.x,anchorY:actor.y-80,bounds,maxWidth:150,
   avoid:party.map(p=>({x:p.x-20,y:p.y-64,w:40,h:64}))});
 }
 renderer.drawCombatProjectiles(g,w,h);
 c.restore();
 drawTwilightWorld(renderer,g,w,h);
 drawPortalFlash(c,g,w,h,renderer.cameraOwnerIds);
 c.fillStyle='#2e2d3de8';c.fillRect(12,10,Math.min(w-24,room.name.length*8+22),27);
 c.fillStyle='#fae2ba';c.textAlign='left';c.font='bold 13px system-ui';c.fillText(room.name,22,28);
 drawInteractionPrompts(c,renderer,w,h,party.map(player=>({player,prompt:prompt(g,player)})));
}
