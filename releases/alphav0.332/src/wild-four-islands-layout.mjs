// Four shorelines faithfully traced from the user-marked Wild Lands atlas.
// Atlas screenshot factor .131*1.25; seams (48,173) = (9332,-1232).
// These are isolated sand islands, not connected to the old mainland or railway.
const traced=[{"id":"northwest","shelf":64,"outer":[[11042,-365],[11060,-475],[11103,-572],[11201,-731],[11298,-756],[11384,-756],[11457,-731],[11512,-676],[11543,-591],[11537,-511],[11506,-426],[11457,-377],[11372,-353],[11274,-304],[11146,-273],[11079,-285]],"cores":[[[11121,-511],[11176,-585],[11268,-646],[11329,-652],[11384,-615],[11408,-554],[11421,-469],[11390,-408],[11323,-371],[11219,-365],[11146,-395],[11121,-444]]],"props":[["palm",11127,-426,89],["palm",11451,-627,78],["dune",11292,-536,43],["cactus",11353,-463,32],["rock",11201,-334,31]]},{"id":"southwest","shelf":48,"outer":[[11127,-84],[11182,-145],[11280,-176],[11359,-163],[11414,-127],[11445,-59],[11433,-17],[11384,32],[11317,69],[11195,69],[11146,20]],"cores":[[[11158,-84],[11225,-133],[11286,-145],[11347,-127],[11384,-78],[11396,-23],[11341,26],[11219,26],[11170,-5]]],"props":[["palm",11176,-78,71],["cactus",11274,-66,29],["rock",11353,-11,30]]},{"id":"central","shelf":68,"outer":[[11561,-218],[11634,-292],[11720,-365],[11787,-463],[11836,-579],[11891,-627],[11934,-646],[11988,-621],[12001,-572],[12074,-511],[12159,-444],[12294,-395],[12373,-334],[12410,-230],[12428,-121],[12392,-72],[12318,-29],[12233,-5],[12062,-11],[11946,32],[11848,50],[11714,26],[11653,-29],[11604,-90]],"cores":[[[11689,-273],[11763,-340],[11854,-383],[11958,-401],[12031,-383],[12123,-347],[12202,-292],[12263,-249],[12318,-188],[12318,-139],[12214,-108],[12098,-90],[11970,-66],[11830,-72],[11763,-114],[11714,-182]],[[11842,-475],[11860,-511],[11885,-536],[11909,-517],[11915,-469],[11879,-463]]],"props":[["palm",11659,-169,94],["palm",12337,-121,90],["palm",12263,-347,70],["dune",11958,-285,60],["dune",12098,-157,46],["cactus",11854,-188,36],["cactus",12172,-273,31],["rock",11756,-78,38],["rock",12276,-218,37]]},{"id":"eastern-rock","shelf":42,"outer":[[12575,-35],[12617,-84],[12666,-114],[12715,-96],[12746,-59],[12746,-29],[12703,-5],[12642,-17]],"cores":[],"props":[["rock",12666,-59,43]]}];
function shape(points){
 const a=points.flatMap(([x,y],i)=>{const [nx,ny]=points[(i+1)%points.length];return [[x*.86+nx*.14,y*.86+ny*.14],[x*.14+nx*.86,y*.14+ny*.86]];});
 const edges=a.map(([x,y],i)=>{const [nx,ny]=a[(i+1)%a.length],dx=nx-x,dy=ny-y;return {x,y,dx,dy,ny,recip:1/(dx*dx+dy*dy||1)};});
 return {edges,left:Math.min(...points.map(a=>a[0])),right:Math.max(...points.map(a=>a[0])),top:Math.min(...points.map(a=>a[1])),bottom:Math.max(...points.map(a=>a[1]))};
}
const insideBox=(a,x,y,p=0)=>x>=a.left-p&&x<=a.right+p&&y>=a.top-p&&y<=a.bottom+p;
const margin=(a,x,y)=>{
 let inside=false,nearest=Infinity;
 for(const e of a.edges){const px=x-e.x,py=y-e.y;if((e.y>y)!==(e.ny>y)&&px<py*e.dx/e.dy)inside=!inside;const u=Math.max(0,Math.min(1,(px*e.dx+py*e.dy)*e.recip)),dx=px-u*e.dx,dy=py-u*e.dy;nearest=Math.min(nearest,dx*dx+dy*dy);}
 return (inside?1:-1)*Math.sqrt(nearest);
};
const scallop=(x,y)=>4*Math.sin(x*.027+y*.031)+2.5*Math.sin(x*.071-y*.062);
const shoreline=(i,x,y)=>margin(i.edge,x,y)+scallop(x,y);
export const FOUR_ISLANDS=Object.freeze(traced.map(i=>Object.freeze({...i,edge:shape(i.outer),inland:i.cores.map(shape)})));
const overall={left:Math.min(...FOUR_ISLANDS.map(i=>i.edge.left)),right:Math.max(...FOUR_ISLANDS.map(i=>i.edge.right)),top:Math.min(...FOUR_ISLANDS.map(i=>i.edge.top)),bottom:Math.max(...FOUR_ISLANDS.map(i=>i.edge.bottom))};
export const FOUR_ISLANDS_BOUNDS=Object.freeze(overall);
export const FOUR_ISLANDS_MAP_BOUNDS=Object.freeze({left:overall.left-100,right:overall.right+100,top:overall.top-100,bottom:overall.bottom+100});
export function fourIslandIntersects(left,top,right,bottom,pad=0){
 if(right<overall.left-pad||left>overall.right+pad||bottom<overall.top-pad||top>overall.bottom+pad)return false;
 return FOUR_ISLANDS.some(i=>right>=i.edge.left-pad&&left<=i.edge.right+pad&&bottom>=i.edge.top-pad&&top<=i.edge.bottom+pad);
}
export function fourIslandMargin(x,y,pad=400){
 if(!insideBox(overall,x,y,pad+8))return -Infinity;
 let best=-Infinity;
 for(const i of FOUR_ISLANDS)if(insideBox(i.edge,x,y,pad+8))best=Math.max(best,shoreline(i,x,y));
 return best;
}
export function fourIslandAt(x,y,pad=0){
 if(!insideBox(overall,x,y,pad+8))return null;
 for(const i of FOUR_ISLANDS)if(insideBox(i.edge,x,y,pad+8)&&shoreline(i,x,y)>=-pad)return i;
 return null;
}
export function fourIslandCoreMargin(x,y,site=fourIslandAt(x,y,60)){
 if(!site)return -Infinity;
 let best=-Infinity;for(const core of site.inland)if(insideBox(core,x,y,115))best=Math.max(best,margin(core,x,y)+scallop(x*.94,y*.94)*.7);
 return best;
}
export function fourIslandBiome(x,y){
 const site=fourIslandAt(x,y);return site?(fourIslandCoreMargin(x,y,site)>=0?'desert':'beach'):null;
}
export function fourIslandSurface(x,y){
 if(!insideBox(overall,x,y,80))return null;let shallow=false;
 for(const i of FOUR_ISLANDS)if(insideBox(i.edge,x,y,i.shelf+10)){
  const d=shoreline(i,x,y);if(d>=0)return 'grass';if(d> -i.shelf+2*Math.sin(x*.05+y*.03))shallow=true;
 }
 return shallow?'shallow':null;
}
// Conservative 32px uniform classification. Never override old ocean/shore
// beyond the new islands; mixed edge tiles use the native fine water mask.
export function fourIslandUniformTile(x,y){
 const cx=x+16,cy=y+16;
 if(!insideBox(overall,cx,cy,110))return undefined;
 let mixed=false;
 for(const i of FOUR_ISLANDS)if(insideBox(i.edge,cx,cy,i.shelf+38)){
  const d=shoreline(i,cx,cy);if(d>32)return 'grass';
  if(d>-32||d> -i.shelf-32){mixed=true;if(d< -32&&d> -i.shelf+32)return 'shallow';}
 }
 return mixed?null:undefined;
}
export const FOUR_ISLAND_PROPS=Object.freeze(FOUR_ISLANDS.flatMap(i=>i.props.map(([kind,x,y,size],n)=>Object.freeze({kind,x,rootY:y,size,id:'four-ocean-islands:'+i.id+':'+n}))));
// Natural beach landing slots are contained on the four authored islands.
// The owned schooner remains in deep water rather than inventing a bridge,
// dock or drivable dry-land vessel. Fixed ferries are not affected.
const landingSlots=FOUR_ISLANDS.flatMap(site=>{
 const mid=site.outer.reduce((p,a)=>[p[0]+a[0]/site.outer.length,p[1]+a[1]/site.outer.length],[0,0]),out=[];
 for(let n=0;n<site.outer.length;n++){
  const a=site.outer[n],b=site.outer[(n+1)%site.outer.length],x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,dx=mid[0]-x,dy=mid[1]-y,len=Math.hypot(dx,dy)||1;
  for(const d of [24,36,48]){
   const px=Math.round(x+dx/len*d),py=Math.round(y+dy/len*d);
   if(fourIslandAt(px,py)?.id===site.id&&fourIslandBiome(px,py)==='beach'&&fourIslandMargin(px,py)>16){out.push(Object.freeze({islandId:site.id,x:px,y:py}));break;}
  }
 }
 return out;
});
export const FOUR_ISLAND_LANDINGS=Object.freeze(landingSlots);
export function fourIslandLanding(boat,surface,blocked){
 if(!boat||boat.ferry||!insideBox(overall,boat.x,boat.y,300))return null;
 let best=null,bestDistance=205;
 for(const p of landingSlots){
  const d=Math.hypot(p.x-boat.x,p.y-boat.y);
  if(d>=bestDistance||d<42||surface(p.x,p.y)!=='grass'||blocked?.(p.x,p.y))continue;
  // Reject a line that would jump across unrelated dry land or a second island.
  let clear=true;for(let t=0;t<.87;t+=.1){const x=boat.x+(p.x-boat.x)*t,y=boat.y+(p.y-boat.y)*t;if(surface(x,y)==='grass'&&fourIslandAt(x,y)?.id!==p.islandId){clear=false;break;}}
  if(clear){best=p;bestDistance=d;}
 }
 return best;
}
