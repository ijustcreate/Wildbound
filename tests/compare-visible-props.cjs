// Muted Electron. Exercise the real stream, bitmap transfer, and the same
// worker painter for both cases. A single priority class preserves FIFO.
const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'prop-test-')));
app.commandLine.appendSwitch('mute-audio');
async function trial(busy){
 await window.wildboundBoot.ready;
 const {Game}=await import('./src/core.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs');
 const {railwayStream,stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {drawReedwatchActor,readyReedwatchCast}=await import('./src/reedwatch-art.mjs');
 const {REEDWATCH_CAST}=await import('./src/reedwatch-layout.mjs');
 if(busy&&!await readyReedwatchCast())throw Error('Missing cast');
 const screen=document.createElement('canvas').getContext('2d');
 screen.canvas.width=600;screen.canvas.height=240;
 let seed=273;
 const g=new Game(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),{deferWorld:true});
 g.onSound=g.persist=()=>{};g.addPlayer('keyboard','Walker');g.addPlayer('benchmark','Ranger');
 const result=enterWildLands(g);if(!result.ok)throw Error(result.message);
 const t=g.trainTest;stopRailwayStream(t);
 const s=railwayStream(t);
 const jobs=Array.from({length:36},(_,i)=>({size:208,height:288,half:104,above:205,scale:1,
   prop:{kind:['tree','rock','palm','leafless_tree'][i%4],procedural:true,size:58+i%19,x:0,y:0,rootY:0,seed:42+i},
   phase:0,biome:'forest',room:null}));
 const c=new OffscreenCanvas(208,288).getContext('2d',{willReadFrequently:true});
 const control=[],runs=[];
 const send=s.worker.postMessage.bind(s.worker),accept=s.worker.onmessage;
 let sent,frame=0,raf;
 function render(){
   screen.clearRect(0,0,600,240);
   for(let i=0;i<4;i++)drawReedwatchActor(screen,{...REEDWATCH_CAST[i],x:90+i*126,y:150},frame*.13);
   frame++;
   raf=requestAnimationFrame(render);
 }
 if(busy)render();
 s.worker.postMessage=j=>{sent++;send(j)};
 try{
  for(let round=-1;round<6;round++)for(let k=0;k<2;k++){
   const grouped=(round+k)%2===0;
   const keys=jobs.map((_,i)=>'prop:'+round+':'+k+':'+i);
   // These props stay in view. The fixture has no game loop to renew
   // their timestamps during cold module imports or slow machines.
   s.baseline=new Set(keys);
   sent=0;
   const ms=await new Promise((resolve,reject)=>{
    let next=0;
    const alarm=setTimeout(()=>reject(Error('Worker stalled '+JSON.stringify({round,k,next,sent,active:s.active,errors:s.errors}))),80000);
    s.worker.onerror=e=>reject(Error('Worker error '+e.message+' '+e.filename));
    s.worker.onmessage=e=>{
      if(e.data.error||e.data.key!==keys[next++])return reject(Error(e.data.error||'Order changed'));
      try{accept(e)}catch(error){reject(error);return}
      if(next<keys.length&&!s.busy)return reject(Error('Queue drained early at '+next));
      if(next===keys.length){clearTimeout(alarm);resolve(performance.now()-start)}
    };
    s.planning=true;
    const start=performance.now();
    // Priority 169 opts out of grouping. No competing work in either run.
    jobs.forEach((a,i)=>s.request('prop',keys[i],a,grouped?170:169));
    s.planning=false;s.pump();
   });
   if(sent!==(grouped?6:36)||s.busy||s.queue.size)throw Error('Unexpected dispatch count '+sent);
   for(const [i,key] of keys.entries()){
     const image=s.ready.get(key);
     if(!image||image.width!==208||image.height!==288)throw Error('Bitmap missing');
     c.clearRect(0,0,208,288);c.drawImage(image,0,0);
     const pixels=new Uint32Array(c.getImageData(0,0,208,288).data.buffer);
     if(!pixels.some(Boolean))throw Error('Blank '+key);
     if(!control[i])control[i]=pixels;
     else if(pixels.some((v,j)=>v!==control[i][j]))throw Error('Pixel difference '+key);
   }
   if(round>=0)runs.push({grouped,ms,sent});
  }
 }finally{cancelAnimationFrame(raf);stopRailwayStream(t)}
 if(busy&&frame<3)throw Error('Cast was not animating');
 return runs;
}
app.whenReady().then(async()=>{
 const v=process.argv.at(-1);
 if(v!=='source'&&!/^alphav\d+\.\d+$/.test(v))throw Error('Pass source or a numbered build');
 const dir=v==='source'?root:path.join(root,'dist',v,'Wildbound-win32-x64/resources/app');
 const w=new BrowserWindow({show:false,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 await w.loadFile(path.join(dir,'index.html'),{query:{tools:'1'}});
 const runs=await w.webContents.executeJavaScript('('+trial.toString()+')('+process.argv.includes('--cast')+')');
 for(const grouped of [false,true]){
   const rows=runs.filter(r=>r.grouped===grouped),times=rows.map(r=>r.ms).sort((a,b)=>a-b);
   console.log(v,rows[0].sent,'dispatches, exact pixels, median ms',((times[2]+times[3])/2).toFixed(2),times.map(t=>t.toFixed(1)).join(' '));
 }
 w.destroy();app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});
setTimeout(()=>app.exit(2),155000);
