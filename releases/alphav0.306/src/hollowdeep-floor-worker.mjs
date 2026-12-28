import {paintCaveDetailChunk} from './hollowdeep-floor-painter.mjs';
self.onmessage=({data:{key,x,y,grid}})=>{
 try{const canvas=new OffscreenCanvas(256,256),c=canvas.getContext('2d');if(!c)throw Error('No cave floor context');paintCaveDetailChunk(c,x,y,grid);const bitmap=canvas.transferToImageBitmap();self.postMessage({key,bitmap},[bitmap]);}
 catch(e){self.postMessage({key,error:String(e.message||e)});}
};
