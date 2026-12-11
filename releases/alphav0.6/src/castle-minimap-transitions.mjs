import {drawMinimapTransitionIcon,minimapTransitionKind} from './minimap-transition-icon.mjs';

const offsets=[[0,0],[0,-8],[0,8],[8,0],[-8,0],[7,-7],[-7,-7],[7,7],[-7,7],
 [0,-15],[0,15],[15,0],[-15,0],[13,-9],[-13,-9],[13,9],[-13,9]];

export function drawCastleMapTransitions(ctx,transitions,mapX,mapY,bounds,twilight=false){
 const size=bounds.right-bounds.left<96?.75:1;
 const edge=5*size;
 const placed=[];
 const align=value=>size===1?Math.floor(value)+.5:value;
 for(const target of transitions){
  const x=mapX(target.x),y=mapY(target.y);
  const clampX=x=>align(Math.max(bounds.left+edge,Math.min(bounds.right-edge,x)));
  const clampY=y=>align(Math.max(bounds.top+edge,Math.min(bounds.bottom-edge,y)));
  const place=offsets.map(([dx,dy])=>({x:clampX(x+dx*size),y:clampY(y+dy*size)}))
   .find(point=>placed.every(mark=>Math.abs(point.x-mark.x)>=9*size||Math.abs(point.y-mark.y)>=9*size));
  if(place)placed.push({...place,anchorX:x,anchorY:y,kind:target.kind||minimapTransitionKind(target)});
 }
 ctx.save();ctx.strokeStyle=twilight?'#cc9deca0':'#cec4a789';ctx.lineWidth=1;
 for(const mark of placed){
  if(Math.hypot(mark.x-mark.anchorX,mark.y-mark.anchorY)<edge)continue;
  ctx.beginPath();ctx.moveTo(mark.anchorX,mark.anchorY);ctx.lineTo(mark.x,mark.y);ctx.stroke();
 }
 for(const mark of placed)drawMinimapTransitionIcon(ctx,mark.x,mark.y,mark.kind,size,twilight);
 ctx.restore();
}
