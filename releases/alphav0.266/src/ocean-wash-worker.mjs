import {beats} from './pixel-beats.mjs';
import {fillStrips,washColors,oceanWashPaths} from './ocean-wash.mjs';

let points,canvas,pen;
self.onmessage=({data:{frame,geometry}})=>{
 if(geometry){
  const {samples,left,top,width,height}=geometry;
  points=samples;
  for(const p of points)p.next=points[p.next];
  canvas=new OffscreenCanvas(width,height);
  pen=canvas.getContext('2d',{willReadFrequently:true});
  pen.translate(-left,-top);
 }
 // transferToImageBitmap gives the next tick a fresh transparent surface.
 fillStrips(pen,oceanWashPaths(points,frame/beats.water),washColors);
 const bitmap=canvas.transferToImageBitmap();
 self.postMessage({frame,bitmap},[bitmap]);
};
