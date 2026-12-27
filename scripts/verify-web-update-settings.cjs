const {app,BrowserWindow}=require('electron'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),http=require('node:http');
const {addOfflineSettings}=require('./offline-release.cjs');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_UPDATE_TEST_BUILD?path.resolve(process.env.WILDBOUND_UPDATE_TEST_BUILD):root;
const manifestBase=process.argv[2];
if(!manifestBase)throw Error('Supply a numbered web build directory containing offline-files.json');
const releaseManifest=JSON.parse(fs.readFileSync(path.join(manifestBase,'offline-files.json'),'utf8'));
const first='alphav0.900',next='alphav0.901',prefix='/Wildbound/';
let latest=first;
const versionedHtml=base!==root;
const input=fs.readFileSync(path.join(base,'index.html'),'utf8');
function html(version){
  if(versionedHtml)return input.replaceAll(releaseManifest.version,version).replace('data-alpha-url="../../alpha/"','data-alpha-url="./"');
  return addOfflineSettings(input.replace('<head>',`<head><script src="src/web-storage.js"></script><meta name="wildbound-web-build" content="${version}" data-alpha-url="./">`).replace('</title>',` ${version}</title>`));
}
const mime={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.woff2':'font/woff2'};
const missing=[],errors=[],checks=[];
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost'),rel=decodeURIComponent(url.pathname.slice(prefix.length));
  const send=(data,type)=>res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'}).end(data);
  if(rel==='alpha/'||rel==='alpha/index.html')return send(html(latest),'text/html');
  if(rel==='alpha/web-build.json')return send(JSON.stringify({version:latest}),'application/json');
  if(rel==='offline-worker.js')return send(fs.readFileSync(path.join(base,'src/offline-worker.js')),'text/javascript');
  const match=rel.match(/^releases\/(alphav0\.\d+)\/offline-files\.json$/);
  if(match)return send(JSON.stringify({...releaseManifest,version:match[1]}),'application/json');
  if(!rel.startsWith('alpha/'))return res.writeHead(404).end();
  const file=path.resolve(base,rel.slice(6));if(!file.startsWith(base+path.sep))return res.writeHead(404).end();
  fs.readFile(file,(error,data)=>{if(error){missing.push(url.pathname);return res.writeHead(404).end();}send(data,mime[path.extname(file)]||'application/octet-stream');});
});
app.disableHardwareAcceleration();app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-update-settings-')));
const out=path.join(root,'test-output','web-update-settings-'+Date.now());fs.mkdirSync(out,{recursive:true});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
app.whenReady().then(async()=>{
  const timeout=setTimeout(()=>{console.error('Test timed out',JSON.stringify({checks,errors,missing}));app.exit(2)},180000);
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const url='http://127.0.0.1:'+server.address().port+prefix+'alpha/?tools=1';
  const w=new BrowserWindow({show:false,width:490,height:1022,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false,nodeIntegration:false,contextIsolation:true}});
  w.webContents.setAudioMuted(true);
  w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message+' @ '+e.sourceId+':'+e.lineNumber)});
  const run=code=>w.webContents.executeJavaScript(code);
  async function until(expr,ms=15000){const end=Date.now()+ms;while(Date.now()<end){if(await run(expr).catch(()=>false))return;await wait(100)}throw Error('Timed out: '+expr);}
  function check(value,name){assert.ok(value,name);checks.push(name);console.log(name);}
  const btn="document.querySelector('[data-web-update-check]')",status="document.querySelector('[data-web-update-status]')",offline="document.querySelector('[data-offline-download]')",summary="document.querySelector('[data-offline-summary]')";
  const visible=el=>`!!${el}.getClientRects().length`;
  const active=el=>`document.activeElement===${el}`;
  const shot=async name=>{try{fs.writeFileSync(path.join(out,name+'.png'),(await w.webContents.capturePage()).toPNG());}catch(e){console.log('Optional screenshot unavailable: '+e.message)}};
  const button=async i=>{await run(`qaPad.buttons[${i}]={pressed:true,value:1}`);await wait(150);await run(`qaPad.buttons[${i}]={pressed:false,value:0}`);await wait(150);};
  try{
    await w.loadURL(url);await until("!!window.wildboundBoot",30000);await run('wildboundBoot.ready');await until("document.getElementById('loading').classList.contains('done')",70000);
    check(await run("!window.desktop&&!wildboundBoot.error"),'Real browser source boots');
    await run("document.getElementById('settings-button').click();document.getElementById('camp-tab-interface').click()");
    await until(`${visible(btn)}&&!${offline}.disabled`,60000);
    check(await run(`document.querySelectorAll('#web-update').length===1&&${btn}.closest('[data-settings-panel]').dataset.settingsPanel==='interface'&&${offline}.closest('[data-settings-panel]').dataset.settingsPanel==='interface'`),'One update control and offline download in Interface');
    check(await run(`${btn}.getBoundingClientRect().height>=44&&${offline}.getBoundingClientRect().height>=44`),'Both buttons have touch-sized targets');
    await shot('01-interface');
    await run("document.getElementById('camp-tab-controls').click()");
    check(await run(`!${visible(btn)}&&!${visible(offline)}`),'Neither update nor offline controls leak into Controls');
    await run("document.getElementById('camp-tab-graphics').click()");
    check(await run(`!${visible(btn)}`),'Update control is hidden on other tabs');
    await run("document.getElementById('close-settings').click()");
    // The public browser input loop reads a simulated standard Xbox pad.
    await run(`(()=>{window.qaPad={id:'Xbox Controller (STANDARD GAMEPAD Vendor: 045e Product: 028e)',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[qaPad]});})()`);
    await button(0);await wait(400);await button(9);await until("document.getElementById('settings-dialog').open&&document.getElementById('settings-dialog').dataset.ownerDevice==='pad:0'");
    await until("!document.getElementById('settings-interface').hidden");
    check(await run(active("document.getElementById('ui-scale')")),'Controller opens Interface with first control focused');
    for(let i=0;i<28&&!await run(active(btn));i++)await button(13);await until(active(btn));
    check(true,'D-pad reaches Check for updates');
    await button(0);await until(`${status}.textContent.includes('latest Alpha build')`);
    check(true,'Controller invokes actual update check');
    await button(13);await until(active(offline));
    check(true,'Next D-pad move reaches Offline Play');
    await button(12);await until(active(btn));
    check(true,'Up returns to update control');
    await button(9);await until("!document.getElementById('settings-dialog').open");
    // A portrait touch-size window still scrolls the panel and shows proper state.
    w.setContentSize(390,844);await wait(250);
    await run("document.getElementById('settings-button').click();document.getElementById('camp-tab-interface').click()");
    await until(visible(btn));await run(`${btn}.scrollIntoView({block:'nearest'})`);
    latest=next;
    const touchPoint=await run(`(()=>{const r=${btn}.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
    w.webContents.debugger.attach('1.3');
    await w.webContents.debugger.sendCommand('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touchPoint]});
    await w.webContents.debugger.sendCommand('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await until(`${btn}.textContent==='Save and update Wildbound'`);
    check(await run(`${status}.textContent.includes('${next}')`),'Portrait touchscreen check offers a single labelled save-and-update action');
    await shot('02-portrait-update');
    // Simulate a completed older offline package only for the guarded switch;
    // the full offline download/preservation behavior has its own E2E test.
    await run(`window.originalOfflineStatus=window.wildboundOfflineStatus;window.wildboundOfflineStatus=async()=>({version:'${first}'});true`);
    await run(`${btn}.click()`);await until(`${status}.textContent.includes('Offline Play below')&&${btn}.textContent==='Check for updates'`);
    check(await run("location.search.includes('tools=1')"),'Older offline copy blocks unsafe switch and points to adjacent Offline Play');
    await run('window.wildboundOfflineStatus=window.originalOfflineStatus;true');
    await run(`${btn}.click()`);await until(`${btn}.textContent==='Save and update Wildbound'`);
    await run("localStorage.setItem('update-ui-qa-sentinel','retained')");
    await run(`${btn}.click()`).catch(()=>{});
    await until(`location.search.includes('build=${next}')&&document.title.includes('${next}')`,60000);
    await until("!!window.wildboundBoot",30000);await run('wildboundBoot.ready');
    check(await run("localStorage.getItem('update-ui-qa-sentinel')==='retained'&&!wildboundBoot.error"),'Actual save and reload preserves storage on next launch');
    check(errors.length===0&&missing.length===0,'No renderer errors or missing resources');
    fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,errors,missing,out},null,2));console.log(JSON.stringify({checks,errors,missing,out}));clearTimeout(timeout);server.close();app.exit(0);
  }catch(error){console.error(error.stack,JSON.stringify({checks,errors,missing}));await shot('failure');fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,errors,missing,error:error.stack},null,2));clearTimeout(timeout);server.close();app.exit(1)}
});