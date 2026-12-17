// Compile only the stock reference. Authored rigs and local edits still go
// through the runtime migration and validation paths in the renderer.
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

function encodeStockRig(rig){
  // Joint coordinates contain signed zeros. atan2 can distinguish +0 and -0.
  // Reject graph shapes whose semantics would change in a JSON tree.
  const seen=new WeakSet(),marker='__wildbound_negative_zero__';
  const source=JSON.stringify(rig,(_,v)=>{
    if(Object.is(v,-0))return marker;
    if(v===marker)throw Error('Reserved stock rig value');
    if(v&&typeof v==='object'){
      if(seen.has(v))throw Error('Shared object in stock rig');
      seen.add(v);
    }
    return v;
  }).replaceAll(JSON.stringify(marker),'-0');
  assert.deepEqual(JSON.parse(source),rig);
  return source;
}

async function prepareStockRig(folder){
  const entry=path.join(folder,'src','player-motion.mjs');
  const code=fs.readFileSync(entry,'utf8');
  const start=code.indexOf('function stockNativePlayerMotion(){');
  const end=code.indexOf('export function defaultNativePlayerMotion(){',start);
  if(start<0||end<0)throw Error('Unknown player stock builder');
  const {defaultNativePlayerMotion}=await import(pathToFileURL(entry).href);
  const data=encodeStockRig(defaultNativePlayerMotion());
  // Keep the literal out of the hot player renderer. Parse once on demand.
  const stock=path.join(folder,'src','prepared-stock-rig.mjs');
  fs.writeFileSync(stock,'export default function readStock(){return JSON.parse('+JSON.stringify(data)+');}\n',{flag:'wx'});
  const compiled=await import(pathToFileURL(stock).href);
  assert.deepEqual(compiled.default(),JSON.parse(data));
  const builder="import readStock from './prepared-stock-rig.mjs';\n"+
    'function stockNativePlayerMotion(){return stockTemplate??=readStock();}\n';
  fs.writeFileSync(entry,code.slice(0,start)+builder+code.slice(end));
  console.log('Verified stock rig, '+Buffer.byteLength(data)+' bytes');
}
module.exports={prepareStockRig,encodeStockRig};
