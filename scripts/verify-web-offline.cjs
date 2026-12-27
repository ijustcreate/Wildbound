// End-to-end offline test with a real packaged Wildbound game over localhost.
const {app,BrowserWindow}=require('electron'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {generateOfflineRelease,addOfflineSettings,alphaShell,alphaManifest}=require('./offline-release.cjs');
const root=path.resolve(__dirname,'..'),source=path.resolve(process.argv[2]||'');
if(!fs.existsSync(path.join(source,'web-build.json')))throw Error('Supply a production web build');
const output=path.join(root,'test-output','web-offline-'+Date.now());fs.mkdirSync(output,{recursive:true});
const fixture=path.join(output,'release-fixture');fs.cpSync(source,fixture,{recursive:true});
const first='alphav0.900',second='alphav0.901',third='alphav0.902',version0=JSON.parse(fs.readFileSync(path.join(source,'web-build.json'))).version;
const index0=fs.readFileSync(path.join(fixture,'index.html'),'utf8').replaceAll(version0,first);
const index1=index0.includes('id="web-offline"')?index0:addOfflineSettings(index0);
fs.writeFileSync(path.join(fixture,'index.html'),index1);
fs.copyFileSync(path.join(root,'src/web-offline.mjs'),path.join(fixture,'src/web-offline.mjs'));
fs.copyFileSync(path.join(root,'src/offline-worker.js'),path.join(fixture,'src/offline-worker.js'));
const baseInfo=JSON.parse(fs.readFileSync(path.join(fixture,'web-build.json')));
fs.writeFileSync(path.join(fixture,'web-build.json'),JSON.stringify({...baseInfo,version:first,path:'releases/'+first+'/'}));
generateOfflineRelease(fixture,first);
const m1=JSON.parse(fs.readFileSync(path.join(fixture,'offline-files.json')));
const webmanifest=JSON.parse(fs.readFileSync(path.join(fixture,'wildbound.webmanifest')));
const digest=buffer=>crypto.createHash('sha256').update(buffer).digest('hex');
function variant(version){
  const index=index1.replaceAll(first,version);
  const overrides=new Map([
    ['index.html',Buffer.from(index)],
    ['offline-shell.html',Buffer.from(alphaShell(index,version))],
    ['offline.webmanifest',Buffer.from(JSON.stringify(alphaManifest(webmanifest,version),null,2)+'\n')],
    ['web-build.json',Buffer.from(JSON.stringify({...baseInfo,version,path:'releases/'+version+'/'}))]
  ]);
  const files=m1.files.map(file=>overrides.has(file.path)?{path:file.path,bytes:overrides.get(file.path).length,sha256:digest(overrides.get(file.path))}:file);
  const m={schema:1,version,files,bytes:files.reduce((sum,f)=>sum+f.bytes,0)};
  overrides.set('offline-files.json',Buffer.from(JSON.stringify(m)+'\n'));
  return overrides;
}
const variants={[second]:variant(second),[third]:variant(third)};
app.disableHardwareAcceleration();
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-offline-qa-')));
const mime={'.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav','.woff2':'font/woff2','.woff':'font/woff'};
let latest=first,networkDown=false,poison=null,slow=null,counting=false,transfer={bytes:0,files:0},notFound=[];
const prefix='/Wildbound/';
function dataFor(version,relative){const alt=variants[version]?.get(relative);if(alt)return alt;const file=path.resolve(fixture,relative);if(!file.startsWith(fixture+path.sep))return null;try{return fs.readFileSync(file)}catch{return null}}
const server=http.createServer((req,res)=>{
  if(networkDown){req.socket.destroy();return;}
  let relative=decodeURIComponent(new URL(req.url,'http://localhost').pathname.slice(prefix.length)),version=latest;
  if(relative==='offline-worker.js'){relative='src/offline-worker.js';version=first;}
  else if(relative==='alpha/'||relative==='alpha/index.html')relative='offline-shell.html';
  else if(relative==='alpha/wildbound.webmanifest')relative='offline.webmanifest';
  else if(relative==='alpha/web-build.json')relative='web-build.json';
  else if(relative.startsWith('releases/')){const parts=relative.split('/');version=parts[1];relative=parts.slice(2).join('/')||'index.html';}
  else{res.writeHead(404);res.end();return;}
  if(poison===version&&relative==='index.html'){res.writeHead(503);res.end('Intentional interruption');return;}
  const data=dataFor(version,relative);
  if(!data){notFound.push(version+':'+relative);res.writeHead(404);res.end();return;}
  const send=()=>{if(counting&&req.url.includes('/releases/')){transfer.bytes+=data.length;transfer.files++;}res.writeHead(200,{'Content-Type':mime[path.extname(relative)]||'application/octet-stream','Content-Length':data.length,'Cache-Control':'no-cache'});res.end(data);};
  if(slow===version&&relative==='index.html')setTimeout(send,6000);else send();
});
const report={checks:[],errors:[],source,bytes:m1.bytes,files:m1.files.length,transfer:null};
app.whenReady().then(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port+prefix;
 const w=new BrowserWindow({show:false,width:390,height:844,useContentSize:true,webPreferences:{offscreen:true,nodeIntegration:false,contextIsolation:true,backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 w.webContents.on('console-message',e=>{if(e.level==='error')report.errors.push(e.message)});
 const run=code=>w.webContents.executeJavaScript(code),wait=ms=>new Promise(r=>setTimeout(r,ms));
 const checks=report.checks;
 async function until(expr,ms=60000){const end=Date.now()+ms;while(Date.now()<end){if(await run(expr).catch(()=>false))return;await wait(200);}throw Error('Timed out: '+expr+'; state '+await run("document.querySelector('[data-offline-status]')?.textContent").catch(()=>''));}
 function check(ok,name){assert.ok(ok,name);checks.push(name);console.log(name);}
 async function boot(version) {
   await w.loadURL(base+'alpha/?tools=1&qa='+Date.now());await until("!!window.wildboundBoot",45000);
   await run("window.wildboundBoot.ready");
   await until("document.getElementById('loading')?.classList.contains('done')",70000);
   check(await run(`document.title.includes('${version}')&&!window.desktop&&!window.wildboundBoot.error`),'Actual game boots '+version);
 }
 async function settings() {
   await run("document.getElementById('settings-button').click(); document.getElementById('camp-tab-interface').click()");
   await until("document.querySelector('#settings-dialog').open&&!document.querySelector('#settings-interface').hidden");
   await until("!!navigator.serviceWorker.controller",30000);
 }
 const summary="document.querySelector('[data-offline-summary]').textContent", status="document.querySelector('[data-offline-status]').textContent",btn="document.querySelector('[data-offline-download]')";
 async function snap(name){fs.writeFileSync(path.join(output,name+'.png'),(await w.webContents.capturePage()).toPNG());}
 const goOffline=()=>{networkDown=true;w.webContents.session.enableNetworkEmulation({offline:true});};
 const goOnline=()=>{networkDown=false;w.webContents.session.disableNetworkEmulation();};
 const deadline=setTimeout(()=>{console.error('Offline test deadline',JSON.stringify(report));app.exit(2);},900000);
 try {
   await boot(first);await settings();
   await until('!'+btn+'.disabled&&'+summary+'.includes("Full package")',60000);
   check((await run(summary)).includes('Not downloaded.'),'Interface Settings shows opt-in full package size before download');
   check(await run("document.querySelector('[data-offline-download]').closest('[data-settings-panel]').dataset.settingsPanel==='interface'"),'Offline option lives in Interface Settings navigation');
   await snap('01-offline-settings');
   await run("localStorage.setItem('offline-qa-sentinel','character-progress')");counting=true;transfer={bytes:0,files:0};
   await run(btn+'.click()');
   await until(summary+'.includes("Downloaded: '+first+'")&&'+btn+'.disabled',480000);
   counting=false;check((await run(summary)).includes('ready for offline play'),'Full immutable bundle finishes before ready status');
   report.firstTransfer=transfer;
   await goOffline();await boot(first);
   check(await run("localStorage.getItem('offline-qa-sentinel')==='character-progress'"),'Character storage namespace survives offline launch');
   const book=m1.files.find(f=>f.path.includes('portable-library')&&f.path.endsWith('.json'));
   const assetChecks=await run(`(async()=>{const urls=['./authored/rigs.json','./src/railway-stream-worker.mjs',${JSON.stringify('./'+book?.path)}];return Promise.all(urls.map(async u=>{const r=await fetch(u);return r.ok&&(await r.arrayBuffer()).byteLength>0}));})()`);
   check(assetChecks.every(Boolean),'Offline rigs, worker and book page assets load without network');
   await settings();await until(summary+'.includes("Downloaded: '+first+'")');
   await snap('02-offline-ready');
   latest=second;poison=second;goOnline();
   await boot(first);
   check(await run('(async()=>{const r=await fetch(location.origin+"/Wildbound/alpha/web-build.json",{cache:"no-store"});return (await r.json()).version})()')===second,'Online install launches last completed shell while metadata discovers the newer release');
   await settings();
   await until(summary+'.includes("Newer version '+second+'")&&!'+btn+'.disabled');
   check((await run(summary)).includes('new data'),'Newer version detected on settings reopen; matching bytes reused');
   await run(btn+'.click()');await until(status+'.includes("completed download was kept")',180000);
   check((await run(summary)).includes('Downloaded: '+first),'Interrupted update preserves first verified offline version');
   goOffline();await boot(first);
   goOnline();poison=null;await settings();await until(summary+'.includes("Newer version '+second+'")&&!'+btn+'.disabled',45000);
   transfer={bytes:0,files:0};counting=true;await run(btn+'.click()');await until(summary+'.includes("Downloaded: '+second+'")&&'+btn+'.disabled',480000);counting=false;
   report.transfer=transfer;check(transfer.bytes<m1.bytes*0.05,'Offline update transfers less than 5% of unchanged full build bytes');
   await snap('03-offline-update-complete');
   // The old running page must still be able to read its own exact-version
   // asset after the update completes, before the safe new-version reload.
   goOffline();
   const previousAsset=await run('(async()=>{const r=await fetch(new URL(\'./authored/rigs.json\',document.baseURI));return r.ok&&(await r.arrayBuffer()).byteLength>0&&document.baseURI.includes(\''+first+'\');})()');
   check(previousAsset,'Older live session keeps its exact release assets while offline before reload');
   await boot(second);check(await run("localStorage.getItem('offline-qa-sentinel')==='character-progress'"),'Updated offline launch retains character storage');
   latest=third;slow=third;goOnline();await settings();await until(summary+'.includes("Newer version '+third+'")&&!'+btn+'.disabled',45000);await run(btn+'.click()');
   await until("!document.querySelector('[data-offline-cancel]').hidden");await run("document.querySelector('[data-offline-cancel]').click()");await until(status+'.includes("cancelled")',90000);
   check((await run(summary)).includes('Downloaded: '+second),'Cancellation preserves previous verified download');
   goOffline();await boot(second);check(await run("localStorage.getItem('offline-qa-sentinel')==='character-progress'"),'Cancelled update leaves game playable and saves intact');
   console.log(JSON.stringify({output,...report,notFound}));fs.writeFileSync(path.join(output,'report.json'),JSON.stringify({...report,notFound},null,2));clearTimeout(deadline);server.close();app.exit(0);
 }catch(error){console.error(error.stack,JSON.stringify({...report,notFound: notFound.slice(0,30)}));try{await snap('failure')}catch{}fs.writeFileSync(path.join(output,'error.txt'),error.stack);fs.writeFileSync(path.join(output,'report.json'),JSON.stringify({...report,notFound},null,2));clearTimeout(deadline);server.close();app.exit(1);}
});
