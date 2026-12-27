import {EASTER_INTERACTIVE_PROPS} from './easter-wilds-layout.mjs';
import {easterPropState} from './easter-wilds-interactions.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

const bell=EASTER_INTERACTIVE_PROPS.find(prop=>prop.id==='easter-butterfly-bell');
const flower={x:bell.x-7,y:bell.y+15,altitude:6};
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const palette={
 outline:'#46353c',dark:'#76535e',apricot:'#cb8e74',light:'#f0c791',
 tail:'#718a79',vein:'#faf0bd',body:'#543d43',
};
const pixel=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};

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

export function drawEasterButterfly(c,butterfly){
 const {x,y,altitude,phase,heading,flying}=butterfly;
 const spread=flying?.36+.66*Math.abs(Math.cos(phase)):.57+Math.sin(phase)*.12;
 const roll=flying?Math.sin(phase)*.9:0;
 c.save();c.translate(Math.round(x),Math.round(y-altitude));
 const spot=(color,points,side)=>pixelPolygon(c,points.map(([x,y])=>({x:side*x*spread+heading*y*.24,y:y+side*roll})),color);
 for(const side of heading<0?[1,-1]:[-1,1]){
  spot(palette.outline,[[0,0],[2,-4],[5,-6],[8,-6],[9,-4],[7,-1],[5,1],[5,3],[3,4],[1,3]],side);
  spot(palette.apricot,[[.6,-.4],[2.1,-3.1],[5.4,-5.3],[7.2,-5.22],[8,-4.1],[6.37,-1.3],[4.23,.2],[1.3,.55]],side);
  spot(palette.light,[[2.2,-2],[4.6,-4.76],[6.65,-4.94],[6.4,-3.56],[4.2,-1.81]],side);
  spot(palette.tail,[[1.65,.62],[4.4,1],[4.3,2.72],[3,3.34],[1.2,2.48]],side);
  spot(palette.dark,[[4.62,-1.5],[6.5,-2.1],[6.4,-1.3],[4.7,.15],[3.38,.28]],side);
  if(spread>.68)spot(palette.vein,[[3,-2.9],[3.8,-3.66],[4.75,-3.62],[3.7,-2.24]],side);
 }
 pixel(c,palette.body,-.45,-3.8,1.45,7.3);
 pixel(c,'#cba17f',-.35,-1,1,2.5);
 for(const side of [-1,1]){
  pixelLine(c,{x:0,y:-3},{x:side*1.7,y:-6},palette.body);
  pixel(c,palette.light,side*1.7,-6,1,1);
 }
 c.restore();
}

export function easterButterflySubjects(g,time,bounds){
 if(g.trainTest?.design?.activeRoom!=='holiday-easter')return [];
 const actor=butterflyPosition(easterPropState(g,bell.id),time);
 if(bounds&&(actor.x<bounds.left-16||actor.x>bounds.right+16||actor.y-actor.altitude<bounds.top-16||actor.y-actor.altitude>bounds.bottom+16))return [];
 return [{x:actor.x,y:actor.y,depth:actor.y+1,paint:c=>drawEasterButterfly(c,actor)}];
}
