import {take} from './items.mjs';

export const hasCatTreat=p=>p?.inventory?.some(item=>item?.type==='meat'&&item.qty>0);
export function offerCatTreat(g,p,cat,at=p){
 if(cat.treatFollow?.owner===p.id||!hasCatTreat(p)||!take(p.inventory,'meat'))return false;
 const dx=cat.x-at.x,dy=cat.y-at.y,length=Math.hypot(dx,dy)||1;
 Object.assign(p,{faceX:dx/length,faceY:dy/length,catTreatUntil:g.time+1.35});
 cat.treatFollow={owner:p.id,x:cat.x,y:cat.y,last:g.time};
 cat.treatHearts=3.2;cat.path=[];cat.target=null;cat.wait=0;cat.idle='idle';
 g.uiRevision=(g.uiRevision||0)+1;g.persist?.();
 return true;
}

export function followCatTreat(cat,owner,dt,time,blocked){
 const feed=cat.treatFollow;
 if(!feed)return false;
 cat.treatHearts=Math.max(0,(cat.treatHearts||0)-dt);
 if(!owner||time-feed.last>2||Math.hypot(owner.x-feed.x,owner.y-feed.y)>260){
  delete cat.treatFollow;cat.treatHearts=0;cat.wait=.4;cat.moving=false;return false;
 }
 feed.last=time;
 const dx=owner.x-cat.x,dy=owner.y-cat.y,gap=Math.hypot(dx,dy);
 cat.moving=false;cat.idle='sit';
 if(gap<13)return true;
 const stride=Math.min(gap-12,dt*(gap>55?77:42)),steps=Math.ceil(stride/3);
 for(let i=0;i<steps;i++){
  const sx=dx/gap*stride/steps,sy=dy/gap*stride/steps;
  const next=[[cat.x+sx,cat.y+sy],[cat.x+sx,cat.y],[cat.x,cat.y+sy]].find(([x,y])=>
   Math.hypot(x-cat.x,y-cat.y)>.001&&!blocked(x,y));
  if(!next)break;
  cat.step=(cat.step||0)+Math.hypot(next[0]-cat.x,next[1]-cat.y)*.17;
  [cat.x,cat.y]=next;cat.moving=true;cat.idle='walk';cat.faceX=dx/gap;cat.faceY=dy/gap;
 }
 return true;
}
