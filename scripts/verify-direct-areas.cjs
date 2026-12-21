// Compare player movement in four real scenes, in a hidden and muted Electron
// window. Use WILDBOUND_VERIFY_APP=.../resources/app to measure packaged code.
// Frame intervals here include hidden-window scheduling, not display scanout.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),base=path.resolve(process.env.WILDBOUND_VERIFY_APP||root);
const label=process.env.WILDBOUND_AREA_LABEL||(base===root?'source':'packaged');
if(!/^[a-z0-9][a-z0-9._-]*$/i.test(label))throw Error('Invalid report label');
const out=path.join(root,'test-output','direct-areas',label);
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const child=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio',...process.argv.slice(2)],{
  cwd:root,env,stdio:'inherit',windowsHide:true,timeout:300000});
 if(child.error)console.error(child.error);
 process.exit(child.status??1);
}
const {app,BrowserWindow}=require('electron');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-areas-')));
app.commandLine.appendSwitch('mute-audio');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
const report={base,label,version:require(path.join(base,'package.json')).version,
 method:'Offscreen Electron. One 1/30 s simulation step per callback, measuring update, draw and hidden callback intervals in ms.',
 areas:[],errors:[]};
function finish(error){
 if(error)report.errors.push(error.stack||String(error));
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));
 if(report.errors.length)console.error(report.errors);
 app.exit(report.errors.length||!report.muted?1:0);
}
setTimeout(()=>finish(Error('Scene measurement timeout')),280000);
app.whenReady().then(async()=>{
 const win=new BrowserWindow({width:1280,height:800,useContentSize:true,show:false,webPreferences:{backgroundThrottling:false,offscreen:true}});
 const web=win.webContents;
 web.setAudioMuted(true);
 web.on('console-message',event=>{if(event.level==='error')report.errors.push(event.message);});
 web.once('render-process-gone',(_,details)=>finish(Error('Renderer exited '+details.reason)));
 const resources=new Set();
 // Undo one change at a time in memory. Keep both numbered packages intact.
 const variant=process.argv.find(v=>v.startsWith('--without='))?.slice(10);
 if(variant){
  if(report.version!=='alphav0.158'||!['direct','poses','cache'].includes(variant))throw Error('Expected Alpha158 and a known comparison');
  const source=file=>fs.readFileSync(path.join(base,'src',file+'.mjs'),'utf8');
  const previous=file=>fs.readFileSync(path.join(root,'dist/alphav0.157/Wildbound-win32-x64/resources/app/src',file+'.mjs'),'utf8');
  const replacements=variant==='direct'?{'player-motion':previous('player-motion')}:
   variant==='cache'?{'wild-castle-interior-art':source('wild-castle-interior-art').replace('maxProjections:48','maxProjections:12')}:
   {'playable-lobby':previous('playable-lobby'),animation:source('animation')
     .replace("const restingPortrait=actor.portrait","const restingPortrait=false&&actor.portrait")
     .replace('if((restingPortrait||actor.reedwatchResident)', 'if(false&&(restingPortrait||actor.reedwatchResident)')};
  report.without=variant;
  const pending=new Set(Object.keys(replacements));
  const urls=new Map([...pending].map(k=>[require('node:url').pathToFileURL(path.join(base,'src',k+'.mjs')).href,k]));
  web.session.protocol.handle('file',request=>{
   const key=urls.get(request.url);
   if(!key)return require('electron').net.fetch(request,{bypassCustomProtocolHandlers:true});
   if(pending.delete(key))report.overrides.push(key);
   return new Response(replacements[key],{headers:{'Content-Type':'text/javascript'}});
  });
  report.overrides=[];
  for(const key of pending)if(source(key)===replacements[key])throw Error('Unchanged override '+key);
  report.expectedOverrides=[...pending];
 }
 web.session.webRequest.onCompleted({urls:['file://*/src/explorer-outline.mjs','file://*/*/src/explorer-outline.mjs']},
  details=>resources.add(details.url));
 await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
 report.muted=web.isAudioMuted();
 if(!report.muted||!web.isOffscreen()||win.isVisible()||win.isFocused())throw Error('Expected hidden, muted offscreen test window');
 report.gpu=app.getGPUFeatureStatus();
 report.hardware={cpu:os.cpus()[0].model,ram:os.totalmem(),electron:process.versions.electron,devices:(await app.getGPUInfo('basic')).gpuDevice};
 const profile=process.argv.includes('--profile');
 const sprites=process.argv.includes('--estimate-npcs');
 if(sprites)report.experiment='Optimistic estimate only. Replay one frozen sprite per non-player with its original lighting, no ongoing animation.';
 await web.executeJavaScript('('+setup.toString()+')()');
 if(profile){web.debugger.attach('1.3');await web.debugger.sendCommand('Profiler.enable');}
 for(const name of variant==='cache'?['hogwarts','hogwarts-staff']:['lobby','hogwarts','hogwarts-staff','reedwatch']){
  if(profile)await web.debugger.sendCommand('Profiler.start');
  const {png,...result}=await web.executeJavaScript('window.measureArea('+JSON.stringify(name)+','+sprites+')');
  if(profile){
   const data=await web.debugger.sendCommand('Profiler.stop');
   fs.writeFileSync(path.join(out,name+'.cpuprofile'),JSON.stringify(data.profile));
  }
  fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(png.split(',')[1],'base64'));
  report.areas.push(result);
  if(result.distance<15||result.heroCalls<result.frames||result.canvas[0]<320||result.canvas[1]<240)
   report.errors.push(name+' did not render a moving player');
  if(name.startsWith('hogwarts')&&result.room!=='hogwarts-floor-1')report.errors.push('Wrong Hogwarts room');
  if(sprites&&!result.replays)report.errors.push('No non-player images reused in '+name);
  console.log(JSON.stringify({name,draw:result.draw,interval:result.interval,actors:result.actorMsPerFrame,outlines:result.outlines}));
 }
 if(process.argv.includes('--direct')){
  report.graphics=await web.executeJavaScript('('+checkGraphics.toString()+')()');
  fs.writeFileSync(path.join(out,'graphics.png'),(await web.capturePage()).toPNG());
 }
 report.outlineResources=[...resources];
 if(variant&&report.overrides.length!==report.expectedOverrides.length)report.errors.push('Check module overrides');
 if(process.argv.includes('--direct')&&(resources.size||report.areas.some(area=>area.outlines.layers||area.outlines.legacy)))
  report.errors.push('Dynamic character outline renderer is active');
 finish();
}).catch(finish);

