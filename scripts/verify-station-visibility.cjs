if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:require('node:path').resolve(__dirname,'..'),env,encoding:'utf8',timeout:180000});
 process.stdout.write(r.stdout||'');process.stderr.write(r.stderr||'');if(r.error)console.error(r.error);process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'..');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-station-view-')));
app.commandLine.appendSwitch('mute-audio');
const timeout=setTimeout(()=>app.exit(1),120000);
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:900,height:650,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
  await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript(`(async()=>{
   window.requestAnimationFrame=()=>0;
   const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
   const {enterWildLands}=await import('./src/wild-lands.mjs');
   const {railwayStations}=await import('./src/railway-station.mjs');
   const {stopRailwayStream}=await import('./src/railway-stream.mjs');
   const {drawTrainTest}=await import('./src/train-world-art.mjs');
   const worker=window.Worker,now=Date.now,stamp=now();Date.now=()=>stamp;window.Worker=class{postMessage(){}terminate(){}};
   try{
    const assets=wildboundPolishTest.assets,g=new Game(()=>.5,{deferWorld:true});
    g.addPlayer('keyboard','Station view probe');g.start();g.persist=()=>{};g.spriteLibrary=assets.library;
    if(!enterWildLands(g).ok)throw Error('Wild Lands entry failed');
    const t=g.trainTest,world=railwayStations(t.design).find(w=>w.station.visualId==='east');
    if(!world)throw Error('East Forest station missing');
    const origin=world._stationContext||world.station;
    Object.assign(g.players[0],{x:world.station.x,y:world.station.y+160,trainRide:null});
    t.noticeUntil=0;
    const canvas=document.createElement('canvas');canvas.style.cssText='position:fixed;inset:0;width:900px;height:650px';document.body.append(canvas);
    const r=new Renderer(canvas,assets);r.dynamicShadows=false;
    const images=[],native=r.ctx.drawImage.bind(r.ctx);
    r.ctx.drawImage=(img,...args)=>{if(args.length===4&&args[0]===origin.x-800&&args[1]===origin.y-800&&args[2]===1600&&args[3]===1600)images.push(img);return native(img,...args)};
    const frame=()=>{r.trainScene=null;r.cameraOverride={x:origin.x,y:origin.y,zoom:.24};drawTrainTest(r,g,.016)};
    frame();
    const first=images.at(-1),cold=!!first;
    frame();
    const reused=images.at(-1)===first&&images.length>=2;
    const pixelCount=first?.getContext?Array.from(first.getContext('2d').getImageData(0,0,160,160).data).filter((v,i)=>i%4===3&&v>0).length:0;
    const key=[...(t.terrainStream?.queue||[])].find(([,job])=>job.kind==='station'&&job.args.origin.x===origin.x&&job.args.origin.y===origin.y)?.[0];
    let workerReady=false,missingWorkerWorld=false;
    if(key&&first){t.terrainStream.ready.set(key,true);frame();missingWorkerWorld=images.at(-1)===first;const bitmap=await createImageBitmap(first);t.terrainStream.ready.set(key,bitmap);frame();workerReady=images.at(-1)===bitmap;}
    stopRailwayStream(t);
    return {station:world.station.name,cold,reused,pixelCount,queued:!!key,workerReady,missingWorkerWorld};
   }finally{window.Worker=worker;Date.now=now}
  })()`);
  console.log(JSON.stringify({result,errors}));
  clearTimeout(timeout);app.exit(result.cold&&result.reused&&result.pixelCount>100&&result.queued&&result.workerReady&&result.missingWorkerWorld&&!errors.length?0:1);
 }catch(e){console.error(e.stack,errors);app.exit(1)}
});
