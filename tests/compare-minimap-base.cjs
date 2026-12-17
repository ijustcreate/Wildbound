// Compare the real fallback painter against its uncached terrain loop,
// including all native landmarks. No changes to local profiles or packages.
const {app,BrowserWindow,net,session}=require('electron');
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const repo=path.resolve(__dirname,'..'),out=path.join(repo,'test-output');
const version=process.argv.find(s=>/^alphav\d+\.\d+$/.test(s));
const root=version?path.join(repo,'dist',version,'Wildbound-win32-x64/resources/app'):repo;
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'map-check-')));
app.commandLine.appendSwitch('mute-audio');
async function compare(){
 await window.wildboundBoot.ready;
 const {drawWildLandsMap}=await import('./src/wild-lands-art.mjs');
 const {wildLandsDesign,ensureNorthernRailStops}=await import('./src/wild-lands.mjs');
 const {buildTrainRoute}=await import('./src/train-track.mjs');
 const {wildHomesteadSource}=await import('./src/wild-homestead-layout.mjs');
 const d=wildLandsDesign(),route=buildTrainRoute(d);
 ensureNorthernRailStops({design:d,route,otherRoutes:d.routes.filter(r=>r.id!==d.activeRoute).map(r=>buildTrainRoute(d,r.id))});
 const house=structuredClone(wildHomesteadSource(d));
 const moved={...d,wildStops:[{id:'house',x:5940,y:4410},{id:'port',x:1140,y:-1800}]};
 if(house){
   house.pools=[{x:200,y:200,w:960,h:640}];
   moved.wildHomesteadSource=house;
 }
 const cases=[d,moved,{...d,wildStops:[]},{...d,width:d.width+100}];
 const frames=[],c=new OffscreenCanvas(320,306).getContext('2d',{willReadFrequently:true});
 function render(design,fast,twilight){
   globalThis.compareMapFast=fast;
   globalThis.compareMapSamples=0;
   c.clearRect(0,0,320,306);
   const start=performance.now();
   drawWildLandsMap(c,{design:{...design},streamDisabled:true},0,0,320,306,twilight);
   const pixels=new Uint32Array(c.getImageData(0,0,320,306).data.buffer);
   return {pixels,ms:performance.now()-start,samples:globalThis.compareMapSamples};
 }
 for(let i=0;i<8;i++){
   const design=cases[i%4],twilight=i>=4;
   const order=i%2?[true,false]:[false,true];
   const both=order.map(fast=>render(design,fast,twilight));
   const ref=both[order.indexOf(false)],trial=both[order.indexOf(true)];
   let diff=0,visible=0;
   for(let j=0;j<ref.pixels.length;j++){
     if(ref.pixels[j])visible++;
     if(ref.pixels[j]!==trial.pixels[j])diff++;
   }
   if(!visible||!ref.samples||i%4!==3&&trial.samples>=ref.samples||i%4===3&&trial.samples!==ref.samples)
     throw Error('Invalid test path '+JSON.stringify([i,visible,ref.samples,trial.samples]));
   frames.push({i,twilight,visible,diff,ref:ref.ms,trial:trial.ms,calls:ref.samples,remaining:trial.samples});
 }
 return frames;
}
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 const source=path.join(root,'src/wild-lands-art.mjs'),url=pathToFileURL(source).href;
 const code=fs.readFileSync(source,'utf8')
   .replace('if(!paintMinimapBase(', 'if(!globalThis.compareMapFast||!paintMinimapBase(')
   .replace('function wildMapTerrainColor(d,x,y){','function wildMapTerrainColor(d,x,y){globalThis.compareMapSamples++;');
 session.defaultSession.protocol.handle('file',req=>req.url===url?
   new Response(code,{headers:{'Content-Type':'text/javascript'}}):net.fetch(req,{bypassCustomProtocolHandlers:true}));
 await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
 const rows=await w.webContents.executeJavaScript('('+compare.toString()+')()');
 fs.writeFileSync(path.join(out,'minimap-check-'+Date.now()+'.json'),JSON.stringify(rows,null,2));
 for(const r of rows)console.log(r.i,r.visible,r.diff,'diff',r.ref.toFixed(1),'->',r.trial.toFixed(1),'ms',r.calls,'->',r.remaining);
 w.destroy();app.exit(rows.some(r=>r.diff)?1:0);
}).catch(e=>{console.error(e);app.exit(1)});
setTimeout(()=>app.exit(2),180000);
