import {WILD_NORTH_TOP} from './wild-north-geography.mjs';

export const NORTH_RAIL_ROUTE='north-island-service';
export const MAIN_WILDS_ROUTE='wild-loop';
export const NORTH_RAIL_DEPTH=76;
export const NORTH_RAIL_MIN_RADIUS=350;
export const NORTH_RAIL_GATE=Object.freeze({x:2929,y:-2390,w:158,h:118});
// Decorative suspension towers on the open-water run from Pearlwater Isle to Northwind Harbor.
export const NORTHERN_RAIL_SUSPENSION=Object.freeze({
 bounds:Object.freeze({left:8890,top:-5740,right:12200,bottom:-4060}),
 anchors:Object.freeze([[9160,-4344],[9570,-4477],[9980,-4625],[10390,-4751],[10800,-4907],[11210,-5026],[11620,-5217],[11920,-5456]].map(Object.freeze)),
});
export const NORTHERN_AQUARIUM=Object.freeze({left:6200,top:-4750,right:7920,bottom:-4030});
// Castle Island mouth is on the stock route's east beach, rather than its inland descent.
export const WEST_RAIL_PORTAL=Object.freeze({x:6657,y:-4451});
export const PEARLWATER_PORTAL=Object.freeze({x:7770,y:-4145});
// The final stretch is a cutting below grade on dry land.
export function exposedRailSample(route,q){
 return q.z>=-4 || (route.id===NORTH_RAIL_ROUTE && (
  (q.x>=PEARLWATER_PORTAL.x && q.x<8100 && Math.abs(q.y-PEARLWATER_PORTAL.y)<100) ||
  (q.x>6100 && q.x<=WEST_RAIL_PORTAL.x && q.y<-4400 && q.y>-4770)));
}
export const SQUID_HOME=Object.freeze({x:7060,y:-4428});

const northernPoints=[
 [2550,1260,0],[2180,1070,0],[2370,800,20],[2420,120,56],[2500,-650,88],[2550,-1450,94],
 [2680,-2080,61],[2900,-2420,23],[3160,-2950,0],[3250,-3520,0],[3500,-4220,18],[3750,-4870,6],
 [4190,-5080,0],[4820,-5090,0],[5470,-4930,3],[6010,-4760,6],[6420,-4580,-25],[6660,-4450,-53],
 [6990,-4330,-74],[7320,-4230,-69],[7610,-4140,-40],[7900,-4160,-11],[8330,-4200,8],[8950,-4290,0],
 [9530,-4460,39],[10250,-4710,44],[11250,-5040,38],[12060,-5540,10],[12880,-5850,0],
 [13700,-5990,0],[14360,-5810,0],[14780,-5250,0],[15020,-4500,3],[15000,-4060,13],
 [14200,-3190,4],[13000,-2400,24],[11300,-1670,18],[9700,-900,0],[8400,-120,0],[7350,880,0],
 [5990,1620,0],[5070,1450,0],[4250,1260,0],[3480,1260,0],
];

// Spread the west approach and Northwind return across longer curves. Patch
// stock coordinates only so an existing authored edit retains its position.
const revisedBends=new Map([
 [0,[2640,1260]],[1,[2290,1050]],[2,[2175,725]],[3,[2270,215]],[33,[14800,-3860]],
]);

// Bring the old inland descent up to the beach at the new west mouth.
// Keep the max .14 grade and the deep aquarium stretch; only stock nodes
// with their original x/y/z are migrated. Player-authored heights remain.
const revisedElevations=new Map([[16,-4],[17,-20],[18,-55],[19,-72]]);
function hasOriginalElevation(point,index){
 const [x,y,z]=northernPoints[index];
 return point?.x===x&&point.y===y&&point.z===z;
}

function canReviseNorthernElevations(find){
 // Include neighbouring control points: never partially regrade an edited curve.
 return [15,16,17,18,19,20,21].every(i=>hasOriginalElevation(find(i),i));
}

function hasOriginalBend(point,index){
 const [x,y]=northernPoints[index];
 return point?.x===x&&point.y===y;
}

