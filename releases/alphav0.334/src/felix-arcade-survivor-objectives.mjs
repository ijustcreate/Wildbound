// Control zones use one shared ground radius for capture and rendering.
export const HUNT_ZONE_RADIUS=48,HUNT_ZONE_DURATION=7,HUNT_ZONE_HALF=HUNT_ZONE_DURATION/2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const huntZoneContains=(o,p)=>Math.hypot(o.x-p.x,o.y-p.y)<=HUNT_ZONE_RADIUS;
export function huntZoneGuardianKind(climate,wave){
 if(climate==='snow')return wave>=7?'wolf':'ghost';
 if(climate==='desert')return wave>=8?'imp':'slime';
 if(climate==='marsh')return wave>=6?'spider':'slime';
 return wave>=9?'tree_ent':wave>=5?'spider':'slime';
}
export function drawHuntControlZone(c,x,y,o,active=false){
 const priorAlpha=c.globalAlpha,progress=clamp(o.progress/HUNT_ZONE_DURATION,0,1),color=active?'#b8e6a4':'#75c4aa';
 // The translucent floor is readable under foes, paths and grass.
 for(const [s,a] of [[1,.12],[.86,.11],[.66,.10]]){c.globalAlpha=a+(active?.03:0);c.fillStyle=color;c.beginPath();c.arc(Math.round(x),Math.round(y),HUNT_ZONE_RADIUS*s,0,Math.PI*2);c.fill();}
 c.globalAlpha=.43;c.lineWidth=1;c.strokeStyle=color;c.beginPath();c.arc(x,y,HUNT_ZONE_RADIUS-.5,0,Math.PI*2);c.stroke();
 if(progress>0){c.globalAlpha=.87;c.lineWidth=2;c.strokeStyle='#d7f1b0';c.beginPath();c.arc(x,y,HUNT_ZONE_RADIUS-1,-Math.PI/2,-Math.PI/2+Math.PI*2*progress);c.stroke();}
 c.lineWidth=1;c.globalAlpha=priorAlpha;
}
export function drawHuntZoneMarker(c,x,y,active=false){
 x=Math.round(x);y=Math.round(y);const prior=c.globalAlpha;c.globalAlpha=1;c.fillStyle='#18272d';
 for(let row=0;row<6;row++){const half=Math.min(4,row);c.fillRect(x-half,y+row-3,half*2+1,1);}
 c.fillStyle=active?'#f4fcaf':'#a9ef9a';
 for(let row=0;row<4;row++)c.fillRect(x-row,y+row-2,row*2+1,1);
 c.globalAlpha=prior;
}

// One tiny marker for the closest unfinished control zone. A zone whose
// center is already visible needs no UI arrow: its filled ground is the cue.
export function huntZoneEdgeIndicator({player,objectives=[],viewX,viewY,width,height,top=46,bottom=12}){
 if(!player)return null;
 let nearest=null,best=Infinity;for(const o of objectives){if(o.done||o.kind!=='zone')continue;const d=Math.hypot(o.x-player.x,o.y-player.y);if(d<best){nearest=o;best=d;}}
 if(!nearest)return null;
 const tx=nearest.x-viewX,ty=nearest.y-viewY;
 if(tx>=0&&tx<=width&&ty>=top&&ty<=height-bottom)return null;
 const left=8,right=width-8,upper=top+8,lower=height-bottom-8;
 const x=clamp(player.x-viewX,left,right),y=clamp(player.y-viewY,upper,lower);
 const dx=tx-x,dy=ty-y,n=Math.hypot(dx,dy);if(n<.01)return null;
 const nx=dx/n,ny=dy/n,ax=nx>0?(right-x)/nx:nx<0?(left-x)/nx:Infinity,ay=ny>0?(lower-y)/ny:ny<0?(upper-y)/ny:Infinity,t=Math.min(ax,ay);
 return {x:Math.round(x+nx*t),y:Math.round(y+ny*t),angle:Math.atan2(ny,nx),id:nearest.id};
}
export function drawHuntZoneEdge(c,options){
 const marker=huntZoneEdgeIndicator(options);if(!marker)return false;
 const nx=Math.cos(marker.angle),ny=Math.sin(marker.angle),old=c.globalAlpha;
 // Tiny integer pixels, no map background or world-overlay panel. The
 // narrow dark edge keeps its direction readable over any biome or enemy.
 for(let yy=-5;yy<=5;yy++)for(let xx=-5;xx<=5;xx++){
  const forward=xx*nx+yy*ny,across=Math.abs(-xx*ny+yy*nx);
  if(forward<-4||forward>5||across>(5-forward)*.46)continue;
  const face=forward>=-3&&forward<=4&&across<=(4-forward)*.38;
  c.globalAlpha=face?.88:.70;c.fillStyle=face?'#a9ef9a':'#26383a';c.fillRect(marker.x+xx,marker.y+yy,1,1);
 }
 c.globalAlpha=old;return true;
}
