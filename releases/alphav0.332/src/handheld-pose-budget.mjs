// Keep the authored 4x pixel rigs unchanged. Bound retained raster memory in
// the H700 edition, where several independent Animators share a 2 GiB device.
// CPU/GPU driver copies are not included in these RGBA backing-size estimates.
export const HANDHELD_POSE_BYTES=Object.freeze({player:12*1024*1024,seated:6*1024*1024,resident:6*1024*1024});
export function poseRasterBytes(surface){return (surface?.width||0)*(surface?.height||0)*4;}
export function retainedPoseBytes(cache,project=x=>x){let bytes=0;for(const value of cache.values())bytes+=poseRasterBytes(project(value));return bytes;}
// On a cache miss only: remove LRU entries until the incoming unchanged-size
// raster fits. Return one old canvas for existing raster-reuse machinery.
export function trimPoseRasters(cache,incoming,budget,count,project=x=>x){
 let bytes=retainedPoseBytes(cache,project),reusable=null;
 while(cache.size&&(cache.size>=count||bytes+incoming>budget)){
  const [key,value]=cache.entries().next().value,surface=project(value);
  cache.delete(key);bytes-=poseRasterBytes(surface);
  if(!reusable)reusable=surface;
 }
 return reusable;
}