export function hasOriginalNorthernBends(design){
 return [...revisedBends.keys()].some(index=>hasOriginalBend(design.nodes.find(n=>n.id===`north-rail-${index}`),index)) || canReviseNorthernElevations(i=>design.nodes.find(n=>n.id==='north-rail-'+i));
}

export const WILDS_JUNCTION_STOPS=Object.freeze([
 {id:'jungle',name:'Wilds Junction',x:3000,y:1850,routeId:MAIN_WILDS_ROUTE,junction:true,platform:'A'},
 {id:'wilds-junction-b',name:'Wilds Junction',x:3000,y:1280,routeId:NORTH_RAIL_ROUTE,junction:true,platform:'B',
  approach:{x:3000,y:1394}},
]);
const oldBApproach=[[2200,1750],[2260,1370]];

export const NORTH_RAIL_STOPS=Object.freeze([
 {id:'north-school',name:'Castle Island',x:4200,y:-5080,routeId:NORTH_RAIL_ROUTE,approach:{x:4200,y:-4905}},
 {id:'north-crossing',name:'Pearlwater Isle',x:8510,y:-4227,routeId:NORTH_RAIL_ROUTE,approach:{x:8510,y:-4100}},
 {id:'north-east',name:'Northwind Harbor',x:13710,y:-5990,routeId:NORTH_RAIL_ROUTE,approach:{x:13710,y:-5810}},
 WILDS_JUNCTION_STOPS[1],
]);

export function authoredNorthRailPoint(design,point){
 return design.wildLands===true&&typeof point.id==='string'&&/^north-rail-\d+$/.test(point.id)&&
  design.routes?.some(route=>route.id===NORTH_RAIL_ROUTE&&route.nodes.includes(point.id));
}

export function nativeTrackBounds(design,route){
 const native=design.wildLands===true&&route.id===NORTH_RAIL_ROUTE;
 return native?{top:WILD_NORTH_TOP+30,minZ:-NORTH_RAIL_DEPTH}:{top:30,minZ:0};
}

export function ensureNorthernRailDesign(design){
 if(!design?.wildLands)return design;
 const mainland=design.routes.find(route=>route.id===MAIN_WILDS_ROUTE);
 if(!mainland)return design;
 const north=design.routes.find(route=>route.id===NORTH_RAIL_ROUTE);
 const mainlandIds=new Set(mainland.nodes);
 const byId=new Map(design.nodes.map(node=>[node.id,node]));
 for(const [index,[x,y]] of revisedBends){
  const point=byId.get(`north-rail-${index}`);
  if(hasOriginalBend(point,index))Object.assign(point,{x,y});
 }
 if(canReviseNorthernElevations(i=>byId.get('north-rail-'+i))) for(const [index,z] of revisedElevations){
  const point=byId.get('north-rail-'+index);
  if(hasOriginalElevation(point,index))point.z=z;
 }
 if(north&&north.nodes.every(id=>!mainlandIds.has(id)))return design;
 const nodes=northernPoints.map(([x,y,z],index)=>{
  const id=`north-rail-${index}`,existing=byId.get(id);
  const [newX,newY]=revisedBends.get(index)??[x,y];
  if(!existing)design.nodes.push({id,x:newX,y:newY,z:revisedElevations.get(index)??z});
  else if(oldBApproach[index]?.[0]===existing.x&&oldBApproach[index]?.[1]===existing.y)
    Object.assign(existing,{x:newX,y:newY,z});
  return id;
 });
 if(north)north.nodes=nodes;
 else design.routes.push({id:NORTH_RAIL_ROUTE,name:'Northern Island Service',nodes});
 return design;
}

export function serviceJunction(active,target){
 return !((active===MAIN_WILDS_ROUTE&&target===NORTH_RAIL_ROUTE)||
  (active===NORTH_RAIL_ROUTE&&target===MAIN_WILDS_ROUTE));
}

export function aquariumPoint(point){
 return point.x>=NORTHERN_AQUARIUM.left&&point.x<=NORTHERN_AQUARIUM.right&&point.y>=NORTHERN_AQUARIUM.top&&point.y<=NORTHERN_AQUARIUM.bottom;
}
