import {FOUR_ISLANDS,FOUR_ISLANDS_MAP_BOUNDS,fourIslandSurface,fourIslandBiome,fourIslandAt} from './wild-four-islands-layout.mjs';
import {olthoiIslandMargin,OLTHOI_BEACH_WIDTH,OLTHOI_ISLAND_BOUNDS} from './olthoi-island-layout.mjs';
import raster from '../assets/wild-lands-minimap-preview.json' with {type:'json'};

let image;

export function wildLandsMinimapPreview(design,top){
 if(design.width!==raster.worldWidth||design.height!==raster.worldHeight||top!==raster.worldTop)return null;
 if(!image){
  image=document.createElement('canvas');
  image.width=raster.width;
  image.height=raster.height;
  const context=image.getContext('2d');
  const frame=context.createImageData(image.width,image.height);
  const palette=atob(raster.colors),pixels=atob(raster.pixels);
  for(let i=0;i<pixels.length;i++){
   const color=pixels.charCodeAt(i)*3,offset=i*4;
   frame.data[offset]=palette.charCodeAt(color);
   frame.data[offset+1]=palette.charCodeAt(color+1);
   frame.data[offset+2]=palette.charCodeAt(color+2);
   frame.data[offset+3]=255;
  }
  // Update only newly authored water/shore samples in the baked preview.
  const b=OLTHOI_ISLAND_BOUNDS;
  for(let y=0;y<image.height;y++)for(let x=0;x<image.width;x++){
   const wx=(x+.5)*design.width/image.width,wy=top+(y+.5)*(design.height-top)/image.height;
   if(wx<b.left||wx>b.right||wy<b.top||wy>b.bottom)continue;
   const m=olthoiIslandMargin(wx,wy);if(m<=-112)continue;
   const rgb=m<0?[98,158,152]:m<OLTHOI_BEACH_WIDTH?[205,185,146]:[107,139,79],i=(y*image.width+x)*4;
   frame.data[i]=rgb[0];frame.data[i+1]=rgb[1];frame.data[i+2]=rgb[2];
  }
  const a=FOUR_ISLANDS_MAP_BOUNDS;
  const sx=design.width/image.width,sy=(design.height-top)/image.height,seen=new Set();
  for(let y=Math.max(0,Math.floor((a.top-top)/sy));y<Math.min(image.height,Math.ceil((a.bottom-top)/sy));y++)
   for(let x=Math.max(0,Math.floor(a.left/sx));x<Math.min(image.width,Math.ceil(a.right/sx));x++){
    const wx=(x+.5)*sx,wy=top+(y+.5)*sy,s=fourIslandSurface(wx,wy);if(!s)continue;
    if(s==='grass')seen.add(fourIslandAt(wx,wy)?.id);
    const rgb=s==='shallow'?[98,158,152]:fourIslandBiome(wx,wy)==='desert'?[198,150,96]:[222,199,151],p=(y*image.width+x)*4;
    frame.data[p]=rgb[0];frame.data[p+1]=rgb[1];frame.data[p+2]=rgb[2];
   }
  // Keep the tiny eastern sand rock visible even if the coarse 128px
  // preview misses its actual pixel center. Detailed map remains sampled.
  for(const site of FOUR_ISLANDS)if(!seen.has(site.id)){const wx=(site.edge.left+site.edge.right)/2,wy=(site.edge.top+site.edge.bottom)/2,x=Math.max(0,Math.min(image.width-1,Math.floor(wx/sx))),y=Math.max(0,Math.min(image.height-1,Math.floor((wy-top)/sy))),p=(y*image.width+x)*4;frame.data[p]=222;frame.data[p+1]=199;frame.data[p+2]=151;}
  context.putImageData(frame,0,0);
 }
 return image;
}
