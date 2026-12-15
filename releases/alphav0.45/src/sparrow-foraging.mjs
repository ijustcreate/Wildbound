// Both outdoor flock types respond to the same gait and bait signals.
export const running=p=>p.dashTime>0||p.moving&&!p.walking&&p.movementGait==='run';
export function groundThreat(party,x,y,offsets){
 return party.find(p=>{
  const radius=p.monster?90:running(p)?46:14;
  return Math.hypot(p.x-x,p.y-y)<radius+36&&
   offsets.some(([dx,dy])=>Math.hypot(p.x-x-dx,p.y-y-dy)<radius);
 });
}
export const feedingOffsets=[[-14,-2],[0,-10],[10,7],[-10,7],[14,-2]];
const meals=new WeakMap(),fedStacks=new WeakSet();
const interval=.4,finish=interval*feedingOffsets.length+.2;
export function feedingPeck(elapsed,i){
 if(elapsed==null)return;
 const t=elapsed-i*interval;
 if(t<.06||t>.34)return 0;
 return (t<.13||t>.27) ? .5 : 1;
}
export function fruitSize(item,size){
 const elapsed=meals.get(item)?.mealTime;
 return elapsed==null?size:Math.max(7,Math.min(size,16)-2*Math.floor((elapsed+.22)/interval));
}
export function stopFeeding(f){
 if(f.fruit&&meals.get(f.fruit)===f)meals.delete(f.fruit);
 f.mealTime=undefined;
}
// Only consume an item that still exists when the final bird finishes.
export function eatFruit(g,f,dt){
 const item=f.fruit;
 if(!item||fedStacks.has(item)||item.type!=='fruit')return true;
 const bait=g.baits?.includes(item),list=bait?g.baits:g.loot;
 if(bait?!(item.life>0):!item.playerDropped||!list?.includes(item)||item.railwaySurface||item.quicksandHidden)return true;
 if(meals.has(item)&&meals.get(item)!==f)return true;
 meals.set(item,f);
 f.mealTime=(f.mealTime||0)+dt;
 if(f.mealTime<finish)return false;
 stopFeeding(f);
 if(!bait&&item.qty>1){
  item.qty--;
  fedStacks.add(item);
 }else list.splice(list.indexOf(item),1);
 g.persist?.();
 return true;
}
export function nearbyFruit(g,origin){
 let best=null,range=300;
 function consider(item){
  if(fedStacks.has(item)||item.quicksandHidden)return;
  const distance=Math.hypot(item.x-origin.x,item.y-origin.y);
  if(distance<range){range=distance;best=item;}
 }
 for(const b of g.baits||[])if(b.type==='fruit'&&b.life>0)consider(b);
 for(const l of g.loot||[])if(l.type==='fruit'&&l.playerDropped&&!l.railwaySurface)consider(l);
 return best;
}

// Move in short hops, pausing with the whole flock clear of obstacles and feet.
export function forage(g,f,party,offsets,dt,reserved){
 if(f.fruit&&reserved?.(g,f.fruit))f.fruit=null;
 if(f.hop){
  const h=f.hop;
  h.t=Math.min(1,h.t+dt/.23);
  f.x=h.x+h.dx*h.t;f.y=h.y+h.dy*h.t;
  f.offsets=h.to.map(([x,y],i)=>[h.from[i][0]+(x-h.from[i][0])*h.t,h.from[i][1]+(y-h.from[i][1])*h.t]);
  if(h.t===1)f.hop=null;
 }
 if(f.fruit&&!f.hop&&Math.hypot(f.fruit.x-f.x,f.fruit.y-f.y)<1){
  f.offsets=feedingOffsets;
  if(eatFruit(g,f,dt)){
   stopFeeding(f);
   f.fruit=null;f.age=0;f.angle=-Math.PI/2;
  }
  return;
 }
 f.wait=(f.wait||0)-dt;
 if(f.hop||f.wait>0)return;
 f.wait=.32;
 const fruit=nearbyFruit(g,f);
 f.fruit=null;
 if(!fruit||reserved?.(g,fruit))return;
 f.fruit=fruit;
 const dx=fruit.x-f.x,dy=fruit.y-f.y,d=Math.hypot(dx,dy);
 if(d<1)return;
 // Leave enough of the eight-second bait lifetime for all five pecks.
 const step=Math.min(20,d);
 for(const turn of [0,.68,-.68]){
  const a=Math.atan2(dy,dx)+turn,x=f.x+Math.cos(a)*step,y=f.y+Math.sin(a)*step;
  const spread=Math.min(1,Math.hypot(fruit.x-x,fruit.y-y)/50);
  const next=offsets.map(([u,v],i)=>{
   const [sx,sy]=feedingOffsets[i];
   return [sx+(u-sx)*spread,sy+(v-sy)*spread];
  });
  if(groundThreat(party,x,y,next))continue;
  if(next.some(([u,v])=>g.blocked?.(x+u,y+v,5)||g.blocked?.((x+f.x)/2+u,(y+f.y)/2+v,5)))continue;
  f.hop={x:f.x,y:f.y,dx:x-f.x,dy:y-f.y,t:0,from:f.offsets||offsets,to:next};
  break;
 }
}
