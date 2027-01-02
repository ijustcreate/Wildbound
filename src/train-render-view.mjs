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
 const origin=trainWorld(engine,engine.length/2+7,0,0);
 const corners=[[0,-9],[0,9],[-3,-5],[4,-5],[4,5],[-3,5],
  [TRAIN_HEADLIGHT_LENGTH,-TRAIN_HEADLIGHT_SPREAD],[TRAIN_HEADLIGHT_LENGTH,TRAIN_HEADLIGHT_SPREAD]];
 const cos=Math.cos(engine.a),sin=Math.sin(engine.a);
 let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
 for(const [x,y] of corners){
  const px=origin.x+cos*x-sin*y,py=origin.y-(origin.z||0)+sin*x+cos*y;
  left=Math.min(left,px);right=Math.max(right,px);top=Math.min(top,py);bottom=Math.max(bottom,py);
 }
 if(intersects(view,left,top,right,bottom))return origin;
}

// Headlamp is a ground light, not a screen-space triangle over the train.
// Paint before vehicles and structures so the train naturally occludes every
// rear/side view. Nested tapered layers soften edges and fade to zero.
export function paintTrainHeadlightBeam(ctx,engine,origin,dark=1){
 if(!origin)return false;
 ctx.save();ctx.translate(origin.x,origin.y-(origin.z||0));ctx.rotate(engine.a);ctx.globalCompositeOperation='screen';
 const length=TRAIN_HEADLIGHT_LENGTH,spread=TRAIN_HEADLIGHT_SPREAD;
 for(const [width,alpha] of [[1,.15],[.66,.18],[.33,.22]]){
  const r=spread*width,light=ctx.createLinearGradient(0,0,length,0),a=alpha*Math.min(1,Math.max(0,dark)*1.8);
  light.addColorStop(0,'rgba(255,228,156,'+(a*.65)+')');light.addColorStop(.12,'rgba(255,228,156,'+a+')');light.addColorStop(.56,'rgba(255,228,156,'+(a*.48)+')');light.addColorStop(.86,'rgba(255,228,156,'+(a*.08)+')');light.addColorStop(1,'rgba(255,228,156,0)');
  ctx.fillStyle=light;ctx.beginPath();ctx.moveTo(0,-3*width);ctx.quadraticCurveTo(length*.48,-r*.45,length*.86,-r);ctx.quadraticCurveTo(length,-r*.5,length,0);ctx.quadraticCurveTo(length,r*.5,length*.86,r);ctx.quadraticCurveTo(length*.48,r*.45,0,3*width);ctx.closePath();ctx.fill();
 }
 ctx.restore();return true;
}
