import {trainWorld} from './train-track.mjs';

function intersects(view,left,top,right,bottom) {
 return right>=view.left&&left<=view.right&&bottom>=view.top&&top<=view.bottom;
}

export function trainCarsInView(cars,view,art) {
 const hw=(view.right-view.left)/2,hh=(view.bottom-view.top)/2;
 const cx=view.left+hw,cy=view.top+hh;
 const custom=art&&Object.keys(art);
 return cars.filter(car=>{
  const foot=car.y-(car.z||0);
  // Custom views are billboard sprites and can extend beyond the native hull.
  if(custom?.some(key=>key.startsWith(car.kind+':'))&&
     intersects(view,car.x-280,foot-210,car.x+280,foot+90))return true;
  const c=Math.cos(car.a),s=Math.sin(car.a),ac=Math.abs(c),as=Math.abs(s);
  // Extend the pane vertically for the projected roof and wheels. Leave
  // room for couplers, the cowcatcher and the coarse 64-heading map view.
  const u=car.length/2+24,v=car.width/2+10;
  const pad=4+Math.ceil(Math.hypot(u,v)*Math.PI/64);
  const above=car.kind==='tender'?70:car.kind==='seats'||car.kind==='compartments'?96:132;
  const x=cx-car.x,y=cy+(above-10)/2-foot,w=hw+pad,h=hh+(above+10)/2+pad;
  // A diagonal carriage can miss the pane even if both screen axes overlap.
  return Math.abs(x)<=w+ac*u+as*v&&Math.abs(y)<=h+as*u+ac*v&&
   Math.abs(c*x+s*y)<=u+ac*w+as*h&&Math.abs(c*y-s*x)<=v+as*w+ac*h;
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
