// A terrain record can arrive before its collision index. Keep the original
// terrain key across both deliveries, even when the activation key is shorter.
export function worldUpdates(){
 const keys=new WeakMap(),pending=new Map();
 return {
  created(key,record){
   keys.set(record,key);
   pending.set(key,record);
  },
  prepared(record){
   const key=keys.get(record);
   if(key!==undefined)pending.set(key,record);
  },
  drain(){
   const worlds=[];
   for(const [key,r] of pending){
    const {seed,terrain,environment,generatedEnvironment}=r.world;
    worlds.push([key,{cx:r.cx,cy:r.cy,biome:r.biome,props:r.accepted||r.props,
     accepted:r.accepted,prepared:r.prepared,world:{seed,terrain,environment,generatedEnvironment}}]);
   }
   pending.clear();
   return worlds;
  },
 };
}
