const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:180000});console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-east-render-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1756,height:956,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});const timeout=setTimeout(()=>app.exit(1),165000);try{
 await w.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await w.webContents.executeJavaScript('wildboundBoot.ready');
 const source=process.env.WILDBOUND_TEST_CHECKPOINT;const saved=source?JSON.parse(fs.readFileSync(source,'utf8')):null;
 const out=await w.webContents.executeJavaScript('('+probe.toString()+')('+JSON.stringify(saved)+')');const dir=path.join(root,'test-output','east-forest-render',process.env.WILDBOUND_TEST_LABEL||'probe');fs.mkdirSync(dir,{recursive:true});for(const [name,data] of Object.entries(out.shots))fs.writeFileSync(path.join(dir,name+'.png'),Buffer.from(data.split(',')[1],'base64'));delete out.shots;fs.writeFileSync(path.join(dir,'diagnostic.json'),JSON.stringify({out,errors},null,2));console.log(JSON.stringify({out,errors}));clearTimeout(timeout);const correct=out.rows.some(r=>r.label==="stale-clip-check"&&r.staleCleared)&&out.rows.some(r=>r.label==="invalid-bitmap-check"&&r.handled&&r.requeued)&&out.rows.filter(r=>r.pos).every(r=>r.station===44&&r.draws>0&&r.underflow===0);app.exit(errors.length||process.env.WILDBOUND_EXPECT_FIXED==="1"&&!correct?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timeout);app.exit(1)}});
