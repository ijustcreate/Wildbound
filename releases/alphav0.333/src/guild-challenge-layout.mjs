// The three authored rear guild arches share their visual and walkable anchors.
export const GUILD_ROOM='diagon-arena',GUILD_ENDLESS_ROOM='guild-endless-arena',GUILD_ENDLESS_NAME='The Endless Crucible';
export const GUILD_ENDLESS_BOUNDS=Object.freeze({x:0,y:0,w:540,h:420,left:0,top:0,right:540,bottom:420});
// Visual masonry rises outside the invariant 540×420 walkable footprint.
export const GUILD_ENDLESS_VIEW=Object.freeze({x:-16,y:-44,w:572,h:464});
export const GUILD_CHALLENGES=Object.freeze([
 {id:'ashen',label:'Ashen Sanctum',room:'ashen-duel-sanctum',x:7646,y:4465,return:{x:110,y:94},landing:{x:110,y:112},color:'#d6a36d'},
 {id:'alien',label:'Moonblossom Sanctum',room:'moonblossom-sanctum',x:7763,y:4465,return:{x:328,y:452},landing:{x:328,y:470},color:'#c694e0'},
 {id:'endless',label:'Endless Crucible',room:GUILD_ENDLESS_ROOM,x:7880,y:4465,return:{x:270,y:45},landing:{x:270,y:82},color:'#8acac3'}
]);
export const GUILD_DOORS=Object.freeze(Array.from({length:8},(_,i)=>{
 const a=(i+.5)*Math.PI/4-Math.PI/2;
 return {i,angle:a,x:270+Math.round(Math.cos(a)*243),y:210+Math.round(Math.sin(a)*192),spawnX:270+Math.round(Math.cos(a)*185),spawnY:210+Math.round(Math.sin(a)*145)};
}));
// The three irregular red contact silhouettes traced from the revision.
// Height is presentation only; collision follows the actual footprint polygon.
const rock=(id,x,y,h,base)=>Object.freeze({id,x,y,h,base:Object.freeze(base.map(([dx,dy])=>Object.freeze([x+dx,y+dy]))),kind:'rock'});
export const GUILD_COVER=Object.freeze([
 rock('northwest-boulder',162,145,36,[[-28,2],[-24,-7],[-11,-12],[8,-11],[23,-6],[29,3],[18,11],[-10,13],[-24,9]]),
 rock('southeast-boulder',373,278,48,[[-24,1],[-19,-9],[-5,-13],[12,-11],[25,-3],[24,8],[10,12],[-13,11],[-24,6]]),
 rock('southeast-stone',334,309,23,[[-15,2],[-11,-7],[0,-9],[12,-5],[16,4],[7,10],[-9,8]])
]);
export const guildEndlessRoom=room=>room===GUILD_ENDLESS_ROOM;
function footprintHit(points,x,y,r){
 let inside=false,best=Infinity;
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const [ax,ay]=points[j],[bx,by]=points[i],dx=bx-ax,dy=by-ay;
  if((ay>y)!==(by>y)&&x<ax+dx*(y-ay)/dy)inside=!inside;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
  best=Math.min(best,(x-ax-t*dx)**2+(y-ay-t*dy)**2);
 }
 return inside||best<r*r;
}
export function guildEndlessBlocked(x,y,r=7){
 if(((x-270)/(245-r))**2+((y-210)/(194-r))**2>1)return true;
 return GUILD_COVER.some(o=>footprintHit(o.base,x,y,r));
}
// The old central dais is now level combat floor, including on saved actors.
export function guildPlatformHeight(){return 0;}
export const guildDoorNear=p=>GUILD_CHALLENGES.find(a=>Math.hypot(p.x-a.x,p.y-a.y)<24);
