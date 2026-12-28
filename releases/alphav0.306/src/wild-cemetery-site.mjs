import {lodge} from './keeper-cottage.mjs';
import {WILD_LANDS_SITES} from './wild-lands-content.mjs';

export const WILD_CEMETERY_SITE=WILD_LANDS_SITES.find(site=>site.kind==='graves');
export const WILD_CEMETERY_CLEARING_RADIUS=440;

// Collapse compatible offsets along each walk. Pinned ends meet at the
// junctions, and propagation limits the slope across adjacent flagstone beds.
export function collapseWalk(a,b,seed){
 const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy),n=Math.ceil(length/64);
 const cells=Array.from({length:n+1},(_,i)=>i===0||i===n?[0]:[-2,-1,0,1,2]);
 const queue=[0,n];
 for(;;){
  while(queue.length){
   const i=queue.pop();
   for(const j of [i-1,i+1])if(cells[j]){
    const valid=cells[j].filter(v=>cells[i].some(u=>Math.abs(u-v)<=1));
    if(valid.length<cells[j].length){cells[j]=valid;queue.push(j);}
   }
  }
  let k=-1;
  for(let i=1;i<n;i++)if(cells[i].length>1&&(k<0||cells[i].length<cells[k].length))k=i;
  if(k<0)break;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  cells[k]=[cells[k][seed%cells[k].length]];queue.push(k);
 }
 return cells.map(([v],i)=>({x:a.x+dx*i/n-dy*v*8/length,y:a.y+dy*i/n+dx*v*8/length}));
}
const walks=new Map();
function walk(points,straight=false){
 for(let i=1;i<points.length;i++){
  const pair=points.slice(i-1,i+1).map(([x,y])=>({x,y}));
  const line=straight?pair:collapseWalk(...pair,pair[0].x*53+pair[1].y);
  for(let j=1;j<line.length;j++){
   const a=line[j-1],b=line[j];
   for(let x=Math.floor((Math.min(a.x,b.x)-48)/128);x<=Math.floor((Math.max(a.x,b.x)+48)/128);x++)
    for(let y=Math.floor((Math.min(a.y,b.y)-48)/128);y<=Math.floor((Math.max(a.y,b.y)+48)/128);y++){
     const key=x*1024+y;
     if(!walks.has(key))walks.set(key,[]);
     walks.get(key).push([a,b]);
    }
  }
 }
}
walk([[3500,6260],[3500,6310],[3730,6310]],true);
walk([[3730,6310],[3860,6310],[3860,6440],[3944,6660]]);
walk([[3730,6310],[3670,6410],[3560,6470],[3500,6310]]);
walk([[3730,6310],[3730,6040]]);
for(const x of [1600,3200,4800])for(const y of [4800,6400]){
 const cx=x+800;
 walk([[x+350,y+852],[cx,y+852],[x+1250,y+852]]);
 walk([[cx,y+288],[cx,y+414],[cx,y+852],[cx,y+1216]]);
 walk([[x+496,y+414],[cx,y+414],[x+1104,y+414]],true);
}
walk([[2400,6016],[2400,6688]]);
walk([[4000,6016],[3730,6040]]);
walk([[3944,6660],[4000,6688]]);
walk([[2850,5652],[3550,5652]]);
walk([[2850,7252],[3550,7252]]);
export const nearCemeteryWalk=(x,y)=>walks.has(Math.floor(x/128)*1024+Math.floor(y/128));
const segmentDistance=(x,y,a,b)=>{
 const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));
 return Math.hypot(x-a.x-dx*t,y-a.y-dy*t);
};

export function wildCemeteryClearingAt(x,y,radius=WILD_CEMETERY_CLEARING_RADIUS){
 return Math.hypot(x-WILD_CEMETERY_SITE.x,y-WILD_CEMETERY_SITE.y)<radius;
}

export function wildCemeteryPathDistance(x,y){
 let distance=Infinity;
 for(const [a,b] of walks.get(Math.floor(x/128)*1024+Math.floor(y/128))||[])distance=Math.min(distance,segmentDistance(x,y,a,b));
 return distance;
}

export const WILD_CEMETERY_GRAVE_OFFSETS=Object.freeze([[-260,80],[-40,-220],[140,-220],[245,-120],[280,35],[0,225],[-230,210]]);
const fencePieces=[[-236,30,'horizontal'],[-204,30,'horizontal'],[218,-166,'horizontal'],[250,-166,'horizontal']];

export function wildCemeteryGraves(){
 const {x:cx,y:cy}=WILD_CEMETERY_SITE;
 return WILD_CEMETERY_GRAVE_OFFSETS.map(([dx,dy],i)=>({id:`${WILD_CEMETERY_SITE.id}:gravestone:${i}`,x:cx+dx,y:cy+dy,variant:(i*3+1)%4,moss:.42+(i%4)*.13}));
}

