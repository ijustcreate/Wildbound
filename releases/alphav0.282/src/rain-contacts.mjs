import {weatherBounds,weatherShelters,clipDryInteriors,rainRoofAt} from './weather-shelter.mjs';
import {waterAt} from './environment.mjs';
import {terrainHash} from './world.mjs';

// A drop and its impact share a fixed world contact for the entire cycle.
export function drawRainImpact(c,x,y,age,kind,wind=1){
 const fade=c.globalAlpha*(1-age);
 c.save();c.globalAlpha=fade;c.fillStyle=kind==='canopy'?'#abbf91':'#c6e1dd';
 const dot=(dx,dy,w=1,h=1)=>c.fillRect(Math.round(x+dx),Math.round(y+dy),w,h);
 const ring=(r,ry)=>{
  const n=Math.max(9,Math.round(r*5));
  for(let i=0;i<n;i++){const a=i*Math.PI*2/n;dot(Math.cos(a)*r,Math.sin(a)*ry);}
 };
 if(kind==='water'){
  ring(2+age*13,1+age*5);
  if(age>.28){c.globalAlpha=fade*.58;ring(1+(age-.28)*10,1+(age-.28)*3);}
 }else if(kind==='roof'){
  for(const side of [-1,1])dot(side*(1+age*5)+age*wind,-Math.sin(age*Math.PI)*4,2);
  dot(age*wind*3,age*4,2);
 }else{
  ring(1+age*5,.5+age*1.7);
  if(age<.68)for(const side of [-1,1])dot(side*(1+3*age),-Math.sin(age*Math.PI)*3);
 }
 c.restore();
}
export function drawWorldRain(c,g,camera,w,h,strength,{roofOnly=false,skipRoof=false,canopyAt=null,layer='all'}={}){
 if(strength<.01)return;
 const bounds=weatherBounds(camera,w,h),shelters=weatherShelters(g,bounds);
 const cell=Math.max(30,Math.ceil(25/camera.zoom)),time=g.time||0;
 c.save();clipDryInteriors(c,shelters,bounds);
 for(let j=Math.floor(bounds.top/cell);j<=Math.ceil((bounds.bottom+110)/cell);j++)for(let i=Math.floor((bounds.left-20)/cell);i<=Math.ceil(bounds.right/cell);i++){
  const seed=terrainHash(i,j);if(seed>strength)continue;
  const cycle=time*(.98+seed*.95)+seed*17,phase=cycle%1;
  const x=i*cell+terrainHash(i+Math.floor(cycle),j+31)*cell,y=j*cell+terrainHash(i+61,j+Math.floor(cycle))*cell;
  const roof=rainRoofAt(shelters,x,y);
  if(roof==='sheltered'||roofOnly&&roof!=='roof'||skipRoof&&roof==='roof')continue;
  const leaf=roof?null:canopyAt?.(x,y),contact=leaf??y;
  const wind=8+Math.sin(time*.55)*4;
  c.globalAlpha=(.52+.4*seed)*Math.min(1,strength*2);
  if(phase<.66){
   if(layer==='ground')continue;
   const z=(1-phase/.66)*(64+seed*41),px=x+wind*z/70,py=contact-z;
   c.fillStyle=seed>.54?'#b1d0d3':'#89adb9';
   for(let k=0;k<3;k++)c.fillRect(Math.round(px-k*.6),Math.round(py+k*2),1,2);
  }else{
   const type=roof||(leaf!=null?'canopy':['water','shallow','floodbridge'].includes(waterAt(g,x,y))?'water':'ground');
   const ground=type==='ground'||type==='water';
   if(layer==='ground'&&!ground||layer==='air'&&ground)continue;
   drawRainImpact(c,x,contact,(phase-.66)/.34,type,wind/8);
  }
 }
 c.restore();
}

