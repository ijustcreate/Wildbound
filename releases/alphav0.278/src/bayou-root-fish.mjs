import {fishRaster} from './northern-reef-life.mjs';
import {bayouDeltaDistance} from './wild-lands-geography.mjs';
const paths=new WeakMap(),sizes=[24,19,21],isWet=s=>s==='water'||s==='shallow';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function hash(id){let h=2166136261;for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296;}
/** Keep the actual footprint and root dry. Find an arc of water on the
 * submerged side of the root crown, never a path through the trunk. */
export function bayouRootFishRoute(tree,wet){
 const x=tree.x,y=tree.rootY??tree.y,phase=hash(tree.id)*6.283;let best=null;
 const safe=p=>[[-4,0],[4,0],[0,-4],[0,4],[0,0]].every(([dx,dy])=>wet(p.x+dx,p.y+dy));
 for(const r of [47,63,80,100,119]){
  const points=Array.from({length:20},(_,i)=>({x:x+Math.cos(phase+i*Math.PI/10)*r,y:y+Math.sin(phase+i*Math.PI/10)*r}));
  const good=points.map(safe);let run=[];
  for(let i=0;i<40;i++){
   const a=points[i%20],b=run.at(-1);if(!good[i%20]||b&&!safe({x:(a.x+b.x)/2,y:(a.y+b.y)/2})){run=[];if(!good[i%20])continue;}
   if(run.length<20)run.push(a);else run.shift(),run.push(a);
   if(run.length>=2){const length=run.slice(1).reduce((sum,p,i)=>sum+distance(p,run[i]),0);if(!best||length>best.length&&length<360)best={points:[...run],length};}
  }
 }
 return best&&best.length>=28?best:null;
}
export function bayouFishAt(route,time,slot=0,seed=0){
 const total=route.length,phase=((time*(13+slot*2)+slot*17+seed*94)%(total*2)+total*2)%(total*2),forward=phase<total;
 let remaining=forward?phase:2*total-phase;
 for(let i=1;i<route.points.length;i++){const a=route.points[i-1],b=route.points[i],l=distance(a,b);if(remaining<=l||i===route.points.length-1){const r=Math.max(0,Math.min(1,remaining/(l||1))),dx=(b.x-a.x)*(forward?1:-1),dy=(b.y-a.y)*(forward?1:-1);return {x:a.x+(b.x-a.x)*r,y:a.y+(b.y-a.y)*r,direction:(Math.round(Math.atan2(dy,dx)*4/Math.PI)+8)%8};}remaining-=l;}
 return route.points[0];
}
export function drawBayouRootFish(ctx,t,forest,bounds,time,surfaceAt,gridSurface){
 if(t.design.activeRoom||t.activeTwilightReality||t.wildLandsOverview||bounds.right<12150||bounds.left>15200||bounds.bottom<2170||bounds.top>3260)return 0;
 const wet=(x,y)=>isWet(surfaceAt(t.design,x,y))&&isWet(gridSurface(t.design,x,y));let groups=0,drawn=0,warmed=0;
 ctx.save();ctx.imageSmoothingEnabled=false;
 for(const tree of forest){if(groups>=4)break;const y=tree.rootY??tree.y;
  if(!['old_cypress','mangrove'].includes(tree.kind)||tree.falling||tree.depleted||tree.fallen||bayouDeltaDistance(tree.x,y)>155||tree.x<bounds.left-135||tree.x>bounds.right+135||y<bounds.top-135||y>bounds.bottom+135)continue;
  let cached=paths.get(tree);if(!cached||cached.x!==tree.x||cached.y!==y||cached.design!==t.design){if(warmed++>=1)continue;cached={x:tree.x,y,design:t.design,route:bayouRootFishRoute(tree,wet)};paths.set(tree,cached);}
  if(!cached.route)continue;groups++;
  for(let i=0;i<3;i++){const p=bayouFishAt(cached.route,time,i,hash(tree.id));if(p.x<bounds.left-16||p.x>bounds.right+16||p.y<bounds.top-16||p.y>bounds.bottom+16)continue;
   const w=sizes[i],kind=i?'silverfish':'trout',kick=(Math.floor(time*7+i)%4+4)%4,l=Math.round(p.x-w/2),y=Math.round(p.y-w/2);
   ctx.globalAlpha=.16;ctx.drawImage(fishRaster(kind,p.direction,kick,true),l+2,y+4,w,w);ctx.globalAlpha=.67;ctx.drawImage(fishRaster(kind,p.direction,kick),l,y,w,w);drawn++;
  }
 }
 ctx.restore();return drawn;
}
