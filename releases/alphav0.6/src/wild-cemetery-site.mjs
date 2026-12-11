import {WILD_LANDS_SITES} from './wild-lands-content.mjs';

export const WILD_CEMETERY_SITE=WILD_LANDS_SITES.find(site=>site.kind==='graves');
export const WILD_CEMETERY_CLEARING_RADIUS=440;

const pathOffsets=[[244,310],[196,252],[122,190],[18,112],[-38,42],[-118,-32],[-200,-90]];
const cemeteryPath=pathOffsets.map(([x,y])=>({x:WILD_CEMETERY_SITE.x+x,y:WILD_CEMETERY_SITE.y+y}));
const segmentDistance=(x,y,a,b)=>{
 const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));
 return Math.hypot(x-a.x-dx*t,y-a.y-dy*t);
};

export function wildCemeteryClearingAt(x,y,radius=WILD_CEMETERY_CLEARING_RADIUS){
 return Math.hypot(x-WILD_CEMETERY_SITE.x,y-WILD_CEMETERY_SITE.y)<radius;
}

export function wildCemeteryPathDistance(x,y){
 let distance=Infinity;
 for(let i=1;i<cemeteryPath.length;i++)distance=Math.min(distance,segmentDistance(x,y,cemeteryPath[i-1],cemeteryPath[i]));
 return distance;
}

export const WILD_CEMETERY_GRAVE_OFFSETS=Object.freeze([[-260,80],[-40,-220],[140,-220],[245,-120],[280,35],[0,225],[-230,210]]);
const fencePieces=[[-236,30,'horizontal'],[-204,30,'horizontal'],[218,-85,'horizontal'],[250,-85,'horizontal']];

export function wildCemeteryGraves(){
 const {x:cx,y:cy}=WILD_CEMETERY_SITE;
 return WILD_CEMETERY_GRAVE_OFFSETS.map(([dx,dy],i)=>({id:`${WILD_CEMETERY_SITE.id}:gravestone:${i}`,x:cx+dx,y:cy+dy,variant:(i*3+1)%4,moss:.42+(i%4)*.13}));
}

export function wildCemeteryProps(){
 const {x:cx,y:cy}=WILD_CEMETERY_SITE;
 const props=wildCemeteryGraves().map(({id,x,y,variant,moss},i)=>{
  return {id,kind:'gravestone',x,y,rootY:y,size:44,
   _biome:'graveyard',nativeSource:'graveyard',graveyard:true,procedural:true,variant,
   tilt:(i%3)-1,moss,hp:48,maxHp:48,
   graveyardFootprint:{x:x-16,y:y-8,w:32,h:12}};
 });
 const treeX=cx+80,treeY=cy-190;
 props.push({id:`${WILD_CEMETERY_SITE.id}:old-yew`,kind:'leafless_tree',x:treeX,y:treeY,rootY:treeY,size:232,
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
 return props;
}
