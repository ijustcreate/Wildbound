// Electron worker startup and deterministic region/ground verification.
// Usage: electron tests/compare-terrain-workers.cjs --mute-audio alphav0.81 2
const {app,BrowserWindow}=require('electron');
const {pathToFileURL}=require('node:url'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.resolve(root,'test-output');
const [version,pairs]=process.argv.slice(2).filter(s=>!s.startsWith('--'));
if(!/^alphav\d+\.\d+$/.test(version))throw Error('Pass a numbered desktop version');
const folder=path.join(root,'dist',version,'Wildbound-win32-x64/resources/app');
const file=process.argv.includes('--packaged')?path.join(folder,'src/prepared-terrain/worker.mjs'):
 path.join(out,process.argv.includes('--split')?'terrain-split':'','terrain-'+version+'.mjs');
if(!fs.existsSync(file))throw Error('Run scripts/project/bundle-terrain.cjs first');
app.commandLine.appendSwitch('mute-audio');
app.setPath('userData',fs.mkdtempSync(path.join(out,'terrain-workers-')));
async function compare(candidate,pairs){
 await window.wildboundBoot.ready;
 const {Game}=await import('./src/core.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs');
 const {wildHomesteadSource}=await import('./src/wild-homestead-layout.mjs');
 const {stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {TWILIGHT_EDGE}=await import('./src/wildbound-twilight-edge.mjs');
 let seed=273;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const g=new Game(random,{deferWorld:true});g.onSound=g.persist=()=>{};
 g.addPlayer('keyboard','Walker');g.addPlayer('benchmark','Ranger');
 const result=enterWildLands(g);if(!result.ok)throw Error(result.message);
 const t=g.trainTest;stopRailwayStream(t);
 const home=wildHomesteadSource(t.design);
 const design=home?{...t.design,wildHomesteadSource:home}:t.design;
 let diameter=0,ends;
 for(const [x,y] of TWILIGHT_EDGE)for(const [u,v] of TWILIGHT_EDGE){
   const d=Math.hypot(x-u,y-v);
   if(y<=v&&d>diameter){
     diameter=d;ends=[[x+20,y+20],[u+Math.sign(x-u)*20,v+Math.sign(y-v)*20]];
   }
 }
 const locations=[...ends,[13697,2552],[5126,5639]];
 const jobs=locations.map(([x,y],i)=>({key:'cell'+i,kind:'region',args:{cx:Math.floor(x/1600),cy:Math.floor(y/1600),room:null}}));
 for(const [x,y] of locations)jobs.push({key:'water'+x,kind:'water',
  args:{x:Math.floor(x/512)*512,y:Math.floor(y/512)*512,room:null}});
 for(const [x,y] of locations.slice(2))jobs.push({key:'floor'+x,kind:'floor',args:{size:256,x:Math.floor(x/256)*256,y:Math.floor(y/256)*256,room:null,span:256,seed:42}});
 async function hash(data){
   const buf=await crypto.subtle.digest('SHA-256',data);
   return Array.from(new Uint8Array(buf),v=>v.toString(16).padStart(2,'0')).join('');
 }
 const runs=[];
 for(let pair=0;pair<pairs;pair++)for(const bundle of pair%2?[true,false]:[false,true]){
   const workerUrl=bundle?candidate:new URL('./src/railway-stream-worker.mjs',location.href);
   const start=performance.now(),w=new Worker(workerUrl,{type:'module'});
   const rows=[];
   try{
     w.postMessage({kind:'init',design});
     for(const j of jobs){
       const then=rows.length?performance.now():start;
       const reply=await new Promise((resolve,reject)=>{
         const timeout=setTimeout(()=>reject(Error('timeout '+j.key)),90000);
         w.onerror=e=>{clearTimeout(timeout);reject(Error(e.message+' '+e.filename+':'+e.lineno))};
         w.onmessage=({data})=>{clearTimeout(timeout);if(data.error)reject(Error(data.error));else resolve(data)};
         w.postMessage(j);
       });
       const ms=performance.now()-then;
       if(reply.key!==j.key)throw Error('Unexpected result '+reply.key);
       if(j.kind==='water'&&reply.value?.tiles?.length!==256)throw Error('Incomplete water block');
       const {bitmap,...rest}=reply;
       const row={key:reply.key,ms,worlds:reply.worlds?.length||0};
       if(bitmap){
         const c=new OffscreenCanvas(bitmap.width,bitmap.height).getContext('2d');
         c.drawImage(bitmap,0,0);
         const image=c.getImageData(0,0,bitmap.width,bitmap.height);
         bitmap.close();
         if(!image.data.some(Boolean))throw Error('Blank tile');
         row.image=await hash(image.data);
       }
       row.metadata=await hash(new TextEncoder().encode(JSON.stringify(rest,(_,v)=>
         v instanceof Map?[...v]:v instanceof Set?[...v]:ArrayBuffer.isView(v)?Array.from(v):v)));
       rows.push(row);
     }
   }finally{w.terminate()}
   if(!rows.some(r=>r.worlds)||rows.filter(r=>r.image).length!==2)throw Error('Incomplete results');
   runs.push({pair,bundle,rows});
 }
 return runs;
}
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 await win.loadFile(path.join(folder,'index.html'),{query:{tools:'1'}});
 const runs=await win.webContents.executeJavaScript('('+compare.toString()+')('+JSON.stringify(pathToFileURL(file).href)+','+(Number(pairs)||2)+')');
 const output=path.join(out,'terrain-compare-'+Date.now()+'.json');
 fs.writeFileSync(output,JSON.stringify({version,file:path.relative(out,file),runs},null,2));console.log(output);
 let mismatch=false;
 for(const {pair,bundle,rows} of runs){
   const diff=rows.filter((r,i)=>r.image!==runs[0].rows[i].image||r.metadata!==runs[0].rows[i].metadata);
   console.log(pair,bundle?'bundled':'original',rows.map(v=>v.ms.toFixed(1)).join(' '),'ms, mismatches:',diff.map(v=>v.key));
   mismatch||=diff.length>0;
 }
 win.destroy();app.exit(mismatch?1:0);
}).catch(e=>{console.error(e);app.exit(1)});
setTimeout(()=>app.exit(2),360000);
