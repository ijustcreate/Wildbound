import {HOGWARTS_PLAN_SCALE as scale} from './hogwarts-coordinates.mjs';
export const GEOMETRY_FLOOR='hogwarts-floor-2';
export const GEOMETRY_ROOM='Classroom D';
export const GEOMETRY_BOUNDS=Object.freeze({x1:407*scale,y1:845*scale,x2:513*scale,y2:948*scale});
export const GEOMETRY_BOARD=Object.freeze({x:422*scale,y:849*scale,w:76*scale,h:40});
export const GEOMETRY_TEACHER_POINT=Object.freeze({x:478*scale,y:875*scale});
export const GEOMETRY_SEATS=Object.freeze([430,457].flatMap((x,col)=>[890,934].map((y,row)=>Object.freeze({id:'geometry-seat-'+row+'-'+col,x:x*scale,y:y*scale,side:0,cushionHeight:13,rx:10,ry:7,desk:{x:(x-10)*scale,y:(y-16)*scale,w:20*scale,h:9*scale}}))));
const prop=(kind,x,y,w,h,blocks=true,variant=0)=>({kind,x,y,w,h,blocks,dynamic:true,variant});
export function geometryClassroomFixtures(){
 return [...GEOMETRY_SEATS.flatMap((s,i)=>[
  prop('desk',s.desk.x/scale,s.desk.y/scale,s.desk.w/scale,s.desk.h/scale),
  {...prop('readingChair',s.x/scale-4,s.y/scale-4,8,8,true,10+i%2),angle:Math.PI},
 ]),prop('shelves',493,857,14,9),prop('sconce',414,857,5,5,false),prop('sconce',503,857,5,5,false)];
}
export function geometryRoomContains(p){const b=GEOMETRY_BOUNDS;return p.x>b.x1+4&&p.x<b.x2-4&&p.y>b.y1+4&&p.y<b.y2-4;}
