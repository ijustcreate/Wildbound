// node scripts/compare-render-performance.cjs <control app> <candidate app> <label>
const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 // Keep railway surfaces in separate Electron processes. Two complete
 // renderer worlds can otherwise accumulate across transitions.
 const selected=env.WILDBOUND_AUDIT_SCENES?.split(',')??['forest-close','forest-rain','house-combat','shadow','caverns','tv-arena','train-interior','railway-split'];
 const groups=[selected.filter(id=>!['train-interior','railway-split'].includes(id)),...selected.filter(id=>['train-interior','railway-split'].includes(id)).map(id=>[id])].filter(group=>group.length);
 const [before,after,label]=process.argv.slice(2);
 if(!label)throw Error('Expected control directory, candidate directory and output label');
 const report={before,after,muted:true,errors:[],rows:[]};
 for(const group of groups){
  const name=groups.length===1?label:path.join(label,group[0]);
  const result=require('node:child_process').spawnSync(require('electron'),[__filename,before,after,name,'--mute-audio'],{
   env:{...env,WILDBOUND_AUDIT_SCENES:group.join(',')},stdio:'inherit',timeout:1200000
  });
  if(result.status!==0)process.exit(result.status??1);
  const dir=path.join(root,'test-output/performance-audit');
  const sub=JSON.parse(fs.readFileSync(path.join(dir,name,'report.json')));
  report.rows.push(...sub.rows);report.errors.push(...sub.errors);report.muted&&=sub.muted;
  if(groups.length>1)fs.writeFileSync(path.join(dir,label,'report.json'),JSON.stringify(report,null,2));
 }
 process.exit(0);
}
const {app,BrowserWindow,nativeImage}=require('electron');
const [before,after,label]=process.argv.slice(2);
const dir=path.join(root,'test-output/performance-audit',label);
fs.mkdirSync(dir,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(dir,'profile-')));
app.commandLine.appendSwitch('mute-audio');
const errors=[],rows=[],windows=[];
const run=(w,code)=>w.webContents.executeJavaScript(code);
function stats(samples){
 return ['update','draw','loop'].map((stage,k)=>{
  const a=samples.map(s=>s[k]).sort((a,b)=>a-b),n=a.length;
  return {stage,median:(a[n/2]+a[n/2-1])/2,mean:a.reduce((a,b)=>a+b,0)/n,p95:a[Math.ceil(n*.95)-1],max:a[n-1]};
 });
}
app.whenReady().then(async()=>{
  for(const source of [before,after]){
   const w=new BrowserWindow({show:false,width:1440,height:940,webPreferences:{backgroundThrottling:false,partition:'audit'+windows.length}});
   w.webContents.setAudioMuted(true);
   w.webContents.on('render-process-gone',(_,details)=>{console.error('Renderer exited',details);app.exit(1);});
   w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
   await w.loadFile(path.resolve(source,'index.html'));
   await run(w,'wildboundBoot.ready');
   await run(w,"import('./scripts/performance-audit-scenes.mjs').then(async m=>{window.audit=await m.createAudit({cpu:true,paired:true});return true})");
   windows.push(w);
  }
 const scenes=await run(windows[0],'audit.catalog');
 for(const {id} of scenes){
  if(process.env.WILDBOUND_AUDIT_SCENES&&!process.env.WILDBOUND_AUDIT_SCENES.split(',').includes(id))continue;
  console.log('Preparing',id);
  const samples=[[],[]],snapshots=[];
  for(const w of windows)await run(w,'audit.prepare('+JSON.stringify(id)+')');
  for(let block=0;block<12;block++){
   for(const i of block%2?[1,0]:[0,1])samples[i].push(...await run(windows[i],'audit.sample(5)'));
  }
  async function compareFrames(settle){
   const pixels=[];
   for(const w of windows){
    const {image,...snapshot}=await run(w,'audit.snapshot('+settle+')');
    const frame=nativeImage.createFromDataURL(image);
    fs.writeFileSync(path.join(dir,id+(settle?'-settled':'')+'-'+pixels.length+'.png'),frame.toPNG());
    pixels.push(frame.toBitmap());if(!settle)snapshots.push(snapshot);
   }
   if(!pixels[0].length||pixels[0].length!==pixels[1].length)throw Error('Mismatched frame sizes');
   let different=0;
   for(let i=0;i<pixels[0].length;i+=4)if(pixels[0].readUInt32LE(i)!==pixels[1].readUInt32LE(i))different++;
   return different;
  }
  const different=await compareFrames(false);
  const settled=different?await compareFrames(true):0;
  const row={id,different,settled,matchingState:JSON.stringify(snapshots[0])===JSON.stringify(snapshots[1]),snapshots,stats:samples.map(stats),samples};
  rows.push(row);console.log(id,different,settled,row.matchingState,row.stats.map(a=>a[1].median));
  fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify({before,after,muted:windows.every(w=>w.webContents.isAudioMuted()),errors,rows},null,2));
 }
 for(const w of windows)await run(w,'audit.dispose()');
 app.exit(errors.length?1:0);
}).catch(e=>{console.error(e,errors);app.exit(1);});
