import {holidayWorldBlocked} from './holiday-layout.mjs';

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// Reuse static terrain probes across residents. Rounding outward leaves a
// margin for the subpixel position between samples.
const terrain=new Map();
function clear(room,p){
 const x=Math.round(p.x),y=Math.round(p.y);
 if(!terrain.has(room))terrain.set(room,new Map());
 const probes=terrain.get(room),key=x*20000+y;
 if(!probes.has(key))probes.set(key,!holidayWorldBlocked(room,x,y,5.8));
 return probes.get(key);
}
function visible(room,a,b){
 const n=Math.ceil(distance(a,b)/4);
 for(let i=1;i<=n;i++){
  if(i===n?holidayWorldBlocked(room,b.x,b.y,5):!clear(room,{x:a.x+(b.x-a.x)*i/n,y:a.y+(b.y-a.y)*i/n}))return false;
 }
 return true;
}

// Use the same wall, water and tree checks as the player. Search only on a
// destination change, then walk the simplified path a little each frame.
export function holidayPath(room,start,goal){
 if(holidayWorldBlocked(room,goal.x,goal.y,5))return [];
 if(visible(room,start,goal))return [goal];
 const queue=[{x:start.x,y:start.y,cost:0,score:0}],best=new Map();
 const moves=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
 for(let count=0;queue.length&&count<1800;count++){
  let at=0;
  for(let i=1;i<queue.length;i++)if(queue[i].score<queue[at].score)at=i;
  const p=queue[at];
  queue[at]=queue[queue.length-1];queue.pop();
  if((count%10===0||distance(p,goal)<24)&&visible(room,p,goal)){
   const route=[goal];
   for(let node=p;node.parent;node=node.parent){
    if(!visible(room,node.parent,route[0]))route.unshift({x:node.x,y:node.y});
   }
   return route;
  }
  for(const [dx,dy] of moves){
   const q={x:p.x+dx*14,y:p.y+dy*14,parent:p,cost:p.cost+Math.hypot(dx,dy)*14};
   const key=q.x*20000+q.y;
   if(best.get(key)<=q.cost||!visible(room,p,q))continue;
   best.set(key,q.cost);q.score=q.cost+distance(q,goal)*1.3;queue.push(q);
  }
 }
 return [];
}

