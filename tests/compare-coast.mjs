import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const load=dir=>import(pathToFileURL(resolve(dir,'src/wild-lands-geography.mjs')));
const a=await load(process.argv[2]), b=await load(process.argv[3]||'.');
const points=[];
for(let y=-1;y<=20;y++)for(let x=-1;x<=40;x++)
 for(const i of [0,.01,256,511.9999])for(const j of [0,256,511.9999])points.push([x*512+i,y*512+j]);
for(let i=0;i<50000;i++)points.push([i*13.14159%17000,i*109.1731%10300]);
for(const [x,y] of points)for(const fn of ['sketchSurfaceAt','wildLandsCoastDistance','sketchUniformSurfaceTile','sketchGround','sketchSurface'])
 assert.equal(b[fn](x,y),a[fn](x,y),fn+' at '+x+','+y);
function run(mod){
 let calls=0;
 const hypot=Math.hypot;
 Math.hypot=(a,b)=>{calls++;return hypot(a,b);};
 try{for(const [x,y] of points)mod.sketchSurfaceAt(x,y);}finally{Math.hypot=hypot;}
 const times=[];
 for(let i=0;i<7;i++){
  const start=performance.now();
  for(const [x,y] of points)mod.sketchSurfaceAt(x,y);
  times.push(performance.now()-start);
 }
 return {calls,median:times.sort((a,b)=>a-b)[3]};
}
console.log({checks:points.length*5,before:run(a),after:run(b)});
