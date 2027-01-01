// Keep worker result identity and collision-ready tokens in the ordinary Map.
// Two small indexed LRU lists prevent walking every unrelated zero-byte token
// on an overflowing bitmap cache, and bound retained JavaScript water geometry.
export const RAILWAY_GEOMETRY_READY_BUDGET=24*1024*1024;
export function railwayBitmapBytes(value){
 const image=value?.ground||value;
 return (image?.width||0)*(image?.height||0)*4+(value?.data?.byteLength||0);
}
// Conservative approximate heap charge, not a JS engine heap measurement:
// one tile object and three array headers (192B), plus 96B per 4-number run.
export function railwayWaterGeometryBytes(value){
 if(!Array.isArray(value?.tiles))return 0;
 let bytes=64;
 for(const tile of value.tiles)bytes+=192+96*((tile.wet?.length||0)+(tile.shallow?.length||0)+(tile.shore?.length||0));
 return bytes;
}
export class RailwayReadyCache extends Map{
 constructor(){super();this.bitmapOrder=new Map();this.geometryOrder=new Map();this.bitmapBytes=0;this.geometryBytes=0;}
 set(key,value){
  const previous=super.get(key);
  if(previous===value&&super.has(key))return this;
  const bitmap=railwayBitmapBytes(value),geometry=railwayWaterGeometryBytes(value);
  this.bitmapBytes+=bitmap-(this.bitmapOrder.get(key)||0);
  this.geometryBytes+=geometry-(this.geometryOrder.get(key)||0);
  // Map.set on an existing key preserves insertion order. Positive-cost asset
  // replacements in the worker remove the prior key explicitly, matching LRU.
  if(bitmap)this.bitmapOrder.set(key,bitmap);else this.bitmapOrder.delete(key);
  if(geometry)this.geometryOrder.set(key,geometry);else this.geometryOrder.delete(key);
  super.set(key,value);return this;
 }
 delete(key){
  if(!super.delete(key))return false;
  this.bitmapBytes-=this.bitmapOrder.get(key)||0;this.bitmapOrder.delete(key);
  this.geometryBytes-=this.geometryOrder.get(key)||0;this.geometryOrder.delete(key);
  return true;
 }
 clear(){super.clear();this.bitmapOrder.clear();this.geometryOrder.clear();this.bitmapBytes=this.geometryBytes=0;}
 // Called only for visible uses, never forecasts. Moving an existing entry
 // requires no geometry walks and does not close or recreate its bitmap.
 touch(key,expected){
  if(!super.has(key))return false;
  const value=super.get(key);
  if(expected!==undefined&&expected!==value)return false;
  super.delete(key);super.set(key,value);
  const bitmap=this.bitmapOrder.get(key),geometry=this.geometryOrder.get(key);
  if(bitmap){this.bitmapOrder.delete(key);this.bitmapOrder.set(key,bitmap);}
  if(geometry){this.geometryOrder.delete(key);this.geometryOrder.set(key,geometry);}
  return true;
 }
 trim(pinned,baseline,keep,bitmapBudget,geometryBudget=RAILWAY_GEOMETRY_READY_BUDGET){
  if(this.bitmapBytes>bitmapBudget)for(const key of this.bitmapOrder.keys()){
   if(key===keep||pinned.has(key)||baseline.has(key))continue;
   const value=super.get(key);(value?.ground||value)?.close?.();this.delete(key);
   if(this.bitmapBytes<=bitmapBudget)break;
  }
  if(this.geometryBytes>geometryBudget)for(const key of this.geometryOrder.keys()){
   if(key===keep||pinned.has(key)||baseline.has(key))continue;
   const value=super.get(key);(value?.ground||value)?.close?.();this.delete(key);
   if(this.geometryBytes<=geometryBudget)break;
  }
 }
}
