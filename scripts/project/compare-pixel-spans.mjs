// Compare exact drawing commands, including repeated strokes on translucent
// pixels. The timing below measures only the geometry and command generation.
import assert from 'node:assert/strict';
const [control='alphav0.95',candidate='alphav0.96']=process.argv.slice(2);
const variants=[];
for(const v of [control,candidate]){
 const base=v==='source'?'../../':'../../dist/'+v+'/Wildbound-win32-x64/resources/app/';
 variants.push({v,...await import(base+'src/pixel-shapes.mjs'),times:[]});
}
let state=273;
const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
const polygons=[];
for(let i=0;i<4096;i++){
 const n=3+i%8,x=i-2048,y=Math.round((rand()-.5)*2000);
 const points=[];
 for(let j=0;j<n;j++){
  const angle=j*Math.PI*2/n,r=3+rand()*20;
  const p={x:x+Math.cos(angle)*r,y:y+Math.sin(angle)*r};
  if(i%2)p.y=Math.round(p.y*2)/2;
  if(i%3)p.x=Math.round(p.x*2)/2;
  points.push(p);
 }
 if(i%5===0)points.push(points[0]);
 if(i%7===0)points.reverse();
 polygons.push(points);
}
const checks=[];
function draw(m,c,lines){
 for(const p of polygons){
  m.pixelPolygon(c,p,'#22334480');
  if(lines)m.pixelLine(c,p[0],p.at(-1),'#22557779',p.length%4+1);
 }
}
draw(variants[0],{fillRect(...args){checks.push(args);}},true);
let next=0;
draw(variants[1],{fillRect(...args){assert.deepEqual(args,checks[next++]);}},true);
assert.equal(next,checks.length);
console.log('Matching fillRect calls',next);
let area=0;
const pen={fillRect(x,y,w,h){area+=w*h;}};
for(let i=-2;i<13;i++){
 for(const m of variants){
  const start=performance.now();draw(m,pen,false);
  if(i>=0)m.times.push(performance.now()-start);
 }
 variants.reverse();
}
assert.ok(area>0);
for(const m of variants)console.log(m.v,'median ms for 4096 polygons',m.times.sort((a,b)=>a-b)[6].toFixed(2));
