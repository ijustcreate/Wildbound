import {shadeOutlinePixels} from './explorer-outline-raster.mjs';

// Preserve the existing preference for cached item art. Character poses
// always use the edges in the authored sprite parts.
const key='wildbound.graphics.outline';
const normalize=value=>[0,1,1.5,2].includes(value)?value:2;
function readWidth(){
 try{return normalize(Number(globalThis.localStorage?.getItem(key)??2));}catch{return 2;}
}
let width=readWidth();
export const outlineWidth=()=>width;
export function setOutlineWidth(value){
 width=normalize(value);
 try{globalThis.localStorage?.setItem(key,String(width));}catch{}
 return width;
}

export function outlineIcon(image){
 if(!width||!image.getContext||image.width!==image.height)return image;
 const c=image.getContext('2d');
 if(!c.getImageData||!c.putImageData)return image;
 const n=image.width,frame=c.getImageData(0,0,n,n);
 shadeOutlinePixels({width:n,data:frame.data},null,width,.52);
 c.putImageData(frame,0,0);
 return image;
}
