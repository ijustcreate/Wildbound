import {wildLandsOpenOcean,wildLandsCoastDistance} from './wild-lands-geography.mjs';
import {railwaySurface} from './railway-water.mjs';
import {planWildGroundArrivals} from './wrong-turn-travel.mjs';

// User-marked northern waters: below Castle Island, the central island strait,
// and the eastern bay. World coordinates, independent of minimap resolution.
export const WHALE_WATERS=Object.freeze([
 Object.freeze({id:'castle-channel',name:'Castle Island channel',left:400,right:6800,top:-2750,bottom:450}),
 Object.freeze({id:'island-strait',name:'Central island strait',left:9350,right:12850,top:-6200,bottom:-2100}),
 Object.freeze({id:'eastern-bay',name:'Eastern bay',left:11500,right:18700,top:-3150,bottom:650}),
]);
export const whaleWaterRegion=(x,y,pad=0)=>WHALE_WATERS.find(r=>x>=r.left-pad&&x<=r.right+pad&&y>=r.top-pad&&y<=r.bottom+pad)||null;
export const whaleDeepWater=(design,x,y)=>!!whaleWaterRegion(x,y)&&wildLandsOpenOcean(x,y)&&wildLandsCoastDistance(x,y)>270&&railwaySurface(design,x,y)==='water';
const shorePools=new Map();
function candidates(region){
 let points=shorePools.get(region.id);if(points)return points;
 points=[];
 // Include the coast immediately bordering each marked channel/bay.
 for(let y=region.top-640;y<=region.bottom+640;y+=96)for(let x=region.left-640;x<=region.right+640;x+=96){
  if(!wildLandsOpenOcean(x,y)&&wildLandsCoastDistance(x,y)<145)points.push({x,y});
 }
 shorePools.set(region.id,points);return points;
}
export function isWhaleShore(design,{x,y}){
 return !!whaleWaterRegion(x,y,640)&&!wildLandsOpenOcean(x,y)&&wildLandsCoastDistance(x,y)<180&&railwaySurface({...design,activeRoom:null},x,y)==='grass';
}
export function randomWhaleShore(g,p){
 const d=g.trainTest?.design;if(!d)return p.whaleReturn||p.whaleShore||null;
 const roll=()=>Math.max(0,Math.min(.999999,Number((g.random||Math.random)())||0));
 const first=Math.floor(roll()*WHALE_WATERS.length);
 for(let regionIndex=0;regionIndex<WHALE_WATERS.length;regionIndex++){
  const region=WHALE_WATERS[(first+regionIndex)%WHALE_WATERS.length],pool=candidates(region),start=Math.floor(roll()*pool.length);
  for(let i=0;i<pool.length;i++){
   const anchor=pool[(start+i)%pool.length];if(!isWhaleShore(d,anchor))continue;
   const safe=planWildGroundArrivals(g,null,anchor,[p],72,{accept:point=>isWhaleShore(d,point)})?.[0];
   if(safe)return {...safe,whaleRegion:region.id};
  }
 }
 return null;
}
