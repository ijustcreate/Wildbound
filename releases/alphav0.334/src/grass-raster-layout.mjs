export const GRASS_BUFFER_WIDTH=1536,GRASS_BUFFER_HEIGHT=1024;
// Small zoom changes keep the same active world-pixel grid. The current
// viewport still occupies a cropped rectangle of the GPU allocation.
export function grassRasterLayout(w,h,zoom){
 const pixelStep=2**Math.max(1,Math.ceil(Math.log2(Math.max(w/zoom/1200,h/zoom/800))));
 return {pixelStep,width:Math.ceil((w/zoom+128)/pixelStep/64)*64,height:Math.ceil((h/zoom+128)/pixelStep/64)*64};
}


// Capacity is independent of visible pixel density. Keep a little headroom
// and grow only when necessary; camera zoom interpolation never shrinks or
// reallocates a still-sufficient WebGL backing. The normal solo surface
// usually needs much less than the former fixed 1536×1024 allocation.
// At extreme views retain the old maximum allocation (layout bounds ensure
// the active rectangle fits). Do not use this to alter the raster scale.
export function grassBackingCapacity(width,height,previous=null){
 if(previous&&previous.width>=width&&previous.height>=height)return previous;
 const axis=(need,old,max)=>old>=need?old:Math.min(max,Math.max(256,Math.ceil((need+64)/128)*128));
 return {width:axis(width,previous?.width||0,GRASS_BUFFER_WIDTH),
         height:axis(height,previous?.height||0,GRASS_BUFFER_HEIGHT)};
}
