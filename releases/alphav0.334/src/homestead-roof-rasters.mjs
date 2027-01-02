// Native static raster assets baked by the original browser roof painter.
// Only exact geometry/palette cache keys match. Edited houses retain procedural path.
// Image decoding is asynchronous and no worker/GPU bitmap crosses threads.
const BAKED={"[{\"x\":7864,\"y\":6672,\"w\":672,\"h\":672},[[[7868,6676],[8532,6676]],[[8532,6676],[8532,7340]],[[7868,7340],[8532,7340]],[[7868,6676],[7868,7340]]],null]":["slate-main-single.png",672,672],"[{\"x\":7704,\"y\":7312,\"w\":272,\"h\":272},[[[7708,7316],[7972,7316]],[[7972,7316],[7972,7580]],[[7708,7580],[7972,7580]],[[7708,7316],[7708,7580]]],null]":["slate-garage-single.png",272,272],"[{\"x\":7704,\"y\":7312,\"w\":272,\"h\":272},[[[7708,7316],[7868,7316]],[[7972,7340],[7972,7580]],[[7708,7580],[7972,7580]],[[7708,7316],[7708,7580]]],null]":["slate-garage-both.png",272,272],"[{\"x\":7864,\"y\":6672,\"w\":672,\"h\":672},[[[7868,6676],[8532,6676]],[[8532,6676],[8532,7340]],[[7972,7340],[8532,7340]],[[7868,6676],[7868,7316]]],null]":["slate-main-both.png",672,672],"[{\"x\":7864,\"y\":6672,\"w\":672,\"h\":672},[[[7868,6676],[8532,6676]],[[8532,6676],[8532,7340]],[[7868,7340],[8532,7340]],[[7868,6676],[7868,7340]]],[\"#40242b\",\"#75372b\",\"#a45235\",\"#d1834c\"]]":["western-main-single.png",672,672],"[{\"x\":7704,\"y\":7312,\"w\":272,\"h\":272},[[[7708,7316],[7972,7316]],[[7972,7316],[7972,7580]],[[7708,7580],[7972,7580]],[[7708,7316],[7708,7580]]],[\"#40242b\",\"#75372b\",\"#a45235\",\"#d1834c\"]]":["western-garage-single.png",272,272],"[{\"x\":7704,\"y\":7312,\"w\":272,\"h\":272},[[[7708,7316],[7868,7316]],[[7972,7340],[7972,7580]],[[7708,7580],[7972,7580]],[[7708,7316],[7708,7580]]],[\"#40242b\",\"#75372b\",\"#a45235\",\"#d1834c\"]]":["western-garage-both.png",272,272],"[{\"x\":7864,\"y\":6672,\"w\":672,\"h\":672},[[[7868,6676],[8532,6676]],[[8532,6676],[8532,7340]],[[7972,7340],[8532,7340]],[[7868,6676],[7868,7316]]],[\"#40242b\",\"#75372b\",\"#a45235\",\"#d1834c\"]]":["western-main-both.png",672,672]};
const prepared=new Map(),ready=new Map(),startedPalettes=new Set();
function prepare(key){
 const entry=BAKED[key];
 if(!entry||prepared.has(key)||typeof Image==='undefined')return;
 const [name,w,h]=entry,image=new Image();prepared.set(key,image);
 image.decoding='async';image.src=new URL('../assets/homestead-roofs/'+name,import.meta.url).href;
 const finish=()=>{if(image.naturalWidth===w&&image.naturalHeight===h)ready.set(key,image);};
 if(typeof image.decode==='function')image.decode().then(finish,()=>{});else if(image.complete)finish();else image.onload=finish;
}
export function prefetchHomesteadRoofRasters(house){
 if(typeof Image==='undefined'||startedPalettes.size===2||house?.id!=='homestead'||house.floors?.length!==2)return;
 const a=house.floors.find(f=>f.x===7880&&f.y===6730&&f.w===640&&f.h===640);
 const b=house.floors.find(f=>f.x===7720&&f.y===7370&&f.w===240&&f.h===240);
 if(!a||!b)return;
 const western=JSON.stringify(['#40242b','#75372b','#a45235','#d1834c']);
 let palette;if(!a.roofColors&&!b.roofColors)palette='slate';else if(JSON.stringify(a.roofColors)===western&&JSON.stringify(b.roofColors)===western)palette='western';else return;
 if(startedPalettes.has(palette))return;startedPalettes.add(palette);
 for(const [key,entry] of Object.entries(BAKED))if(entry[0].startsWith(palette+'-'))prepare(key);
}
export function bakedHomesteadRoof(key){return ready.get(key)||null;}
export function bakedHomesteadRoofStats(){return {pending:prepared.size-ready.size,ready:ready.size,total:Object.keys(BAKED).length};}
