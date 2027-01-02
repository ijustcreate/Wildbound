// Solid equipment and its work positions share one definition, in street units.
// The last four fields give the footprint and the height for cast shadows.
import {PARK_SHIFT} from './maple-park-layout.mjs';
export const LEFT_NEIGHBOR_BALL_KEY='yard:0:4';
const plans=[
 [['grill',49,-4,44,26,36],['picnic',55,-4,52,30,19],['chair',55,-1.6,21,21,22,2],
  ['bike',67,-3,0,0,0],['ball',61,-3,0,0,0],['sand',89,-3,96,59,6],['scooter',84,-7,30,12,27]],
 [['pingpong',205,-42,106,55,26],['chair',192,-42,21,21,22,3],['chair',192,-40,21,21,22,3],['cooler',220,-42,28,21,18]],
 [['repair',234,102,60,22,42],['tools',234,96,64,24,24],['chair',233,111,21,21,22,0],['radio',236,111,26,17,22]],
 [['roses',211,173,70,22,48],['chair',215,173,21,21,22,0],['tea',218,173,38,27,19],['chair',221,173,21,21,22,0]],
 [['mint',86,266,76,46,11],['mint',86,272,76,46,11],['mint',93,266,76,46,11],['lemon',105,266,46,27,57],
  ['chair',108,273,21,21,22,1],['chalk',99,270,0,0,0],['scooter',110,267,30,12,27]],
 [['desk',123,265,54,31,21],['chair',123,267.6,21,21,22,2],['books',118,266,27,16,20],['lilies',132,265,57,41,12]],
 [['oven',15,276,58,43,56],['dough',21,276,58,30,21],['herbs',31,277,70,40,12],
  ['chair',37,278,21,21,22,1],['chair',37,275,21,21,22,1]],
 [['feeder',10,185,18,15,51],['bath',20,185,31,19,22],['chair',5,185,21,21,22,3]]
];
// [station, activity, standing offset X/Y in pixels, facing X/Y]
const roles=[
 [[0,'grill',0,26,0,-1],[2,'picnic',0,22,0,-1],[3,'ride',0,0,1,0],[4,'watch',0,24,0,-1]],
 [[0,'rally',-69,0,1,0],[0,'rally',69,0,-1,0]],
 [[0,'repair',0,25,0,-1]],
 [[1,'read',0,23,0,1]],
 [[0,'water',0,36,0,-1],[5,'hop',0,0,0,1],[3,'pick',-35,0,1,0]],
 [[1,'write',0,22,0,-1]],
 [[0,'bake',0,34,0,-1]],
 [[0,'feed',31,2,-1,0]]
];
export function makeYard(i,X,Y){
 const props=plans[i].map(([kind,u,v,w,h,z,artTurn=0],slot)=>({
  yardKey:"yard:"+i+":"+slot,
  kind,x:X(u)-w/2,y:Y(v+(i===1?PARK_SHIFT:0))-h/2,w,h,z,artTurn,cx:X(u),cy:Y(v+(i===1?PARK_SHIFT:0))
 }));
 const jobs=roles[i].map(([k,action,dx,dy,faceX,faceY])=>{
  const f=props[k];
  return {action,f,x:f.cx+dx,y:f.cy+dy,faceX,faceY};
 });
 return {props,jobs,chairs:props.filter(f=>f.kind==='chair'),patio:jobs[0]};
}
export const yardPads={
 grill:[40,9,9,6],pingpong:[0,0,10,6],repair:[0,-39,5,9],
 roses:[60,0,10,4],desk:[-24,12,7,5],oven:[40,4,9,5]
};
