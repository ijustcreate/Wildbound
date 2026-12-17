// Isolate sampling and tile writes from Electron scheduling and GPU copies.
// Compare actual RGBA rows (including holes) before timing either version.
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const versions=process.argv.slice(2);
if(versions.length<2)throw Error('Pass a control and candidate, e.g. alphav0.96 source');
const painters=await Promise.all(versions.map(async v=>{
  if(v!=='source'&&!/^alphav\d+\.\d+$/.test(v))throw Error('Expected a desktop version or source');
  const base=v==='source'?'':'dist/'+v+'/Wildbound-win32-x64/resources/app/';
  return (await import('../../'+base+'src/explorer-turnaround-art.mjs')).drawTurnaroundLeg;
}));
const cloth={light:'#ace3ca',body:'#648975',shadow:'#38274a',deep:'#263349'};
let hash,writes;
const tile={
  createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),
  putImageData(image,x,y,sx,sy,w,h){
    writes++;
    if(!hash)return;
    hash.update(JSON.stringify([x,y,sx,sy,w,h]));
    const stride=image.width*4;
    for(let i=0;i<h;i++)hash.update(image.data.subarray(i*stride,i*stride+4*w));
  }
};
globalThis.document={createElement:()=>({getContext:()=>tile})};
const ctx={save(){},restore(){},drawImage(canvas,...args){if(hash)hash.update(JSON.stringify(args));}};
const poses=Array.from({length:1024},(_,i)=>{
  const a=(i%32)*Math.PI/16,b=(i>>5)*Math.PI/16;
  const x=.25+Math.sin(b),y=-.25+Math.cos(a);
  const p={pelvis:{x:0},hipR:{depth:0},hipL:{x:x+8*Math.sin(a),y:y-8*Math.cos(a),depth:i%3-1},
    kneeL:{x,y},footL:{x:x-6*Math.sin(b),y:y+6*Math.cos(b)}};
  return {p,opts:{cloth,tailored:true,facing:i%8,legWidth:[.85,1,1.15][i%3]},kit:i%15,unlined:i%7!==0};
});
function batch(paint){
  writes=0;
  const start=performance.now();
  for(const {p,opts,kit,unlined} of poses){
    ctx.__kit=kit;ctx.__unlined=unlined;
    paint(ctx,p,'L',opts);
  }
  const ms=performance.now()-start;
  assert.equal(writes,poses.length);
  return ms;
}
let expected;
for(const paint of painters){
  hash=createHash('sha256');batch(paint);
  const digest=hash.digest('hex');hash=null;
  expected??=digest;assert.equal(digest,expected);
}
const series=painters.map(()=>[]);
for(let i=0;i<14;i++)for(let j=0;j<painters.length;j++){
  const k=(i+j)%painters.length;
  const time=batch(painters[k]);
  if(i>=2)series[k].push(time);
}
console.log(poses.length,'tiles, matching RGBA and placement',expected);
for(const [i,row] of series.entries()){
  const t=[...row].sort((a,b)=>a-b);
  console.log(versions[i],'median ms',((t[5]+t[6])/2).toFixed(2),'times',row.map(v=>v.toFixed(1)).join(' '));
}