async function probe(saved){
 window.requestAnimationFrame=()=>0;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{restoreSession}=await import('./src/session.mjs'),{railwayStations,stationSubjects}=await import('./src/railway-station.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const assets=wildboundPolishTest.assets,g=saved?restoreSession(saved):new Game(()=>.5,{deferWorld:true});if(!saved){g.addPlayer('keyboard','East Forest tester');g.start();enterWildLands(g,{persistent:true})}g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;const p=g.players[0],t=g.trainTest;
 const c=document.createElement('canvas');c.style.cssText='position:fixed;inset:0;width:1756px;height:956px';document.body.append(c);const r=new Renderer(c,assets);const ctx=r.ctx;
 let depth=0,underflow=0,draws=0,clips=0,compositeCounts={};const save=ctx.save.bind(ctx),restore=ctx.restore.bind(ctx),drawImage=ctx.drawImage.bind(ctx),clip=ctx.clip.bind(ctx);const reset=ctx.reset?.bind(ctx);if(reset)ctx.reset=()=>{depth=0;reset()};ctx.save=()=>{depth++;save()};ctx.restore=()=>{if(depth<=0)underflow++;else depth--;restore()};ctx.clip=(...a)=>{clips++;return clip(...a)};ctx.drawImage=(...a)=>{draws++;compositeCounts[ctx.globalCompositeOperation]=(compositeCounts[ctx.globalCompositeOperation]||0)+1;return drawImage(...a)};
 const world=railwayStations(t.design).find(w=>w.station.visualId==='east');const origin=world._stationContext||world.station;const rows=[],shots={};
 const place=(x,y)=>Object.assign(p,{x,y,faceX:0,faceY:1,hp:Math.max(1,p.hp),room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,trainVisualLift:0,slideX:0,slideY:0,ui:null,consumeInput:false});
 function frame(label,capture=false){draws=0;clips=0;compositeCounts={};const begin=depth;const start=performance.now();r.draw(g,.016);const row={label,pos:[p.x,p.y],camera:[r.camera.x,r.camera.y,r.camera.zoom],ms:Math.round(performance.now()-start),depth,delta:depth-begin,clips,underflow,draws,ops:compositeCounts,stream:t.streamCoverage,preparing:t.preparing,props:g.scenery?.length,station:stationSubjects(t.design,t.time,t.stationCats,{left:p.x-400,right:p.x+400,top:p.y-300,bottom:p.y+300}).length};rows.push(row);if(capture)shots[label]=c.toDataURL('image/png');}
 // Dawn, morning and midday at natural camera zoom, making the same north-south journey.
 for(const [label,x,y,clock] of [['south',14002,5120,465],['booth',14000,4910,470],['crossing',14002,4813,10],['north',14019,4027,20],['return',14002,4813,21],['station',14056,4950,30],['midday',14002,4813,120]]){
  place(x,y);if(g.sky)g.sky.elapsed=clock;r.trainScene=null;frame(label+'-cold',true);await new Promise(resolve=>setTimeout(resolve,250));frame(label+'-next',true);
 }
  if(saved){
  // Wait for the normal asynchronous worker instead of taking only cold snapshots.
  place(14002,4813);g.sky.elapsed=11;r.trainScene=null;
  for(let i=0;i<200;i++){
   const y=4813+Math.sin(i/25)*190;place(14002+Math.sin(i/17)*35,y);g.sky.elapsed=11+i*.06;g.time+=.05;t.time+=.05;
   if(i%20===0)frame('walk-'+i,true);else r.draw(g,.05);
   await new Promise(resolve=>setTimeout(resolve,40));
  }
  rows.push({label:'worker',busy:t.terrainStream?.busy,active:t.terrainStream?.active,ready:t.terrainStream?.ready?.size,queue:t.terrainStream?.queue?.size,bytes:t.terrainStream?.readyBytes,failed:t.terrainStream?.failed,workerErrors:t.terrainStream?.errors,streamStop:t.streamStop});
 }
 if(saved){
  place(14002,4813);g.sky.elapsed=15;r.trainScene=null;r.draw(g,.016);await new Promise(resolve=>setTimeout(resolve,400));
  const actualReset=ctx.reset;
  for(const enabled of [true,false,true,false]){
   if(actualReset)ctx.reset=enabled?actualReset:()=>{};
   const times=[];for(let i=0;i<30;i++){g.time+=.016;t.time+=.016;const start=performance.now();r.draw(g,.016);times.push(performance.now()-start);await new Promise(resolve=>setTimeout(resolve,16))}
   times.sort((a,b)=>a-b);rows.push({label:'matched-reset',enabled,median:times[15],p95:times[28]});
  }if(actualReset)ctx.reset=actualReset;
 }
 // Simulate the exact failure class: a retained world clip from a previous
 // room or frame, leaving an old ground-only region visible below the HUD.
 place(14002,4813);g.sky.elapsed=15;r.trainScene=null;
 if(ctx.reset)ctx.reset();else {while(depth)ctx.restore();ctx.resetTransform();}
 ctx.resetTransform();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.fillStyle='#ff00ff';ctx.fillRect(0,0,c.width,c.height);
 ctx.save();ctx.beginPath();ctx.rect(0,0,c.width*.20,c.height);ctx.clip();frame('stale-clip',true);
 const pixel=Array.from(ctx.getImageData(c.width-20,c.height/2,1,1).data);const staleCleared=!(pixel[0]===255&&pixel[1]===0&&pixel[2]===255);rows.push({label:'stale-clip-check',staleCleared,pixel});
 // Restore in the baseline to isolate the second fault.
 if(ctx.reset)ctx.reset();else while(depth)ctx.restore();
 const stream=t.terrainStream,fx=Math.floor(p.x/512),fy=Math.floor(p.y/512),key=`floor:surface:512:${fx}:${fy}`;let badBitmapHandled=false,requeued=false;
 if(stream){const previous=stream.ready.get(key);stream.ready.set(key,true);try{frame('unavailable-floor-bitmap',true);badBitmapHandled=true;requeued=stream.active===key||stream.queue.has(key);}catch(e){rows.push({label:'invalid-bitmap-threw',message:e.message});}finally{if(previous)stream.ready.set(key,previous);else stream.ready.delete(key);}}
 rows.push({label:'invalid-bitmap-check',handled:badBitmapHandled,requeued});
 stopRailwayStream(t);return {origin:{x:origin.x,y:origin.y},rows,shots};
}
