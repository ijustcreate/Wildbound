import {mushroomActive} from './strange-mushroom.mjs';
import {easterCreekY,easterWaterBlocked} from './easter-wilds-layout.mjs';
import {easterBuildingAt,easterBuildingBlocked} from './easter-wilds-interiors.mjs';
import {halloweenBuildingAt,halloweenTownBlocked} from './halloween-town-layout.mjs';
import {HOLIDAY_CIRCLE,HOLIDAY_SCENE_ORIGIN,holidayLayoutPoint,holidaySceneScale,holidayWorldPoint} from './holiday-size.mjs';
import {thanksgivingBuildingAt,thanksgivingBuildingBlocked} from './thanksgiving-town-art.mjs';
import {christmasBuildingAt,christmasTownBlocked} from './christmas-town-layout.mjs';
export {HOLIDAY_HUB,HOLIDAY_DOORS,holidayHubBlocked,holidayDoorArrival} from './redwood-holiday-clearing.mjs';

export const HOLIDAY_ROOMS = Object.freeze({
  'holiday-halloween': {id:'holiday-halloween',name:'Halloween Town',flora:'#543a55',floor:'#544658',road:'#846a64',trim:'#d7854d',theme:'halloween'},
  'holiday-christmas': {id:'holiday-christmas',name:'Christmas Town',flora:'#448074',floor:'#a9c5c8',road:'#c9d9d2',trim:'#bb6d65',theme:'christmas'},
  'holiday-thanksgiving': {id:'holiday-thanksgiving',name:'Thanksgiving Town',flora:'#ad6d42',floor:'#6e774d',road:'#a99366',trim:'#d8a866',theme:'thanksgiving'},
  'holiday-easter': {id:'holiday-easter',name:'Easter Town',flora:'#bf8db1',floor:'#859e79',road:'#c6b48b',trim:'#efd68d',theme:'easter'},
});
export const holidayRoom = id => HOLIDAY_ROOMS[id] || null;
export const HOLIDAY_BOUNDS = Object.freeze({
 left:HOLIDAY_CIRCLE.x-HOLIDAY_CIRCLE.radius,right:HOLIDAY_CIRCLE.x+HOLIDAY_CIRCLE.radius,
 top:HOLIDAY_CIRCLE.y-HOLIDAY_CIRCLE.radius,bottom:HOLIDAY_CIRCLE.y+HOLIDAY_CIRCLE.radius,
});
export const HOLIDAY_EXIT = HOLIDAY_SCENE_ORIGIN;
export const HOLIDAY_ARRIVAL = Object.freeze({x:7900,y:5208});
export const HOLIDAY_HOUSES = Object.freeze([
  {id:'west',x:7700,y:5036,w:96,h:52},
  {id:'east',x:8080,y:5038,w:96,h:52},
  {id:'north',x:7900,y:4862,w:118,h:54},
]);
export const HOLIDAY_TREES = Object.freeze([
  [7558,4820],[7614,4770],[7693,4752],[7783,4735],[7884,4742],[8036,4734],[8147,4762],[8231,4808],
  [7560,4903],[7580,5050],[7555,5172],[7637,5228],[7708,5258],[7801,5246],[8016,5260],[8166,5251],
  [8252,5187],[8232,5092],[8258,4978],[8218,4884],[7762,4859],[8010,4851],[8149,4921],[7820,5004],
]);
export const EASTER_EGGS = Object.freeze(Array.from({length:40},(_,i)=>{
  const column=i%8,row=Math.floor(i/8);
  return {id:`egg-${i+1}`,x:7570+column*95+(row%2)*14+((i*11)%23),y:4708+row*141+((i*7)%37)};
}));
const within=(a,x,y,r=0)=>Math.abs(x-a.x)<a.w/2+r&&Math.abs(y-a.y)<a.h/2+r;
export function holidayWorldBounds(id){
 const {left,top,right,bottom}=HOLIDAY_BOUNDS;
 const a=holidayWorldPoint(id,{x:left,y:top}),b=holidayWorldPoint(id,{x:right,y:bottom});
 return {left:a.x,top:a.y,right:b.x,bottom:b.y};
}
export function holidayWorldBlocked(id,x,y,r=0,from=null){
 if(!holidayRoom(id))return false;
 ({x,y}=holidayLayoutPoint(id,{x,y}));r/=holidaySceneScale(id);
 if(mushroomActive(from)){
  const at={'holiday-easter':easterBuildingAt,'holiday-halloween':halloweenBuildingAt,
   'holiday-christmas':christmasBuildingAt,'holiday-thanksgiving':thanksgivingBuildingAt}[id];
  const old=holidayLayoutPoint(id,from);
  if(at?.(x,y)&&!at(old.x,old.y))return true;
 }
 const circle=HOLIDAY_CIRCLE;
 const distance=Math.hypot(x-circle.x,y-circle.y);
 if(distance+r>circle.radius)return true;
 if(distance>circle.radius-60-r&&holidayGroves.some(p=>
  (x-p.x)**2+(y-p.y)**2<(9+r)**2&&(id!=='holiday-easter'||!creekOpening(p))))return true;
 if(id==='holiday-halloween')return halloweenTownBlocked(x,y,r);
 if(id==='holiday-christmas')return christmasTownBlocked(x,y,r);
 const buildings=id==='holiday-easter'?easterBuildingBlocked(x,y,r):id==='holiday-thanksgiving'?thanksgivingBuildingBlocked(x,y,r):HOLIDAY_HOUSES.some(house=>within(house,x,y,r));
 return buildings||id==='holiday-easter'&&easterWaterBlocked(x,y,r)||
  HOLIDAY_TREES.some(([tx,ty])=>(x-tx)**2+(y-ty)**2<(9+r)**2);
}


// Break the tree line into groves with sightlines through to the mist.
export const holidayGroves=Array.from({length:84},(_,i)=>{
 const angle=i*Math.PI/42+.014*Math.sin(i*73);
 const distance=HOLIDAY_CIRCLE.radius-31+16*Math.cos(i*3.7);
 return {x:Math.round(HOLIDAY_CIRCLE.x+distance*Math.cos(angle)),
  y:Math.round(HOLIDAY_CIRCLE.y+distance*Math.sin(angle)),grove:i};
}).filter(({grove})=>grove%11!==4&&grove%11!==5);
export const creekOpening=({x,y})=>Math.abs(y-easterCreekY(x))<38;
