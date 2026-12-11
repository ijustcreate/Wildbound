import {trainWorld} from './train-track.mjs';

function intersects(view,left,top,right,bottom) {
 return right>=view.left&&left<=view.right&&bottom>=view.top&&top<=view.bottom;
}

export function trainCarsInView(cars,view) {
 return cars.filter(car=>{
  const cos=Math.abs(Math.cos(car.a)),sin=Math.abs(Math.sin(car.a));
  const halfX=(cos*car.length+sin*car.width)/2+24;
  const halfY=(sin*car.length+cos*car.width)/2+150;
  return intersects(view,car.x-halfX,car.y-halfY-(car.z||0)-116,car.x+halfX,car.y+halfY);
 });
}

// Staff stand on the floor or cross a gangway. The service envelope also
// covers the space between cars and the billboard's existing visibility pad.
export function trainStaffInView(cars,view) {
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 for(const car of cars){
  const cos=Math.abs(Math.cos(car.a)),sin=Math.abs(Math.sin(car.a));
  const halfX=(cos*car.length+sin*car.width)/2+90;
  const halfY=(sin*car.length+cos*car.width)/2+90;
  left=Math.min(left,car.x-halfX);right=Math.max(right,car.x+halfX);
  top=Math.min(top,car.y-halfY-20-(car.z||0));bottom=Math.max(bottom,car.y+halfY);
 }
 return intersects(view,left,top,right,bottom);
}

export function trainExhaustInView(view,x,y,size,cloudExtent) {
 return cloudExtent
  ?intersects(view,x-cloudExtent,y-cloudExtent,x+cloudExtent,y+cloudExtent)
  :intersects(view,x,y,x+size,y+size);
}

export const TRAIN_HEADLIGHT_LENGTH=420;
export const TRAIN_HEADLIGHT_SPREAD=125;

export function visibleTrainHeadlight(engine,view) {
 const origin=trainWorld(engine,engine.length*.48,0,38);
 const corners=[[0,-9],[0,9],[-3,-5],[4,-5],[4,5],[-3,5],
  [TRAIN_HEADLIGHT_LENGTH,-TRAIN_HEADLIGHT_SPREAD],[TRAIN_HEADLIGHT_LENGTH,TRAIN_HEADLIGHT_SPREAD]];
 const cos=Math.cos(engine.a),sin=Math.sin(engine.a);
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 for(const [x,y] of corners){
  const px=origin.x+cos*x-sin*y,py=origin.y+sin*x+cos*y;
  left=Math.min(left,px);right=Math.max(right,px);top=Math.min(top,py);bottom=Math.max(bottom,py);
 }
 if(intersects(view,left,top,right,bottom))return origin;
}
