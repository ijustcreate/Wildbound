import {X,Y,lots,cottages,onCourt} from './maple-court.mjs';
const blooms=['catmint','daisy','fern','heather','daisy','iris','heather','fern'];
import {PARK_SHIFT} from './maple-park-layout.mjs';
import {forestHash} from './forest-landscape.mjs';
function garden(l){
 const beds=[],{left,top,right,bottom,index}=l;
 for(const f of l.fences){
  const horizontal=f.w>f.h,length=Math.max(f.w,f.h);
  for(let k=24;k<length-15;k+=28){
   const seed=Math.floor(f.x+f.y+k);
   if(forestHash(seed,index)<.26)continue;
   const x=horizontal?f.x+k:f.x+(f.x<left+20?15:-12);
   const y=horizontal?f.y+(f.y<top+20?18:-14):f.y+k;
   if(l.garage&&x<l.garage.x+l.garage.w+10&&y>l.garage.y-15&&y<l.garage.y+l.garage.h+15)continue;
   if(l.props.some(p=>Math.abs(p.cx-x)<p.w/2+19&&Math.abs(p.cy-y)<p.h/2+18))continue;
   const kind=forestHash(index,seed)<.74?blooms[index]:blooms[(index+3)%8];
   const rearDaisy=horizontal&&f.y<top+20&&kind==='daisy';
   beds.push({x,y,seed,kind,...(rearDaisy?{id:'maple-rear-daisy:'+index+':'+seed+':'+Math.round(x)+':'+Math.round(y),rootY:y,mapleBorderFlower:true}: {})});
  }
 }
 if(index===1){
  for(const sign of [-1,1])for(let k=0;k<10;k++){
   const v=52+k*1.23;
   if(k===4||k===5)continue;
   beds.push({x:l.gate.x+sign*(52+Math.round(6*Math.cos(k))),y:Y(v-48+PARK_SHIFT),seed:301+k,kind:blooms[k%3]});
  }
  // Keep the side garden clear of the garage and its approach.
  for(const [u,v] of [[178,-12],[179,-13],[180,-13],[181,-12],[182,-11],[183,-11],[186,-17],[187,-18],[188,-19],[188,-21]]){
   beds.push({x:X(u),y:Y(v+PARK_SHIFT),seed:u*37+v,kind:blooms[(v%3+3)%3]});
  }
 }
 // A shifted lot/fence or legacy garden coordinates can put an
 // otherwise legitimate flower root under a stock house. Prevent
 // outdoor border growth from being queued over open room furniture.
 return beds.filter(({x,y})=>!cottages.some(b=>
  x>=b.left-8&&x<=b.right+8&&y>=b.top-8&&y<=b.front+8||
  b.porch&&x>=b.porch.x-8&&x<=b.porch.x+b.porch.w+8&&y>=b.porch.y-8&&y<=b.porch.y+b.porch.h+8));
}


let borders,cuttable;
export function mapleGardenBorders(){return borders??=lots.map(garden);}
export const MAPLE_DAISY_REGROW_SECONDS=60;
export function mapleBorderFlowerCut(g,p){
 const t=g.trainTest;if(!onCourt(t)||t.finalGame.western||!p.mapleBorderFlower)return false;
 return (t.finalGame.courtFlowerCuts?.[p.id]||0)>(t.time||0);
}
export function mapleFlowerCandidates(g,p,range){
 const t=g.trainTest;if(!onCourt(t)||t.finalGame.western)return [];
 cuttable??=mapleGardenBorders().flat().filter(q=>q.mapleBorderFlower);
 return cuttable.filter(q=>!mapleBorderFlowerCut(g,q)&&Math.abs(p.x-q.x)<range+40&&Math.abs(p.y-q.y)<range+40);
}
export function cutMapleBorderFlower(g,p){
 if(!p?.mapleBorderFlower||!onCourt(g.trainTest)||g.trainTest.finalGame.western)return false;
 const t=g.trainTest;(t.finalGame.courtFlowerCuts??={})[p.id]=(t.time||0)+MAPLE_DAISY_REGROW_SECONDS;return true;
}
