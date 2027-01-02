// The visible campaign map is a chain of five-node paper pages. Walking uses
// those exact connector coordinates; a chapter transition exits the old page
// and continues at the new page's matching path entrance, never across blank paper.
export const IRONWOOD_MAP_LEFT=22,IRONWOOD_MAP_RIGHT=362,IRONWOOD_MARKER_LIFT=15;
const copy=p=>({x:p.x,y:p.y}),above=n=>({x:n.x,y:n.y-IRONWOOD_MARKER_LIFT});
export function ironwoodJourneyRoute(nodes,from,to){
 if(!Number.isInteger(from)||!Number.isInteger(to)||!nodes[from]||!nodes[to]||from===to)return null;
 const dir=Math.sign(to-from),pages=[];let node=nodes[from],page={chapter:node.chapter,points:[above(node),copy(node)]};
 for(let i=from+dir;dir>0?i<=to:i>=to;i+=dir){
  const next=nodes[i];
  if(next.chapter!==page.chapter){page.points.push({x:dir>0?IRONWOOD_MAP_RIGHT:IRONWOOD_MAP_LEFT,y:node.y});pages.push(page);page={chapter:next.chapter,points:[{x:dir>0?IRONWOOD_MAP_LEFT:IRONWOOD_MAP_RIGHT,y:next.y},copy(next)]};}
  else page.points.push(copy(next));
  node=next;
 }
 page.points.push(above(nodes[to]));pages.push(page);
 let total=0;for(const page of pages){page.segments=[];for(let i=1;i<page.points.length;i++){const a=page.points[i-1],b=page.points[i],length=Math.hypot(b.x-a.x,b.y-a.y);if(length){page.segments.push({a,b,length,start:total});total+=length;}}}
 return {pages,total,dir,duration:Math.max(.72,Math.min(4,total/84))};
}
export function createIronwoodJourney(nodes,from,to){const route=ironwoodJourneyRoute(nodes,from,to);return route?{from,to,elapsed:0,duration:route.duration}:null;}
export function ironwoodJourneyPose(nodes,journey){
 if(!journey)return null;const route=ironwoodJourneyRoute(nodes,journey.from,journey.to);if(!route)return null;
 const progress=Math.max(0,Math.min(1,journey.elapsed/route.duration)),distance=route.total*progress;
 if(progress>=1){return {...above(nodes[journey.to]),chapter:nodes[journey.to].chapter,dir:route.dir,moving:false,distance:route.total};}
 for(const page of route.pages)for(const s of page.segments)if(distance<s.start+s.length){const u=Math.max(0,(distance-s.start)/s.length);return {x:s.a.x+(s.b.x-s.a.x)*u,y:s.a.y+(s.b.y-s.a.y)*u,chapter:page.chapter,dir:route.dir,moving:true,distance};}
 return {...above(nodes[journey.to]),chapter:nodes[journey.to].chapter,dir:route.dir,moving:false,distance:route.total};
}
export function validIronwoodJourney(nodes,journey,selected,unlocked){if(journey==null)return true;if(journey.to!==selected||journey.from<0||journey.from>unlocked||journey.to>unlocked||!Number.isFinite(journey.elapsed)||journey.elapsed<0)return false;const route=ironwoodJourneyRoute(nodes,journey.from,journey.to);return !!route&&Math.abs(journey.duration-route.duration)<.00001&&journey.elapsed<=journey.duration;}
