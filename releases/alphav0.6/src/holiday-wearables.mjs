import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {projectPoint} from './actor-projection.mjs';

const outline='#58384e', shadow='#a46186', plush='#d786a7', light='#efb8c3';
export function drawBunnyCostume(c,head,direction,time){
 const view=Math.min(direction,8-direction), mirror=direction>4?-1:1;
 const facingRight=view===2, rear=view>=3, tilt=Math.round(Math.sin(time*3)*.7);
 const points=vertices=>vertices.map(([x,y])=>({x:head.x+x*mirror,y:head.y+y}));
 const paint=(vertices,color)=>pixelPolygon(c,points(vertices),color);
 const ear=(x,y,lean,covered)=>{
  paint([[x-2,-4],[x-3+lean,y+4],[x-1+lean,y],[x+2+lean,y+1],[x+3+lean,y+5],[x+2,-4]],outline);
  paint([[x-1,-5],[x-2+lean,y+4],[x+lean,y+2],[x+2+lean,y+5],[x+1,-5]],covered?shadow:plush);
  if(!covered)paint([[x,-5],[x+lean,y+3],[x+1+lean,y+5],[x+1,-5]],light);
 };
 ear(facingRight?-2:-4,rear?-19:-20,-1+tilt,view>0);
 ear(facingRight?1:4,view===2?-17:-21,1+tilt,rear);
 paint([[-7,-2],[-6,-7],[-3,-10],[3,-10],[6,-7],[7,-1],[6,4],[4,6],[2,4],[3,1],[2,-4],[-2,-4],[-5,-1],[-4,4],[-6,5]],outline);
 paint([[-6,-2],[-5,-7],[-2,-9],[3,-8],[6,-6],[6,1],[5,3],[4,2],[4,-4],[2,-6],[-4,-5],[-5,4]],plush);
 if(rear)paint([[-5,-5],[4,-7],[6,-3],[5,4],[0,6],[-5,3]],shadow);
 else paint([[-5,-5],[-2,-8],[1,-8],[0,-6],[-3,-6]],light);
}

export function drawTurkeyTail(c,base,direction,scale=1){
 const center=projectPoint(base,direction);
 const feathers=['#8a5040','#a76241','#b87846','#bb8651','#b87846','#a76241','#8a5040'];
 for(let index=0;index<feathers.length;index++){
  const spread=index-3,height=(3-Math.abs(spread))*2+11;
  const tip3=[base[0]+spread*3.9*scale,base[1]-(10+Math.abs(spread)*.3)*scale,base[2]+height*scale];
  const tip=projectPoint(tip3,direction), left={x:tip.x-2.4*scale,y:tip.y+scale},right={x:tip.x+2.6*scale,y:tip.y+scale};
  pixelPolygon(c,[center,{x:left.x-1,y:left.y+4*scale},left,{x:tip.x,y:tip.y-1},right],outline);
  pixelPolygon(c,[{x:center.x,y:center.y-1},left,{x:tip.x,y:tip.y},right],feathers[index]);
  pixelLine(c,{x:left.x+.7*scale,y:left.y+2*scale},{x:right.x-.6*scale,y:right.y+1.5*scale},'#d3a16d',scale);
 }
}
