// Offline cache-pressure replay. No worker, timers, game profile or GPU required.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {indexPatches} from '../../src/rendering/grass/batches.mjs';

async function replay(root) {
  const mod = await import(pathToFileURL(resolve(root,'src/railway-stream.mjs')));
  const previous = globalThis.Worker;
  globalThis.Worker = class {postMessage(){} terminate(){}};
  const t = {design:{width:16000,height:9600,wildLands:true},viewZoom:1.35};
  try {
    const s = mod.railwayStream(t);
    t.preparing = false;
    const visible = [512,8192].map(x=>{
      mod.prepareRailwayView(t,{left:x,top:512,right:x+400,bottom:912},[],x);
      return 'water:surface:'+x+':512';
    });
    const reply = (key,mb)=>s.worker.onmessage({data:{key,value:{data:{byteLength:mb*1024*1024}}}});
    for (const key of visible) reply(key,1);
    reply('forecast',60);
    reply('recent',60);
    s.request('floor','forecast',{prefetch:true});
    reply('incoming',8);
    console.log(root,{visibleWater:visible.filter(k=>s.ready.has(k)).length,
      recent:s.ready.has('recent'), forecast:s.ready.has('forecast'),MiB:s.readyBytes/1048576});
  } finally {
    mod.stopRailwayStream(t);
    if (previous === undefined) delete globalThis.Worker;
    else globalThis.Worker = previous;
  }
}
for (const root of [...process.argv.slice(2),'.']) await replay(root);

const patches = Array.from({length:512},(_,i)=>({x:i*197%2048,y:i*991%1536}));
const cells = Array.from({length:48},(_,i)=>[i%8,Math.floor(i/8)]);
let cache;
function trial(indexed) {
  let matches = 0;
  const start = performance.now();
  for (let n=0;n<300;n++) {
    if (indexed) cache = indexPatches(patches,cache);
    for (const [x,y] of cells) {
      const local = indexed ? cache.cells.get(x+','+y) :
        patches.filter(p=>Math.abs(p.x-x*256-128)<180 && Math.abs((p.rootY??p.y)-y*256-128)<160);
      matches += local?.length || 0;
    }
  }
  return {ms:performance.now()-start,matches};
}
const results = [[],[]];
for (let round=0;round<9;round++) {
  const first = round%2, a = trial(first), b = trial(1-first);
  if (a.matches!==b.matches) throw Error('Membership changed');
  if (round<2) continue;
  results[first].push(a.ms);
  results[1-first].push(b.ms);
}
const [filter,indexed] = results.map(a=>a.sort((a,b)=>a-b)[3].toFixed(2));
console.log('512 unchanged patches, 48 cells, 300 iterations, median ms',{filter,indexed});
