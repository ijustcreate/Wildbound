// Alternate identical worker inputs. Include all runs and exact normal data.
import assert from 'node:assert/strict';
const [base='alphav0.94',trial='source',count='5']=process.argv.slice(2);
const groups=[[13312,2048],[5120,5632],[3072,-2560],[15360,5120],[8192,6656],[5632,8192]];
const variants=[];
for(const version of [base,trial]){
 const root=version==='source'?'../../src/':'../../dist/'+version+'/Wildbound-win32-x64/resources/app/src/';
 const {wildLandsDesign}=await import(root+'wild-lands.mjs');
 const {nativeWildBiome}=await import(root+'wild-native-biomes.mjs');
 const {nativeWaterRuns,nativeWaterBlock}=await import(root+'wild-lands-art.mjs');
 const {WILD_LANDS_STOPS}=await import(root+'wild-lands-world.mjs');
 const {buildTrainRoute,nearestTrainTrack}=await import(root+'train-track.mjs');
 const d=wildLandsDesign(),route=buildTrainRoute(d);
 d.wildStops=WILD_LANDS_STOPS.map(s=>({...s,...nearestTrainTrack(route,s.x,s.y)}));
 const water=()=>groups.flatMap(([l,t])=>{
  if(nativeWaterBlock)return nativeWaterBlock(d,l,t);
  const tiles=[];
  for(let y=t;y<t+512;y+=32)for(let x=l;x<l+512;x+=32)tiles.push(nativeWaterRuns(d,x,y));
  return tiles;
 });
 const biome=()=>{
  const cells=[];
  for(const [l,t] of groups)for(let j=0;j<4;j++)
   for(let y=t+16;y<t+784;y+=32)for(let x=l+16;x<l+1040;x+=32)cells.push(nativeWildBiome(d,x,y));
  return cells;
 };
 variants.push({version,water,biome});
}
for(const task of ['water','biome']){
 const times=new Map(variants.map(v=>[v.version,[]]));
 const expected=variants[0][task]();
 for(let k=-1;k<Number(count);k++){
  for(const v of variants){
   const start=performance.now(),out=v[task](),ms=performance.now()-start;
   assert.deepEqual(out,expected);
   if(k>=0)times.get(v.version).push(+ms.toFixed(2));
  }
  variants.reverse();
 }
 for(const [version,list] of times)
  console.log(task,version,expected.length,list,'median',list.slice().sort((a,b)=>a-b)[list.length>>1]);
}
