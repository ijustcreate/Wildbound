import {carProject,carForeshortening} from './car-projection.mjs';
import {RV_LOFT} from './rv-loft-layout.mjs';

// Native Explorer's actual south-facing sleep sprite has its head on the
// RIGHT, as confirmed by the authored rig render (not the old pose comment).
// Align that end with the single right-hand pillow in coach coordinates.
export function drawRvSleepingActor(c,rv,actor,time,size,animator){
 if(!rv)return;
 const a=rv.heading||0,x=Math.cos(a),y=carForeshortening(rv,Math.sin(a))*Math.sin(a),angle=Math.atan2(y,x);
 const center=carProject(rv,RV_LOFT.bed.x,RV_LOFT.bed.y,RV_LOFT.bed.z);
 c.save();c.translate(center.x,center.y);c.rotate(angle);c.scale(Math.hypot(x,y),1);
 // Origin correction for the native lying silhouette; keep the actual
 // in-game sprite size and expose the face instead of overdrawing a blanket.
 c.translate(5,6.5);
 animator.draw(c,{...actor,x:0,y:0,faceX:0,faceY:1,liveHeadwearPreviewView:0,
  groundHeight:0,jumpHeight:0,animationAction:'sleep',sleeping:1},time,size);
 c.restore();
}
