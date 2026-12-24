const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root,label=process.env.WILDBOUND_TEST_LABEL||'baseline';
const out=path.join(root,'test-output','train-station-clipping',label);fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-station-ride-')));app.commandLine.appendSwitch('mute-audio');
if(process.env.WILDBOUND_CPU_TEST==='1')app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1915,height:990,useContentSize:true,webPreferences:{backgroundThrottling:false,offscreen:true}});
 w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timeout=setTimeout(()=>app.exit(2),175000);try{
 await w.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});await w.webContents.executeJavaScript('wildboundBoot.ready');
 const savePath=process.env.WILDBOUND_TEST_CHECKPOINT,saved=savePath?JSON.parse(fs.readFileSync(savePath,'utf8')):null;
 const result=await w.webContents.executeJavaScript('('+probe.toString()+')('+JSON.stringify(saved)+')');
 for(const [name,data] of Object.entries(result.shots))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
 delete result.shots;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...result,errors},null,2));console.log(JSON.stringify({...result,errors}));
 clearTimeout(timeout);app.exit(errors.length||process.env.WILDBOUND_EXPECT_FIXED==='1'&&(!result.lossRecovered||!result.promptClean||!result.distantVisible)?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timeout);app.exit(1);}
});

async function probe(saved){
 window.requestAnimationFrame=()=>0;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{restoreSession}=await import('./src/session.mjs'),{railwayServiceCars,railStateFor,withRailService}=await import('./src/railway-dual-service.mjs'),{nearestTrainTrack,trainWorld}=await import('./src/train-track.mjs'),{railwayStations}=await import('./src/railway-station.mjs'),{captureTrainRenderStep,prepareTrainRenderFrame}=await import('./src/train-render-motion.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const tools=wildboundPolishTest,g=saved?restoreSession(saved):new Game(()=>.5,{deferWorld:true});
 if(!saved){g.addPlayer('pad:0','Station ride');g.start();if(!enterWildLands(g,{persistent:true}).ok)throw Error('Wilds entry failed');}
 g.persist=()=>{};g.onSound=()=>{};g.openingBoard=false;g.spriteLibrary=tools.assets.library;g.sky.elapsed=272;
 const p=g.players[0],t=g.trainTest;g.players=[p];
 const {switchWildLandsLayer}=await import('./src/wild-lands-world.mjs');const {drawTrainTest}=await import('./src/train-world-art.mjs');if(t.design.activeRoom)switchWildLandsLayer(g,null);t.design.activeRoom=null;t.activeTwilightReality=false;p.wildLandsRoom=null;p.room=null;p.device='pad:0';p.controllerFamily='xbox';p.hp=p.maxHp||200;p.invuln=999;t.preparing=false;
 const east=railwayStations(t.design).find(w=>w.station.visualId==='east');if(!east)throw Error('East station missing');
 const origin=east._stationContext||east.station;
 const route=railStateFor(t,'A').route,dist=nearestTrainTrack(route,origin.x,origin.y).s;
 withRailService(t,'A',s=>{s.distance=dist-450;s.routeSegments=[{at:-Infinity,route:s.route,offset:0}];s.derailed=null;s.autoStationStop=null;s.requestedStop=null;s.lastStationStop=null;s.engine=true;s.throttle=.4;s.speed=96;s.driver=p.id;s.doors={};s.roof={};});
 const cars=()=>railwayServiceCars(t).A;
 p.trainRide={service:'A',car:0,x:-35,y:0,driving:true};Object.assign(p,trainWorld(cars()[0],p.trainRide.x,p.trainRide.y),{room:null,wildLandsRoom:null,vehicleId:null,pirateRide:null,swimming:false,underWildIce:false,diveDepth:0,broomMount:null,jumpHeight:0,jumpVelocity:0,groundHeight:0,ui:null});
 const c=document.createElement('canvas');c.style.cssText='position:fixed;inset:0;width:1915px;height:990px';document.body.append(c);
 const r=new Renderer(c,tools.assets),ctx=r.ctx;tools.game=g;tools.renderer=r;tools.show('play');
 const rows=[],shots={},vehicleCanvases=new Set(),railCanvases=new Set(),texts=[];let trackDraws=0,trainDraws=0,distantDraws=0,phase='';let depth=0,underflow=0;
 const drawImage=ctx.drawImage.bind(ctx),save=ctx.save.bind(ctx),restore=ctx.restore.bind(ctx),reset=ctx.reset?.bind(ctx),strokeText=ctx.strokeText.bind(ctx);
 ctx.save=()=>{depth++;save()};ctx.restore=()=>{if(depth<=0)underflow++;else depth--;restore()};if(reset)ctx.reset=()=>{depth=0;reset()};
 ctx.strokeText=(text,...args)=>{texts.push(String(text));return strokeText(text,...args);};
 // Track tiles draw at world-aligned positions with fixed tile span; the car
 // part renders use its translated origin, and two-argument raster blits.
 ctx.drawImage=(s,...args)=>{
  if(s instanceof HTMLCanvasElement||s instanceof OffscreenCanvas||s instanceof ImageBitmap){
   if(args.length===4&&args[2]===args[3]&&s.width*3===args[2]&&s.height*3===args[3])trackDraws++;
   if(args.length===2&&args[0]<=0&&args[1]<=0&&s.width>30&&s.height>15&&s.width<650&&s.height<650)trainDraws++;
   if(phase){
    const stack=new Error().stack||'';
    if(s instanceof HTMLCanvasElement&&stack.includes('drawRailwayTrack'))railCanvases.add(s);
    if(s instanceof HTMLCanvasElement&&stack.includes('livePart'))vehicleCanvases.add(s);
    if(stack.includes('drawDistantTrain'))distantDraws++;
   }
  } return drawImage(s,...args);
 };
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const frame=(name,shot=false)=>{
  trackDraws=trainDraws=distantDraws=0;texts.length=0;const start=performance.now();if(phase==='distant'){ctx.reset?.();drawTrainTest(r,g,.016);}else r.draw(g,.016);
  const e=cars()[0],q=ctx.getTransform(),row={name,x:e.x,y:e.y,camera:{...r.camera},distance:railStateFor(t,'A').distance,trackDraws,trainDraws,distantDraws,coverage:t.streamCoverage,stream:{ready:t.terrainStream?.ready.size,active:t.terrainStream?.active,queued:t.terrainStream?.queue.size,preparing:!!t.preparing},depth,underflow,ms:Math.round(performance.now()-start),cab: texts.filter(x=>x.includes('CONTROLS')||x.includes('THROTTLE')||x==='undefined')};
  rows.push(row);if(shot)shots[name]=c.toDataURL('image/png');return row;
 };
 frame('approach-cold',true);
 for(let i=0;i<65;i++){
  const prev=captureTrainRenderStep(g);
  for(let j=0;j<3;j++)g.update(.05,{'pad:0':{}});
  r.trainMotionFrame=prepareTrainRenderFrame(g,prev,.5);
  if(i%20===0)frame('ride-'+i,true);else r.draw(g,.05);
  await wait(16);
 }
 // Position on the same station rail, freeze all state and wait for worker
 // completions; then blank exactly the train and rail cache canvases rendered
 // in that frame, as a restored 2D context would be after backing loss.
 withRailService(t,'A',s=>{s.distance=dist;s.routeSegments=[{at:-Infinity,route:s.route,offset:0}];});
 Object.assign(p,trainWorld(cars()[0],p.trainRide.x,p.trainRide.y));
 r.trainMotionFrame=null;r.trainScene=null;await wait(200);
 stopRailwayStream(t);t.streamDisabled=true;t.preparing=false;
 for(let i=0;i<6;i++){r.draw(g,.016);await wait(40);}
 vehicleCanvases.clear();railCanvases.clear();phase='collect';const before=frame('station-before-loss',true);
 const sources=[...new Set([...vehicleCanvases,...railCanvases])];
 const rasterCoverage=()=>{
  let trainPixels=0,railPixels=0;
  for(const [canvases,kind] of [[vehicleCanvases,'train'],[railCanvases,'rail']])for(const canvas of canvases){
   const a=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let pixels=0;
   for(let i=3;i<a.length;i+=4)if(a[i]>0)pixels++;
   if(kind==='train')trainPixels+=pixels;else railPixels+=pixels;
  }
  return {trainPixels,railPixels,trainCount:vehicleCanvases.size,railCount:railCanvases.size};
 };
 const fingerprint=rasterCoverage();
 for(const canvas of sources){const pen=canvas.getContext('2d');pen.save();pen.resetTransform();pen.clearRect(0,0,canvas.width,canvas.height);pen.restore();canvas.dispatchEvent(new Event('contextlost'));canvas.dispatchEvent(new Event('contextrestored'));}
 vehicleCanvases.clear();railCanvases.clear();const loss=frame('station-after-loss',true),after=rasterCoverage();phase='';
 // Distant renderer should not drop the train while its raster worker job is pending.
 delete t.streamDisabled;const {railwayStream}=await import('./src/railway-stream.mjs');const stream=railwayStream(t);t.preparing=false;const request=stream.request.bind(stream);stream.request=(kind,...args)=>kind==='car'?undefined:request(kind,...args);phase='distant';r.cameraOverride={x:p.x,y:p.y,zoom:.15};r.cameraZoomFloor=.1;r.trainScene=null;r.camera={x:p.x,y:p.y,zoom:.15};const distantBefore=frame('distant-train',true);r.cameraOverride=null;
 const promptClean=rows.every(row=>row.cab.every(x=>x!=='undefined')&&row.cab.some(x=>x.includes('CONTROLS')));
 const lossRecovered=fingerprint.trainPixels>0&&fingerprint.railPixels>0&&after.trainPixels>=fingerprint.trainPixels*.93&&after.railPixels>=fingerprint.railPixels*.93;
 const distantVisible=distantBefore.distantDraws>0&&distantBefore.camera.zoom<.18;
 stopRailwayStream(t);
 return {origin:{x:origin.x,y:origin.y},rows,loss:{fingerprint,after,blanked:sources.length,before,afterFrame:loss},lossRecovered,promptClean,distantVisible,shots};
}
