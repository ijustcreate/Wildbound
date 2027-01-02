import {EASTER_INTERACTIVE_PROPS} from './easter-wilds-layout.mjs';
import {easterPropState} from './easter-wilds-interactions.mjs';
import {drawEasterButterfly} from './woodland-butterfly-art.mjs';
export {drawEasterButterfly};

const bell=EASTER_INTERACTIVE_PROPS.find(prop=>prop.id==='easter-butterfly-bell');
const flower={x:bell.x-7,y:bell.y+15,altitude:6};
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
function butterflyPosition(motion,time){
 if(!motion.active)return {...flower,phase:time*2.85,heading:.28,flying:false};
 const {elapsed,progress}=motion;
 const opening=smooth(elapsed/.85),landing=smooth((1-progress)*6.15),activity=opening*landing;
 const angle=elapsed*1.98-.6;
 const orbitX=bell.x+Math.cos(angle)*(13+Math.sin(elapsed*.89)*3.4);
 const orbitY=bell.y+Math.sin(angle)*8+3;
 return {
  x:flower.x+(orbitX-flower.x)*activity,y:flower.y+(orbitY-flower.y)*activity,
  altitude:flower.altitude+(13.5+Math.sin(elapsed*5.2)*3.3)*activity,heading:Math.sin(angle),
  phase:elapsed*22.8,flying:true,
 };
}

export function easterButterflySubjects(g,time,bounds){
 if(g.trainTest?.design?.activeRoom!=='holiday-easter')return [];
 const actor=butterflyPosition(easterPropState(g,bell.id),time);
 if(bounds&&(actor.x<bounds.left-16||actor.x>bounds.right+16||actor.y-actor.altitude<bounds.top-16||actor.y-actor.altitude>bounds.bottom+16))return [];
 return [{x:actor.x,y:actor.y,depth:actor.y+1,paint:c=>drawEasterButterfly(c,actor)}];
}
