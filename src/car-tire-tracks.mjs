import {carForeshortening} from './car-projection.mjs';
import {groundVehicleSurface} from './vehicle-water.mjs';
import {onCourt} from './maple-court.mjs';
import {courtMaterial} from './maple-ground.mjs';
import {nativeWildTile} from './wild-native-biomes.mjs';
import {wildLandsPathAt} from './wild-lands-geography.mjs';
import {stationHardscapeHeightAt} from './railway-station.mjs';

const trails=new WeakMap(),anchors=new WeakMap();
export const CAR_TIRE_TRACK_LIFE=7,MAX_CAR_TIRE_SEGMENTS=640;
const wet=new Set(['water','shallow','floodbridge','quicksand']);
const ground=(g,q)=>groundVehicleSurface(g,q.x,q.y);
const key=g=>g.trainTest||g;
function scene(g,v=null){
 const t=g.trainTest;
 if(t?.design?.activeRoom||t?.activeTwilightReality)return null;
 if(onCourt(t))return 'maple:'+(v?!!v.mapleWest:!!t.finalGame.western);
 return t?'wilds':(g.generatedEnvironment||g.environment||'surface')+':'+(g.seed??'');
}
function active(g){
 const list=trails.get(key(g));if(!list)return [];
 const now=g.time||0;let n=0;
 while(n<list.length&&now-list[n].time>=CAR_TIRE_TRACK_LIFE)n++;
 if(n)list.splice(0,n);
 return list;
}
export function carTireTrackSegments(g){const id=scene(g);return active(g).filter(s=>s.scene===id);}
function wheels(v,sign){
 const a=v.heading||0,s=Math.sin(a),c=Math.cos(a),w=v.w||96,h=v.h||144,foreshorten=carForeshortening(v,s);
 // Ground contact, not the sprung body; when reversing the front axle is trailing.
 const y=sign<0?-h*.30:h*.28;
 return [-1,1].map(side=>{const x=side*w*.40;return {x:v.x+c*x-s*y,y:v.y+(s*x+c*y)*foreshorten};});
}
export function tickCarTireTracks(g,v){
 const speed=v.speed||0,sign=Math.sign(speed),id=scene(g,v);
 if(!id||v.hover||v.voidSkiff||v.watercraft||v.airborne||v.submerging||v.sink>0||v.wet||
    Math.abs(speed)<=8){anchors.delete(v);return;}
 const now=g.time||0,prior=anchors.get(v);
 if(prior&&prior.scene===id&&prior.world===key(g)&&prior.sign===sign&&now-prior.time<.045)return;
 const pair=wheels(v,sign),next={world:key(g),scene:id,sign,time:now,pair};
 if(!prior||prior.world!==next.world||prior.scene!==id||prior.sign!==sign||now<prior.time||now-prior.time>.30){
  anchors.set(v,next);return;
 }
 const moved=Math.max(...pair.map((p,i)=>Math.hypot(p.x-prior.pair[i].x,p.y-prior.pair[i].y)));
 if(moved<2.5)return;
 anchors.set(v,next);if(moved>42)return;
 let list=trails.get(next.world);if(!list){list=[];trails.set(next.world,list);}else active(g);
 for(let i=0;i<2;i++){
  const from=prior.pair[i],to=pair[i],mid={x:(from.x+to.x)*.5,y:(from.y+to.y)*.5};
  if(Math.hypot(from.x-to.x,from.y-to.y)<1||wet.has(ground(g,from))||wet.has(ground(g,to)))continue;
  const surface=ground(g,mid);if(wet.has(surface))continue;
  const material=onCourt(g.trainTest)?courtMaterial(mid.x,mid.y):g.trainTest?.design?.wildLands?nativeWildTile(g.trainTest,mid.x,mid.y):surface;
  const color=material==='ice'||material==='snow'?'#718c9d':material==='sand'||material==='mud'?'#765637':
   material==='grass'?'#284d2c':'#24262c';
  list.push({x:from.x,y:from.y,x2:to.x,y2:to.y,scene:id,time:now,color,
   vehicle:v,lane:i,width:v.w>=85?4:3,skid:Math.abs(v.steer||0)>.55&&Math.abs(speed)>90});
 }
 if(list.length>MAX_CAR_TIRE_SEGMENTS)list.splice(0,list.length-MAX_CAR_TIRE_SEGMENTS);
}
// A bicycle or scooter has one narrow trailing tire path, not car tracks.
// Its contact point is the actual projected rear wheel supplied by the
// fitted bicycle rig. Same scene/fade/culling/batch pipeline as car tires.
function bicycleMaterial(g,p){
 const surface=ground(g,p);
 if(wet.has(surface)||surface==='bridge')return null;
 const t=g.trainTest;
 const material=onCourt(t)?courtMaterial(p.x,p.y):t?.design?.wildLands?nativeWildTile(t,p.x,p.y):surface;
 if(t?.design?.wildLands&&!onCourt(t)&&stationHardscapeHeightAt(t.design,p.x,p.y))return null;
 if(material==='mud'||material==='marsh_grass'||surface==='mud')return '#765637';
 if(material==='sand')return '#98764e';
 if(material==='dirt'||t?.design?.wildLands&&!onCourt(t)&&material==='grass'&&wildLandsPathAt(p.x,p.y))return '#8a6845';
 return null;
}
export function tickYardTireTracks(g,p,ride,contact,moved){
 const id=scene(g,p),now=g.time||0;
 if(!id||p.jumpHeight>0||p.groundHeight>0||p.swimming||!(moved>.01)||!contact){anchors.delete(ride);return;}
 const world=key(g),prior=anchors.get(ride),face=[p.faceX||0,p.faceY||0];
 const next={world,scene:id,time:now,contact:{...contact},face};
 if(!prior||prior.world!==world||prior.scene!==id||now<prior.time||now-prior.time>.30||prior.face[0]*face[0]+prior.face[1]*face[1]<.05){anchors.set(ride,next);return;}
 const from=prior.contact,to=contact,distance=Math.hypot(to.x-from.x,to.y-from.y);
 if(distance<2.5)return;anchors.set(ride,next);if(distance>28)return;
 const mid={x:(from.x+to.x)*.5,y:(from.y+to.y)*.5},color=bicycleMaterial(g,mid);
 if(!color||bicycleMaterial(g,from)!==color||bicycleMaterial(g,to)!==color)return;
 let list=trails.get(world);if(!list){list=[];trails.set(world,list);}else active(g);
 list.push({x:from.x,y:from.y,x2:to.x,y2:to.y,scene:id,time:now,color,vehicle:ride,lane:0,width:1,skid:false,yardRide:true,bicycle:ride.action==='ride',scooter:ride.action==='scoot'});
 if(list.length>MAX_CAR_TIRE_SEGMENTS)list.splice(0,list.length-MAX_CAR_TIRE_SEGMENTS);
}
export const tickBicycleTireTracks=tickYardTireTracks;
export function drawCarTireTracks(c,g,visible=()=>true){
 const list=trails.get(key(g));if(!list?.length)return;
 const id=scene(g),now=g.time||0,groups=new Map();
 for(const t of active(g)){
  if(t.scene!==id||!visible(t)&&!visible({x:t.x2,y:t.y2}))continue;
  const remain=Math.max(0,1-(now-t.time)/CAR_TIRE_TRACK_LIFE);
  const alpha=Math.ceil(remain*12)/12*(t.skid?.55:.40),width=t.width+(t.skid?1:0);
  const group=t.color+':'+alpha+':'+width;
  let batch=groups.get(group);if(!batch){batch={color:t.color,alpha,width,segments:[]};groups.set(group,batch);}batch.segments.push(t);
 }
 if(!groups.size)return;
 c.save();const opacity=c.globalAlpha;c.lineCap='butt';c.lineJoin='round';
 // Batch adjacent marks into shared fades, with rounded endpoints and no sprite allocations.
 for(const {color,alpha,width,segments} of groups.values()){
  c.strokeStyle=color;c.globalAlpha=opacity*alpha;c.lineWidth=width;c.beginPath();
  // The two wheels interleave in timestamp order. Assemble continuous paths
  // per wheel within each fade bin, preventing overlapping alpha circles
  // and preserving curved joins without bridging unrelated tire segments.
  const lanes=new Map();
  for(const t of segments){
   let pair=lanes.get(t.vehicle);if(!pair){pair=[[],[]];lanes.set(t.vehicle,pair);}pair[t.lane].push(t);
  }
  for(const pair of lanes.values())for(const path of pair){
   let last=null;
   for(const t of path){if(!last||last.x2!==t.x||last.y2!==t.y)c.moveTo(t.x,t.y);c.lineTo(t.x2,t.y2);last=t;}
  }
  c.stroke();
 }
 c.restore();
}