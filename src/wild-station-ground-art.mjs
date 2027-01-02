import {drawJungleFern} from './fern-art.mjs';
import {forestHash} from './forest-landscape.mjs';
import {drawForestAsset} from './forest-props.mjs';
import {drawIceProp} from './ice-world.mjs';
import {railwayStations,stationPoint,stationPlatformSamples,stationHardscapeHeightAt,stationInView} from './railway-station.mjs';
import {stationForecourtGeometry} from './station-hardscape.mjs';
import {nearestTrainTrack} from './train-track.mjs';
import {inWildLandmark} from './wild-landmark-buildings.mjs';
import {wildLandsPathAt} from './wild-lands-geography.mjs';
import {wildLandsGround,wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {drawRiverBankGrass,drawRiverCattails} from './wild-river-vegetation.mjs';
import {stationVegetationBlocked} from './wild-station-grounds.mjs';

const cachedVerge=new WeakMap();
const edges=[0,2,4,6,8,10,12];
const paint=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};

function vergePoints(t,world){
 const {apron}=stationForecourtGeometry(world.station),points=[];
 for(const index of edges){
  const a=apron[index],b=apron[(index+1)%apron.length];
  const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
  for(let member=0;member<4;member++){
   const seed=index*31+member+1,r=forestHash(world.station.x+index,seed),fraction=.25+r*.43;
   const offset=23+member*9+r*8;
   const p=stationPoint(world,{x:a.x+dx*fraction+dy/length*offset,y:a.y+dy*fraction-dx/length*offset});
   const {x,y}=p,d=t.design;
   if(stationVegetationBlocked(d,x,y,12)||wildLandsPathAt(x,y)||inWildLandmark(d,x,y,19)||
      wildLandsSurfaceAt(d,x,y)!=='grass'||nearestTrainTrack(t.route,x,y).distance<74||
      points.some(q=>Math.hypot(q.x-x,q.y-y)<17))continue;
   points.push({x,y,seed,member,biome:wildLandsGround(d,x,y),side:dy<0?-1:1});
  }
 }
 return points;
}

function snowPocket(c,{x,y,member}){
 const kind=member%3===0?'ice_rock':member%3===1?'frost_shrub':'snow_drift';
 const size=kind==='snow_drift'?36:kind==='frost_shrub'?31:26;
 paint(c,x-size*.25,y-2,size*.64,4,'#5d829a30');
 drawIceProp(c,{kind,x,y:y-size*.19,size,used:true});
}

function plantPocket(c,point){
 const {x,y,seed,member,biome}=point;
 if(biome==='ice'){snowPocket(c,point);return;}
 if(biome==='swamp'){
  if(member%3===0)drawRiverCattails(c,point,0,0);
  else drawRiverBankGrass(c,point,0,0);
  return;
 }
 if(biome==='jungle'&&member%2===1){
  drawJungleFern(c,point,0,0);
  return;
 }
 const beach=biome==='beach',grave=biome==='graveyard';
 const forestAsset=member===0?(beach?'forest_limestone_stone':'forest_moss_rock_scatter'):
  member===2&&biome==='house'?'forest_woodland_daisy':'forest_meadow_tuft';
 const size=beach?21+member*3:22+member*3;
 paint(c,x-6,y-1,14,3,beach?'#9e88592e':grave?'#1e322e55':'#29463348');
 drawForestAsset(c,{x,y:y-size*.19,rootY:y,size,forestAsset,seed});
}

function vergeRaster(t,world){
 let saved=cachedVerge.get(world);
 if(saved!==undefined)return saved;
 const points=vergePoints(t,world);
 if(!points.length){cachedVerge.set(world,null);return null;}
 const x=Math.floor(Math.min(...points.map(p=>p.x))-30),y=Math.floor(Math.min(...points.map(p=>p.y))-40);
 const width=Math.ceil(Math.max(...points.map(p=>p.x))+30-x),height=Math.ceil(Math.max(...points.map(p=>p.y))+16-y);
 const canvas=document.createElement('canvas');
 canvas.width=Math.ceil(width/2);canvas.height=Math.ceil(height/2);
 const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.scale(.5,.5);c.translate(-x,-y);
 for(const point of points)plantPocket(c,point);
 saved={canvas,x,y,width,height};cachedVerge.set(world,saved);
 return saved;
}

export function drawWildStationVerge(c,t,bounds){
 if(t.design.activeRoom)return;
 for(const world of railwayStations(t.design)){
  const {x,y,w,h}=world.station;
  if(x+w/2+116<bounds.left||x-w/2-116>bounds.right||
     y+h/2+120<bounds.top||y-h/2-120>bounds.bottom)continue;
  const verge=vergeRaster(t,world);
  if(verge){
   c.imageSmoothingEnabled=false;
   c.drawImage(verge.canvas,verge.x,verge.y,verge.width,verge.height);
  }
 }
}

const platformTufts=new WeakMap();
export function drawPlatformGrass(c,t,bounds){
 const d=t.design;
 if(!d.wildLands||d.activeRoom)return;
 for(const world of railwayStations(d)){
  if(!stationInView(world,bounds))continue;
  const samples=stationPlatformSamples(world);
  let tufts=platformTufts.get(samples);
  if(!tufts){
   tufts=[];
   for(let i=1;i<samples.length;i++){
    const a=samples[i-1],b=samples[i];
    const dx=b.far.x-b.near.x,dy=b.far.y-b.near.y,len=Math.hypot(dx,dy)||1;
    for(let j=0;j<3;j++){
     const seed=forestHash(i*3+j,world.station.x),f=(j+seed)/3;
     if(seed<.36)continue;
     const x=a.far.x+(b.far.x-a.far.x)*f+dx/len*4,y=a.far.y+(b.far.y-a.far.y)*f+dy/len*4+5;
     const soilX=x+dx/len*6,soilY=y+dy/len*6;
     if(stationHardscapeHeightAt(d,soilX,soilY)||wildLandsSurfaceAt(d,soilX,soilY)!=='grass'||
        wildLandsPathAt(soilX,soilY)||!['forest','jungle','house','swamp','grass'].includes(wildLandsGround(d,soilX,soilY)))continue;
     tufts.push({x,y,seed});
    }
   }
   platformTufts.set(samples,tufts);
  }
  for(const {x,y,seed} of tufts){
   if(x<bounds.left-10||x>bounds.right+10||y<bounds.top-12||y>bounds.bottom+12)continue;
   const h=3+Math.round(seed*5);
   paint(c,x-3,y-2,7,3,'#536640');paint(c,x-2,y-h,2,h,'#607947');
   paint(c,x-3,y-h-1,1,3,'#819658');paint(c,x+2,y-h+2,2,h-1,'#71894d');
   paint(c,x+4,y-h+1,1,3,'#94a364');
  }
 }
}
