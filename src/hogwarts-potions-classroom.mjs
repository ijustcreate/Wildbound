import {HOGWARTS_PLAN_SCALE as scale} from './hogwarts-coordinates.mjs';

const anchor=(x,y)=>Object.freeze({x:x*scale,y:y*scale});

export const POTIONS_CLASSROOM=Object.freeze({
 floor:'hogwarts-b2',
 name:'Potions Classroom',
 bounds:Object.freeze({x1:445,y1:704,x2:573,y2:829}),
 teacher:Object.freeze({x:492,y:744}),
 student:Object.freeze({x:532,y:775}),
 stations:Object.freeze([
  Object.freeze({id:'hogwarts-b2-potions-classroom-color-changing-practice-cauldron',label:'Stir the practice cauldron',
   anchor:anchor(512,744),duration:5,response:'Green turns violet as the sample settles. Three bubbles escape before the surface clears.',sound:'brew'}),
  Object.freeze({id:'hogwarts-b2-potions-blackboard',label:'Read the Potions notes',
   anchor:anchor(548,735),duration:7,response:'Forest tonic · Use two Frostberries at the lower bench. Trim and weigh both first, then add them to the warm cauldron.'}),
  Object.freeze({id:'hogwarts-b2-potions-forest-tonic',label:'Brew Forest tonic · 2 Frostberries',
   anchor:anchor(488,819),duration:5,recipe:'potion',sound:'brew'}),
 ]),
});

const [practice,notes,brew]=POTIONS_CLASSROOM.stations;
const fixture=(kind,x,y,w,h,{id,blocks=true,variant=0}={})=>({
 kind:'potions-'+kind,x:x-w/2,y:y-h/2,w,h,id,blocks,variant,dynamic:true,
});
export function potionsClassroomFixtures(){
 return [
  fixture('hood',509,719,26,8,{blocks:false}),
  fixture('teacher',509,730,44,11,{id:practice.id}),
  fixture('board',546,724,26,8,{id:notes.id}),
  fixture('shelf',465,721,20,11),
  fixture('shelf',565,721,11,9,{variant:1}),
  fixture('window',450,720,5,12,{blocks:false}),
  fixture('sink',455,737,12,10),
  fixture('lamp',481,714,4,4,{blocks:false}),
  fixture('lamp',530,715,4,4,{blocks:false}),
  fixture('lamp',566,751,4,4,{blocks:false}),
  fixture('student',467,783,16,26),
  fixture('student',548,784,17,29,{variant:1}),
  fixture('trolley',485,776,11,18),
  fixture('trolley',531,790,10,14,{variant:1}),
  fixture('brew',487,805,34,12,{id:brew.id}),
  fixture('baskets',564,816,10,9),
 ];
}
