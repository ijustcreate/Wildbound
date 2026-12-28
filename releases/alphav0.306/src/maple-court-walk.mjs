// A short-lived route belongs to one walker. Sample every stride again because
// a player can move a car between planning a turn and reaching it.
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function clear(a,b,blocked){
 const steps=Math.ceil(distance(a,b)/2);
 for(let i=1;i<=steps;i++)
  if(blocked(a.x+(b.x-a.x)*i/steps,a.y+(b.y-a.y)*i/steps))return false;
 return true;
}
const dirs=[[1,0],[0,1],[-1,0],[0,-1]];
function* detour(start,goal,blocked){
 const open=[{x:start.x,y:start.y,cost:0,score:0}],costs=new Map();
 // Search locally for a clear line back to the next waypoint. Limit the
 // search when a gate is sealed, then retry after the traffic changes.
 for(let count=0;open.length&&count<420;count++){
  if(count&&count%8===0)yield;
  let best=0;
  for(let i=1;i<open.length;i++)if(open[i].score<open[best].score)best=i;
  const node=open.splice(best,1)[0];
  if(node.parent&&clear(node,goal,blocked)){
   const path=[];
   for(let p=node;p.parent;p=p.parent)path.push({x:p.x,y:p.y});
   return path;
  }
  for(const [dx,dy] of dirs){
   const x=node.x+12*dx,y=node.y+12*dy,key=Math.round(x)+Math.round(y)*65536;
   const cost=node.cost+12;
   if(cost>= (costs.get(key)??Infinity)||cost>300)continue;
   if(!clear(node,{x,y},blocked))continue;
   costs.set(key,cost);
   open.push({x,y,cost,score:cost+1.2*Math.hypot(x-goal.x,y-goal.y),parent:node});
  }
 }
 return null;
}
export function walkToward(a,state,goal,dt,blocked){
 a.walking=a.moving=false;
 if(distance(a,goal)<.01)return true;
 if(state.wait>0){state.wait-=dt;return false;}
 if(state.goal!==goal){
  state.goal=goal;state.path=null;state.search=null;
 }
 if(state.search){
  const result=state.search.next();
  if(!result.done)return false;
  state.search=null;
  state.path=result.value;
  if(!state.path){state.wait=.65;return false;}
 }
 let remaining=dt*72;
 while(remaining>0){
  const target=state.path?.at(-1)??goal;
  const d=distance(a,target),step=Math.min(d,remaining);
  const dx=(target.x-a.x)/d,dy=(target.y-a.y)/d;
  const next={x:a.x+dx*step,y:a.y+dy*step};
  if(!clear(a,next,blocked)){
   state.path=null;
   if(blocked(goal.x,goal.y))state.wait=.65;
   else state.search=detour(a,goal,blocked);
   return false;
  }
  Object.assign(a,next,{faceX:dx,faceY:dy,moving:true,walking:true,step:a.step+step/8});
  if(step<d)return false;
  if(target===goal)return true;
  state.path.pop();remaining-=d;
 }
 return false;
}
