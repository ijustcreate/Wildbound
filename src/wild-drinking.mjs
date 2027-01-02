const KINDS=new Set(['fox','forest_fox','wolf','lion','white_lion','tiger','panther','snow_leopard']);
const wet=surface=>surface==='water'||surface==='shallow';
const land=surface=>['grass','sand','mud','snow','path'].includes(surface);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const hash=(id=0)=>{let h=2166136261;for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296;};
const now=g=>g.trainTest?.time??g.time??0;
// Surface function is injected from the existing world owner to avoid a new
// environment / vehicle / creature-definition initialization cycle.
const classicSurface=(g,x,y)=>g.terrain?.[Math.floor(y/32)*50+Math.floor(x/32)]||'water';
export function cancelWildDrink(e){if(!e.wildDrink&&!e.wildDrinkPose)return false;delete e.wildDrink;delete e.wildDrinkPose;if(e.state==='drink')e.state='idle';e.moving=false;return true;}
export function findWildDrinkBank(g,e,unsafe,surfaceAt){
 const waterAt=surfaceAt??((g,x,y)=>classicSurface(g,x,y));
 const seed=hash(e.wildSpawnKey||e.id)*Math.PI*2;let best=null;
 // Only a rare scheduled sniff runs this capped local scan. No navigation map
 // or streaming requests; path samples must all already be dry and walkable.
 for(let i=0;i<8;i++){
  const angle=seed+i*Math.PI/4,dx=Math.cos(angle),dy=Math.sin(angle);let previous=0;
  for(let r=18;r<=108;r+=18){const x=e.x+dx*r,y=e.y+dy*r,s=waterAt(g,x,y);if(!wet(s)){if(!land(s))break;previous=r;continue;}
   let low=previous,high=r;for(let j=0;j<4;j++){const mid=(low+high)/2;if(wet(waterAt(g,e.x+dx*mid,e.y+dy*mid)))high=mid;else low=mid;}
   const stride=Math.max(0,low-12),point={x:e.x+dx*stride,y:e.y+dy*stride,faceX:dx,faceY:dy};
   if(!land(waterAt(g,point.x,point.y))||!wet(waterAt(g,point.x+dx*24,point.y+dy*24))||unsafe?.(g.trainTest,point.x,point.y,e.wildSpawnKey)||g.blocked(point.x,point.y,10,false,false,false,0,0,false,e))break;
   let path=true;for(let q=12;q<stride;q+=12){const x=e.x+dx*q,y=e.y+dy*q;if(!land(waterAt(g,x,y))||g.blocked(x,y,9,false,false,false,0,0,false,e)){path=false;break;}}
   if(path&&(!best||stride<best.stride))best={...point,stride};break;
  }
 }
 return best;
}
export function tickWildDrink(g,e,dt,{threat=false,unsafe,surfaceAt}={}){
 const waterAt=surfaceAt??((g,x,y)=>classicSurface(g,x,y));
 if(!KINDS.has(e.kind))return false;
 const time=now(g),seed=hash(e.wildSpawnKey||e.id);
 const blocked=threat||e.hp<=0||e.room||e.faction==='ally'||e.controlledBy||e.hunterPet||e.pet||e.frozen>0||e.stun>0||e.flash>0||e.attack>0||e.fleeTime>0||e.swimming||e.returningToWildSpawn||g.trainTest?.design.activeRoom||g.trainTest?.activeTwilightReality||e.state==='snared';
 if(blocked){if(cancelWildDrink(e))e.wildDrinkNext=time+75+seed*80;return false;}
 if(e.wildDrinkNext==null)e.wildDrinkNext=time+18+seed*65;
 if(!e.wildDrink){if(time<e.wildDrinkNext)return false;e.wildDrinkNext=time+90+seed*100;
  if(!land(waterAt(g,e.x,e.y)))return false;const bank=findWildDrinkBank(g,e,unsafe,waterAt);if(!bank)return false;
  e.wildDrink={...bank,phase:'approach',age:0,elapsed:0};
 }
 const job=e.wildDrink;job.age+=dt;
 if(job.age>10||g.players?.some(p=>p.hp>0&&!p.room&&distance(e,p)<64)||g.enemies?.some(a=>a!==e&&a.hp>0&&a.attack>0&&distance(a,e)<90)){cancelWildDrink(e);return false;}
 e.faceX=job.faceX;e.faceY=job.faceY;
 if(job.phase==='approach'){
  const dx=job.x-e.x,dy=job.y-e.y,d=Math.hypot(dx,dy);
  if(d>2){const step=Math.min(d,e.speed*.43*dt),x=e.x+dx/d*step,y=e.y+dy/d*step;
   if(!land(waterAt(g,x,y))||g.moveActor(e,dx/d*step,dy/d*step)<step*.15){cancelWildDrink(e);return false;}
   e.faceX=dx/d;e.faceY=dy/d;e.moving=true;e.state='idle';return true;}
  job.phase='drink';job.elapsed=0;
 }
 if(!land(waterAt(g,e.x,e.y))||!wet(waterAt(g,e.x+job.faceX*24,e.y+job.faceY*24))){cancelWildDrink(e);return false;}
 e.moving=false;e.state='drink';job.elapsed+=dt;const t=job.elapsed;
 if(t>=3.1){cancelWildDrink(e);return false;}
 const lean=Math.min(1,t/.48,(3.1-t)/.6);e.wildDrinkPose=Math.max(0,lean*(.96+.04*Math.sin(t*13)));
 return true;
}
