import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

// Native woodland flutter art shared by Easter, Maple and Fossil Hollow.
const woodlandPalette={
 outline:'#46353c',dark:'#76535e',apricot:'#cb8e74',light:'#f0c791',
 tail:'#718a79',vein:'#faf0bd',body:'#543d43',
};
const pixel=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};

export function drawEasterButterfly(c,butterfly,palette=woodlandPalette){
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
