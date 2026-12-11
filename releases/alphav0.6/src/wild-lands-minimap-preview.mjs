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
  context.putImageData(frame,0,0);
 }
 return image;
}