async function checkGraphics(){
 const el=id=>document.getElementById(id);
 el('pause-button').click();el('camp-tab-graphics').click();
 const control=el('outline-width'),preview=el('outline-sample');
 const label=control.labels[0].textContent.trim();
 const widths=new Set();
 for(const value of ['0','1','1.5','2']){
  control.value=value;
  control.dispatchEvent(new Event('change'));
  widths.add(preview.toDataURL());
 }
 await new Promise(resolve=>setTimeout(resolve,200));
 const box=control.getBoundingClientRect();
 if(label!=='ITEM ICON OUTLINES'||widths.size!==4||!box.width||box.right>innerWidth||box.bottom>innerHeight)
  throw Error('Item icon preview or graphics settings failed: '+JSON.stringify({label,count:widths.size,box}));
 return {label,distinctPreviews:widths.size};
}

async function setup(){
 await window.wildboundBoot.ready;
 const raf=window.requestAnimationFrame.bind(window);
 const next=()=>new Promise(resolve=>raf(resolve));
 // Stop the app's own RAF before stepping its normal draw/update methods.
 window.requestAnimationFrame=()=>0;
 await next();
 const [{Game},{Renderer},{enterWildLands},{switchWildLandsLayer},{hogwartsMap,hogwartsWorldPoint},
  {equipProgressedBenchmark},{playerModelFor},{stopRailwayStream}]=await Promise.all([
   import('./src/core.mjs'),import('./src/render.mjs'),import('./src/wild-lands.mjs'),
   import('./src/wild-lands-world.mjs'),import('./src/hogwarts-layout.mjs'),
   import('./scripts/progressed-benchmark.mjs'),import('./src/player-motion.mjs'),import('./src/railway-stream.mjs')]);
 const tools=window.wildboundPolishTest;
 if(!playerModelFor({device:'keyboard'}).wowRebound?.tailored)throw Error('The authored player rig is missing');
 const rounded=n=>Math.round(n*100)/100;
 function stats(data){
  const s=[...data].sort((a,b)=>a-b);
  return {mean:rounded(s.reduce((a,b)=>a+b)/s.length),median:rounded((s[(s.length-1)>>1]+s[s.length>>1])/2),
   p95:rounded(s[Math.ceil(s.length*.95)-1]),worst:rounded(s.at(-1))};
 }
 window.measureArea=async (name,sprites)=>{
  let seed=273;
  Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const dt=1/30,frames=36;
  let hero,canvas,animator,game,view,tick,drawMs,actorCalls,actorMs,heroCalls;
  if(name==='lobby'){
   const {lobby,first,hero:profile,game:party}=window.previewCharacterSelect();
   game=party;
   lobby.profiles.assign(first,profile);
   equipProgressedBenchmark(first);
   hero=lobby.state.members.get(first.id);
   Object.assign(hero,{spawned:true,panel:null,x:370,y:370});
   lobby.close(first);lobby.sync();
   canvas=lobby.canvas;animator=lobby.animator;view=lobby;
   const draw=lobby.draw.bind(lobby);
   lobby.draw=()=>{const start=performance.now();draw();drawMs=performance.now()-start;};
   tick=input=>lobby.update(dt,{keyboard:input});
  }else{
   game=new Game(Math.random,{deferWorld:true});
   game.addPlayer('keyboard','Walker');game.seed=273;game.spriteLibrary=tools.assets.library;
   tools.game=game;game.persist=game.onSound=()=>{};
   const entry=enterWildLands(game,{persistent:true});
   if(!entry.ok)throw Error(entry.message);
   const train=game.trainTest;
   hero=game.players[0];equipProgressedBenchmark(hero);
   if(name.startsWith('hogwarts')){
    // Indoor scenes use the castle floor, without an outdoor worker warmup.
    stopRailwayStream(train);train.preparing=false;
    const room='hogwarts-floor-1';
    switchWildLandsLayer(game,room);
    const door=hogwartsMap(room).ports.find(p=>p.id==='grounds');
    const start=name==='hogwarts-staff'?{x:966.31,y:1018.37}:door.arrival;
    Object.assign(hero,hogwartsWorldPoint(start));
   }else Object.assign(hero,{x:13697,y:2552});
   Object.assign(hero,{ui:null,swimming:false,invuln:999});
   train.previous.clear();train.noticeUntil=0;game.sky.elapsed=100;
   canvas=document.getElementById('game-canvas');
   view=tools.renderer=new Renderer(canvas,tools.assets);
   animator=view.animator;tools.show('play');
   tick=input=>{
    game.update(dt,{keyboard:input});
    const start=performance.now();
    view.draw(game,dt);tools.heroUI.draw(game,view);
    drawMs=performance.now()-start;
   };
  }
  const actor=animator.drawActor.bind(animator),actors=new Map();
  // Estimate the draw-time opportunity before making sprite sheets. The
  // image is intentionally static, even as the simulated NPC moves or turns.
  // Never put this approximation into the shipping renderer.
  const stamps=new Map();
  let replays=0;
  let idleHits=0,idleCalls=0;
  animator.onIdleFrame=(_,hit)=>{idleCalls++;if(hit)idleHits++;};
  animator.drawActor=(ctx,a,...args)=>{
   const start=performance.now(),hits=animator.poseHits||0;
   if(sprites&&a.id!=null&&!game.players.some(p=>p.id===a.id)){
    const key=[a.id,a.sprite,args[1]].join('/');
    let stamp=stamps.get(key);
    if(!stamp){
     stamp=document.createElement('canvas');stamp.width=stamp.height=320;
     const pen=stamp.getContext('2d');
     pen.setTransform(2,0,0,2,160-a.x*2,216-a.y*2);
     actor(pen,a,...args);
     stamps.set(key,stamp);
    }else replays++;
    ctx.drawImage(stamp,a.x-80,a.y-108,160,160);
   }else actor(ctx,a,...args);
   const elapsed=performance.now()-start;
   actorCalls++;actorMs+=elapsed;
   const id=String(a.id);
   if(!actors.has(id))actors.set(id,{id,kind:a.kind,action:a.animationAction,portrait:a.portrait,calls:0,hits:0,ms:0});
   const row=actors.get(id);
   row.calls++;row.ms+=elapsed;row.hits+=(animator.poseHits||0)-hits;
   if(a.id===game.players[0].id)heroCalls++;
  };
  const start=performance.now();
  let warm=0,coldDraw=0,ready=0;
  actorCalls=actorMs=heroCalls=0;
  do{
   await next();tick({});warm++;
   coldDraw=Math.max(coldDraw,drawMs);
   if(game.trainTest?.terrainStream?.failed)throw Error('Terrain streaming failed');
   if(performance.now()-start>90000)throw Error('Warmup timeout in '+name);
   if(name!=='reedwatch'||!game.trainTest.preparing&&game.trainTest.streamCoverage?.groundReady)ready++;
  }while(ready<12);
  const from=[hero.x,hero.y],update=[],draw=[],interval=[];
  let distance=0;
  await next();
  globalThis.__wildboundOutlineStats={};
  actors.clear();
  idleCalls=idleHits=replays=0;
  actorCalls=actorMs=heroCalls=0;
  for(let i=0;i<frames;i++){
   const sign=i<frames/2?1:-1;
   const x=name==='lobby'?sign:0,y=name==='lobby'?0:name.startsWith('hogwarts')?-sign:sign;
   const x0=hero.x,y0=hero.y,t0=performance.now();
   drawMs=0;tick({x,y,walkX:x,walkY:y});
   update.push(performance.now()-t0-drawMs);draw.push(drawMs);
   distance+=Math.hypot(hero.x-x0,hero.y-y0);
   await next();
   interval.push(performance.now()-t0);
  }
  const result={name,frames,warm,coldDraw:rounded(coldDraw),canvas:[canvas.width,canvas.height],from,to:[hero.x,hero.y],
   distance:rounded(distance),room:game.trainTest?.design.activeRoom||null,players:game.players.length,enemies:game.enemies?.length,
   zoom:view.camera?.zoom??view.view?.zoom,shadows:view.dynamicShadows??'lobby',actorCalls,heroCalls,actorMsPerFrame:rounded(actorMs/frames),
   actors:[...actors.values()].map(a=>({...a,ms:rounded(a.ms)})),outlines:{...globalThis.__wildboundOutlineStats},
   idleCalls,idleHits,replays,stamps:stamps.size,update:stats(update),draw:stats(draw),interval:stats(interval),
   samples:{update,draw,interval},png:canvas.toDataURL()};
  if(game.trainTest)stopRailwayStream(game.trainTest);
  return result;
 };
}
