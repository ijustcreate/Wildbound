// Body footprint at the base of the native fireplace; the rendered face
// ends at y+3. A player's circular body stops at the lip, not inside the fire.
export function hearthIntrusion(hearth,x,y,radius=0,shape=hearth?.footprint){
 if(!hearth||hearth.destroyed)return 0;
 const {halfWidth=23,back=36,front=3}=shape||{};
 const dx=Math.abs(x-hearth.x)-halfWidth,dy=Math.abs(y-(hearth.y+(front-back)/2))-(front+back)/2;
 return Math.max(0,radius-(Math.hypot(Math.max(dx,0),Math.max(dy,0))+Math.min(Math.max(dx,dy),0)));
}
export function hearthBlocks(hearth,x,y,radius=0,from=null,shape){
 const next=hearthIntrusion(hearth,x,y,radius,shape);
 if(next<=1e-6)return false;
 // Let a character saved inside the formerly open arch retreat; no new entry.
 return !Number.isFinite(from?.x+from?.y)||next>=hearthIntrusion(hearth,from.x,from.y,radius,shape)-1e-6;
}
