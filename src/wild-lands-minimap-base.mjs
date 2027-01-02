import {FOUR_ISLANDS_MAP_BOUNDS} from './wild-four-islands-layout.mjs';
import {OLTHOI_ISLAND_BOUNDS} from './olthoi-island-layout.mjs';
import raster from '../assets/wild-lands-minimap-base.json' with {type:'json'};
import {WILD_HOMESTEAD,OVERLOOK_EAST_SNOW_BOUNDS} from './overlook-maze-layout.mjs';
import {FROSTMERE_SNOW_EXPANSION_BOUNDS} from './wild-lands-geography.mjs';

// Each index stores the original six-digit ink at the exact center of a
// 2-by-2 block. The markers and twilight conversion still run afterwards.
let colors,rows;
export function paintMinimapBase(pen,d,top,width,height,sample){
 if(!d.wildLands||d.activeRoom||d.width!==raster.worldWidth||d.height!==raster.worldHeight||
    top!==raster.top||width!==raster.width||height!==raster.height||
    !pen.createImageData||!pen.putImageData)return false;
 const sx=d.width/width,sy=(d.height-top)/height,stride=width/2;
 const live=new Uint8Array(stride*height/2);
 function patch(x0,y0,x1,y1){
   // Expand each range by a sample to keep station boundary comparisons
   // in the original surface function, including exact tangent points.
   const left=Math.max(0,Math.floor(x0/(2*sx))-1),right=Math.min(stride,Math.ceil(x1/(2*sx))+1);
   const start=Math.max(0,Math.floor((y0-top)/(2*sy))-1),end=Math.min(height/2,Math.ceil((y1-top)/(2*sy))+1);
   if(right>left)for(let y=start;y<end;y++)live.fill(1,y*stride+left,y*stride+right);
 }
 // Homestead bounds plus biome probes and station clearing plus shallows.
 const {x,y}=WILD_HOMESTEAD;
 patch(x-1056,y-1056,x+1056,y+1056);
 const reef=OLTHOI_ISLAND_BOUNDS;patch(reef.left,reef.top,reef.right,reef.bottom);
 const added=FOUR_ISLANDS_MAP_BOUNDS;patch(added.left,added.top,added.right,added.bottom);
 const snow=FROSTMERE_SNOW_EXPANSION_BOUNDS;
 patch(snow.left,snow.top,snow.right,snow.bottom);
 const eastSnow=OVERLOOK_EAST_SNOW_BOUNDS;patch(eastSnow.left,eastSnow.top,eastSnow.right,eastSnow.bottom);
 const stops=d.wildStops||[],fixed=raster.stops||[];
 // Station order also matters where the house bank touches another clearing.
 // Reevaluate both old and new footprints when a station moves or disappears.
 for(let i=0;i<Math.max(stops.length,fixed.length);i++){
   const stop=stops[i],old=fixed[i];
   if(stop&&(!Number.isFinite(stop.x)||!Number.isFinite(stop.y)))return false;
   if(old&&stop&&stop.id===old[0]&&stop.x===old[1]&&stop.y===old[2])continue;
   if(old)patch(old[1]-628,old[2]-438,old[1]+628,old[2]+148);
   if(stop)patch(stop.x-628,stop.y-438,stop.x+628,stop.y+148);
 }
 rows??=raster.rows.map(s=>atob(s));
 colors??=raster.palette.map(c=>c&&parseInt(c.slice(1),16));
 const image=pen.createImageData(width,height),pixels=image.data;
 for(let j=0;j<height/2;j++){
   const row=rows[j],wy=top+(2*j+1)*sy;
   for(let i=0;i<stride;i++){
     const index=row.charCodeAt(i);
     let rgb=colors[index];
     if(!index||live[j*stride+i]){
       const ink=sample(d,(2*i+1)*sx,wy);
       if(!/^#[a-f0-9]{6}$/i.test(ink))return false;
       rgb=parseInt(ink.slice(1),16);
     }
     const p=(j*width+i)*8;
     pixels[p]=pixels[p+4]=rgb>>16;
     pixels[p+1]=pixels[p+5]=(rgb>>8)&255;
     pixels[p+2]=pixels[p+6]=rgb&255;
     pixels[p+3]=pixels[p+7]=255;
   }
   const line=8*j*width;
   pixels.copyWithin(line+width*4,line,line+width*4);
 }
 pen.putImageData(image,0,0);
 return true;
}
