const fs=require('fs'),path=require('path');const root=path.resolve(__dirname,'..');
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const r=require('child_process').spawnSync(path.join(root,'node_modules/electron/dist/electron.exe'),[__filename,...process.argv.slice(2),'--mute-audio'],{env,encoding:'utf8',timeout:180000});process.stdout.write(r.stdout||'');process.stderr.write(r.stderr||'');process.exit(r.status??1)}
const {app,BrowserWindow}=require('electron'),out=path.join(root,'test-output/chess-suspension');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1280,height:800,webPreferences:{backgroundThrottling:false,offscreen:process.env.WILDBOUND_TEST_OFFSCREEN!=='0'}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});const run=s=>w.webContents.executeJavaScript(s);try{
await w.loadURL('about:blank');w.webContents.debugger.attach('1.3');
if(process.argv[2]==='before'){
 const baseline=require('child_process').execFileSync('git',['show','ca5938d8:app.mjs'],{cwd:root}).toString('base64');
 w.webContents.debugger.on('message',(_event,method,params)=>{if(method==='Fetch.requestPaused')w.webContents.debugger.sendCommand('Fetch.fulfillRequest',{requestId:params.requestId,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/javascript'}],body:baseline});});
 await w.webContents.debugger.sendCommand('Fetch.enable',{patterns:[{urlPattern:'*/app.mjs',requestStage:'Request'}]});
}
await w.webContents.debugger.sendCommand('Debugger.enable');await w.webContents.debugger.sendCommand('Debugger.setBreakpointByUrl',{urlRegex:'src/debug-tools\\.mjs$',lineNumber:3,condition:'(window.qaContext=ctx,false)'});await w.loadFile(path.join(process.env.WILDBOUND_VERIFY_APP||root,'index.html'),{query:{tools:'1'}});await run('wildboundBoot.ready');
await run(`(async()=>{const ctx=qaContext;ctx.game=new ctx.Game(()=>.5);ctx.wireGame();const g=ctx.game;g.players=[];const p=g.addPlayer('keyboard','Chess benchmark');const {enterWildLands}=await import('./src/wild-lands.mjs');enterWildLands(g);ctx.renderer=new ctx.Renderer(document.getElementById('game-canvas'),ctx.assets);ctx.show('play');ctx.paused=false;Object.assign(p,{hp:150,invulnerable:999,equipment:{...p.equipment,hand1:'starter_wand'}});delete p.trainRide;window.bench={g,p,ctx,counts:{update:0,draw:0,inventory:0},steps:[]};for(const [obj,key,name] of [[g,'update','update'],[ctx.renderer,'draw','draw'],[wildboundPolishTest.heroUI,'draw','inventory']]){const original=obj[key];obj[key]=function(...args){bench.counts[name]++;if(name==='update')bench.steps.push(args[0]);return original.apply(this,args)}}})()`);
await new Promise(r=>setTimeout(r,3000));
await run(`(async()=>{bench.p=bench.g.players[0];bench.p.inventory.push({type:'starter_wand',qty:1});const {openWildboundChess}=await import('./src/wildbound-chess-ui.mjs');openWildboundChess(bench.g,bench.p,'bench-table');const b=s=>[...document.querySelectorAll('#wildbound-chess button')].find(x=>x.textContent===s);b('Wizard chess').click();b('Options').click();b('Wizard Chess Endless').click();if(!document.querySelector('.wb-endless canvas'))throw Error('Endless not open');})()`);
await new Promise(r=>setTimeout(r,8000));
for(let i=0;i<40;i++){
 const settled=await run(`(()=>{const c=bench.g.trainTest.streamCoverage;return c&&!c.groundPending&&!c.propPending&&!c.grassPending})()`);
 if(settled)break;
 await new Promise(r=>setTimeout(r,1500));
 if(i===39)throw Error('Scenery did not settle');
}
await new Promise(r=>setTimeout(r,1500));
await w.webContents.debugger.sendCommand('Profiler.enable');await w.webContents.debugger.sendCommand('Profiler.start');
await run(`bench.ctx.metrics.enabled=true;bench.ctx.metrics.reset();bench.counts={update:0,draw:0,inventory:0};bench.steps=[];bench.startTime=bench.g.time;bench.startWorld=bench.g.trainTest.time;`);
await new Promise(r=>setTimeout(r,3000));
const result=await run(`(()=>{const stats=a=>{a=[...a].sort((a,b)=>a-b);return a.length?{count:a.length,median:a[Math.floor(a.length/2)],p95:a[Math.ceil(a.length*.95)-1],max:a.at(-1)}:null};return {counts:bench.counts,metrics:Object.fromEntries(Object.entries(bench.ctx.metrics.samples).map(([k,v])=>[k,stats(v)])),time:bench.g.time-bench.startTime,worldTime:bench.g.trainTest.time-bench.startWorld,position:[bench.p.x,bench.p.y],enemies:bench.g.enemies.length,trainRide:bench.p.trainRide||null,views:bench.ctx.renderer.splitViews?.length||1,editor:!!bench.g.liveEditView,seed:bench.g.seed,shadows:bench.ctx.renderer.dynamicShadows,coverage:bench.g.trainTest.streamCoverage,canvas:[innerWidth,innerHeight],endless:!!document.querySelector('.wb-endless canvas')}})()`);
const profile=await w.webContents.debugger.sendCommand('Profiler.stop');const tag=process.argv[2]||'before';fs.writeFileSync(path.join(out,tag+'.cpuprofile'),JSON.stringify(profile.profile));fs.writeFileSync(path.join(out,tag+'.json'),JSON.stringify({...result,errors},null,2));fs.writeFileSync(path.join(out,tag+'.png'),(await w.webContents.capturePage()).toPNG());console.log(JSON.stringify(result));
if(tag==='after'){
if(!result.endless||result.time||result.worldTime||result.counts.update||result.counts.draw||result.counts.inventory)throw Error('Stationary background still updating');
await run(`const field=document.querySelector('.wb-endless canvas');for(const key of ['Enter','ArrowUp','Enter'])field.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));`);
await new Promise(r=>setTimeout(r,2200));
await run(`if(!(bench.p.field.endlessChess?.round>1) || bench.counts.update)throw Error('Chess move or independent clock failed '+JSON.stringify({round:bench.p.field.endlessChess?.round,updates:bench.counts.update,status:document.querySelector('.wb-endless [role=status]')?.textContent}));`);
w.setContentSize(900,650);await new Promise(r=>setTimeout(r,1500));
await run(`if(bench.counts.update||!bench.counts.draw||bench.ctx.renderer.viewport.w!==Math.round(bench.ctx.renderer.canvas.clientWidth/2))throw Error('Resize failed');`);
fs.writeFileSync(path.join(out,'resize.png'),(await w.webContents.capturePage()).toPNG());
await run(`document.querySelector('#wildbound-chess').close();bench.steps=[];bench.counts.update=0;`);await new Promise(r=>setTimeout(r,1500));
await run(`if(!bench.counts.update||Math.max(...bench.steps)>.05||bench.steps[0]>1/60+.000001)throw Error('World resume/catch-up failed');`);
await run(`(async()=>{const {openWildboundChess}=await import('./src/wildbound-chess-ui.mjs');openWildboundChess(bench.g,bench.p,'bench-table');bench.counts.update=0;})()`);
await new Promise(r=>setTimeout(r,400));await run(`if(bench.counts.update)throw Error('Classic chess did not suspend');bench.partner=bench.g.addPlayer('pad:0','Partner');Object.assign(bench.partner,{x:bench.p.x+30,y:bench.p.y});`);
await new Promise(r=>setTimeout(r,1500));await run(`if(!bench.counts.update)throw Error('Co-op partner frozen');document.querySelector('#wildbound-chess').close();bench.g.players=bench.g.players.filter(p=>p!==bench.partner);`);
await run(`(async()=>{const {openWildboundChess}=await import('./src/wildbound-chess-ui.mjs');bench.p.trainRide={car:2,x:0,y:0};bench.g.trainTest.engine=true;bench.g.trainTest.speed=80;openWildboundChess(bench.g,bench.p,'train:A:2');bench.counts.update=0;bench.trainStart=bench.g.trainTest.time;})()`);
await new Promise(r=>setTimeout(r,1500));await run(`if(!bench.counts.update||bench.g.trainTest.time<=bench.trainStart)throw Error('Train paused');document.querySelector('#wildbound-chess').close();`);
console.log('PASS stationary Endless and classic, chess moves, stored progress, resize, close, bounded resume, co-op and train');
}
if(errors.length)throw Error(errors.join('\n'));app.exit(0)}catch(e){console.error(e,errors);app.exit(1)}});






