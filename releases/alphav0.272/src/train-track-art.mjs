import {sampleTrainRoute,railElevation,railwayWater} from './train-track.mjs';
import {wildLandsGround,wildHash} from './wild-lands-world.mjs';
const colors={forest:['#526743','#677152','#8a8b72'],jungle:['#465f40','#5d6b48','#7c8264'],ice:['#b1c4c2','#8fa9af','#dae0cd'],beach:['#a59471','#b9a67d','#d2bd8d'],swamp:['#45584a','#5f6851','#858772'],graveyard:['#414e48','#616956','#8a8971'],house:['#586b43','#797b5c','#a29474']};
colors.desert=['#89724f','#938061','#b5a17c'];
const trackRanges=new WeakMap();

export function crossingPanelsAt(x,y){
 return Math.abs(x-8870)<=73&&Math.abs(y-7792)<=48 ||
  Math.abs(x-3730)<65&&Math.abs(y+4843)<29 ||
  Math.abs(x-3645)<62&&Math.abs(y+4660)<68;
}

// The north line climbs for several hundred pixels on dry dunes before
// reaching the coast. Use the grade to thin the ballast between sleepers.
export function duneDeckCover(d,q,z){
 if(!d.wildLands||d.activeRoom||q.x<9500||q.x>10400||q.y<-1300||q.y>-800||
    z<=.6||z!==q.z||wildLandsGround(d,q.x,q.y)!=='desert')return 0;
 const t=Math.min(1,(z-.6)/1.4);
 return t*t*(3-2*t);
}
export function trackRangesInView(route,bounds){
 let ranges=trackRanges.get(route);
 if(!ranges){
  ranges=[];
  for(let start=0;start<route.points.length-1;start+=48){
   const points=route.points.slice(start,start+49);
   const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
   ranges.push({start:points[0].s,end:points.at(-1).s,left:Math.min(...xs),right:Math.max(...xs),top:Math.min(...ys),bottom:Math.max(...ys)});
  }
  trackRanges.set(route,ranges);
 }
 return ranges.filter(r=>r.right>=bounds.left-100&&r.left<=bounds.right+100&&r.bottom>=bounds.top-100&&r.top<=bounds.bottom+150);
}
export function* trackSampleDistances(route,ranges,step,includeEnd=false){
 for(const range of ranges){
  for(let s=Math.ceil(range.start/step)*step;s<range.end;s+=step)yield s;
  if(includeEnd&&range.end===route.length&&route.length%step===0)yield route.length;
 }
}
export function drawTrackShoulder(c,d,route,bounds,ranges=trackRangesInView(route,bounds)){
 for(const s of trackSampleDistances(route,ranges,12)){
  const q=sampleTrainRoute(route,s);
  if(q.x<bounds.left-90||q.x>bounds.right+90||q.y<bounds.top-90||q.y>bounds.bottom+90||railwayWater(d,q.x,q.y))continue;
  const z=railElevation(d,q);
  if(z>2)continue;
  const kind=d.wildLands?wildLandsGround(d,q.x,q.y):'forest';
  const pal=colors[kind]||colors.forest;
  const cover=kind==='desert'?duneDeckCover(d,q,z):0;
  for(const side of [-1,1])for(let j=0;j<3;j++){
   const n=wildHash(Math.floor(s/12)+j,side+7);
   if(cover&&n<cover)continue;
   const distance=side*(d.gauge/2+11+j*5);
   const x=q.x-Math.sin(q.a)*distance,y=q.y+Math.cos(q.a)*distance;
   c.fillStyle=pal[j===2?0:1];
   c.fillRect(Math.round((x-5)/3)*3,Math.round((y-4)/3)*3,6+Math.floor(n*3)*3,3+Math.floor(n*2)*3);
   if(j<2&&n>.4){
    c.fillStyle=pal[2];c.fillRect(Math.round(x/3)*3,Math.round(y/3)*3,3,3);
   }
  }
 }
}