const graveSitePumpkinId=i=>WILD_CEMETERY_SITE.id+":pumpkin:"+i;
export function wildCemeteryProps(){
 const {x:cx,y:cy}=WILD_CEMETERY_SITE;
 const props=wildCemeteryGraves().map(({id,x,y,variant,moss},i)=>{
  return {id,kind:'gravestone',x,y,rootY:y,size:44,
   _biome:'graveyard',nativeSource:'graveyard',graveyard:true,procedural:true,variant,
   tilt:(i%3)-1,moss,hp:48,maxHp:48,
   graveyardFootprint:{x:x-16,y:y-8,w:32,h:12}};
 });
 const treeX=cx+80,treeY=cy-190;
 props.push({id:`${WILD_CEMETERY_SITE.id}:old-yew`,votive:true,kind:'leafless_tree',x:treeX,y:treeY,rootY:treeY,size:232,
  _biome:'graveyard',nativeSource:'graveyard',graveyard:true,procedural:true,variant:3,treeType:'oak',
  graveyardFootprint:{x:treeX-11,y:treeY-8,w:22,h:16}});
 const cryptX=cx-200,cryptY=cy-90;
 props.push({id:`${WILD_CEMETERY_SITE.id}:ivy-crypt`,kind:'mausoleum',x:cryptX,y:cryptY,rootY:cryptY,size:144,
  width:136,depth:68,height:124,variant:0,_biome:'graveyard',nativeSource:'graveyard',graveyard:true,procedural:true,
  graveyardFootprint:{x:cryptX-76,y:cryptY-68,w:152,h:68}});
 for(const [i,dx]of [-1,1].entries())props.push({id:`${WILD_CEMETERY_SITE.id}:crypt-candle:${i}`,kind:'grave_candles',x:cryptX+dx*47,y:cryptY+4,rootY:cryptY+4,size:18,
  _biome:'graveyard',nativeSource:'graveyard',graveyard:true,procedural:true,variant:i});
 for(const [i,[dx,dy,orientation]]of fencePieces.entries()){
  const x=cx+dx,y=cy+dy;
  props.push({id:`${WILD_CEMETERY_SITE.id}:broken-rail:${i}`,kind:'cemetery_fence',x,y,rootY:y,size:42,
   _biome:'graveyard',nativeSource:'graveyard',graveyard:true,procedural:true,orientation,width:32,
   graveyardFootprint:{x:x-16,y:y-4,w:32,h:8}});
 }
 for(const [i,[dx,dy,size]] of [[-334,-138,172],[-314,-92,96],[312,-44,161],[-101,253,204],[-152,273,112],[186,-321,135]].entries()){
  const x=cx+dx,y=cy+dy;
  props.push({id:'cemetery-yew:'+i,kind:'leafless_tree',x,y,rootY:y,size,variant:i%4,graveyard:true,procedural:true,
   _biome:'graveyard',nativeSource:'graveyard',graveyardFootprint:{x:x-10,y:y-7,w:20,h:14}});
 }
 for(const [i,[x,y]] of [[3432,6377],[3448,6382],[3464,6386],[3473,6400],[3580,6355],[3762,6378],[3787,6383],[3809,6369],[3997,6403],[3968,6198],[3604,6155],[3609,6170]].entries()){
  props.push({id:'cemetery-thorn:'+i,kind:'grave_briar',x,y,rootY:y,size:34,variant:i,graveyard:true,_biome:'graveyard'});
 }
 for(let i=0;i<7;i++)props.push({id:'cemetery-rose:'+i,kind:'grave_briar',rose:true,x:3552+22*i,y:6267,rootY:6267,size:32,graveyard:true,variant:i});
 // Small natural vine beds along the clearing margins, kept away from the
 // main walks and existing stone footprints. Stable IDs preserve harvests.
 const crops=[[-314,131],[-281,143],[-295,162],[296,111],[323,136],[282,145],[-107,-291],[-143,-300],[-128,-269],[142,263],[179,279],[155,301],[-338,212],[-362,183],[322,-249],[345,-223]];
 // Retain the existing identities for these smaller natural beds; retired
 // excess crops never resurrect or move a formerly harvested identity.
 const kept=new Set([0,2,3,5,6,7,8]);
 for(const [i,[dx,dy]] of crops.entries()){
  if(!kept.has(i))continue;
  const x=cx+dx,y=cy+dy;
  if(wildCemeteryPathDistance(x,y)<52||[...props,lodge].some(o=>o.graveyardFootprint&&x>o.graveyardFootprint.x-12&&x<o.graveyardFootprint.x+o.graveyardFootprint.w+12&&y>o.graveyardFootprint.y-12&&y<o.graveyardFootprint.y+o.graveyardFootprint.h+12))continue;
  props.push({id:graveSitePumpkinId(i),kind:'pumpkin_crop',x,y,rootY:y,size:30,graveyard:true,procedural:true,nativeSource:'graveyard',_biome:'graveyard',patch:Math.floor(i/3),variant:i%5,picked:false});
 }
 props.push({...lodge,graveyardFootprint:{...lodge.graveyardFootprint}});
 return props;
}
