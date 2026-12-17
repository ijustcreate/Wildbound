// One muted Electron process, two complete sets of game modules, identical
// input clocks. The readback is a correctness fence, never a gameplay FPS test.
const {app,BrowserWindow}=require('electron');
const path=require('node:path'),fs=require('node:fs');
const {PNG}=require('pngjs');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'cast-check-')));
app.commandLine.appendSwitch('mute-audio');
async function render(count,aboard){
  await window.wildboundBoot.ready;
  const {Animator}=await import('./src/animation.mjs');
  const {explorerIdleBeat}=await import('./src/explorer-idle.mjs');
  const {drawReedwatchActor}=await import('./src/reedwatch-art.mjs');
  const {REEDWATCH_CAST}=await import('./src/reedwatch-layout.mjs');
  const {DEFAULT_APPEARANCE}=await import('./src/appearance.mjs');
  const {withPlayerPoseCache}=await import('./src/player-motion.mjs');
  const animator=new Animator({}),ctx=document.createElement('canvas').getContext('2d');
  // Install once in this test document. Count only inside the cast draw,
  // excluding boot, PNG encoding and the pause between frames.
  const costs={};
  let measuring=false;
  function instrument(proto,key,field='value'){
    const d=Object.getOwnPropertyDescriptor(proto,key),fn=d?.[field];
    if(!fn)return;
    const row=costs[(field==='value'?'':field+' ')+key]={calls:0,ms:0};
    d[field]=function(...args){
      if(!measuring)return fn.apply(this,args);
      row.calls++;
      const start=performance.now(),result=fn.apply(this,args);
      row.ms+=performance.now()-start;
      return result;
    };
    Object.defineProperty(proto,key,d);
  }
  if(count){
    const proto=CanvasRenderingContext2D.prototype;
    for(const key of ['drawImage','fillRect','translate','rotate','scale','save','restore','resetTransform','setTransform','getTransform','clearRect','fill','stroke','getImageData','putImageData'])instrument(proto,key);
    for(const key of ['fillStyle','globalAlpha','imageSmoothingEnabled','globalCompositeOperation'])instrument(proto,key,'set');
    for(const key of ['shadowOffsetX','shadowOffsetY','shadowBlur','filter'])instrument(proto,key,'get');
    for(const key of ['texImage2D','drawArrays','uniform1f'])instrument(WebGLRenderingContext.prototype,key);
  }
  ctx.canvas.width=960;ctx.canvas.height=400;
  const canvases=new WeakSet(),results=[];
  let allocations=0;
  function track(canvas){
    if(!canvases.has(canvas)){canvases.add(canvas);allocations++;}
  }
  const party=[1,2].map(id=>({id,sprite:'player',x:545+id*160,y:330,hp:10,moving:true,
    faceX:0,faceY:1,appearance:{...DEFAULT_APPEARANCE},equipment:id===1?{head:'greyhaven_starwatch_hat'}:{}}));
  for(let i=0;i<18;i++){
    const t=i/12;
    ctx.clearRect(0,0,960,400);
    animator.scenePass=true;animator.poseHits=0;
    animator.aboardScene=aboard;
    if(aboard)for(const p of party){
      p.moving=false;
      p.speechMouth=i===6?'open':undefined;
      p.trainRide={car:p.id};
      p.explorerIdle=explorerIdleBeat(t,p.id===1?'look':'scuff',t);
    }
    const start=performance.now();
    measuring=i>=3;
    withPlayerPoseCache(()=>{
      for(const p of party){p.step=i*.42;p.x+=1;animator.drawPlayerShadow(ctx,p,t);}
      for(const [j,a] of REEDWATCH_CAST.entries()){
        const actor={...a,x:80+160*(j%6),y:145+190*Math.floor(j/6)};
        if(i===9&&j===1)actor.speechMouth='open';
        drawReedwatchActor(ctx,actor,t,actor,animator);
      }
      for(const p of party)animator.draw(ctx,p,t);
    });
    measuring=false;
    const submit=performance.now()-start;
    for(const v of animator.playerFrames.values())track(v);
    for(const v of animator.residentFrames?.values()||[])track(v.surface);
    results.push({submit,hits:animator.poseHits,png:ctx.canvas.toDataURL().split(',')[1]});
    animator.scenePoses?.clear();animator.localPose=null;animator.scenePass=false;
  }
  return {results,allocations,costs};
}
app.whenReady().then(async()=>{
  const verify=require('./fitted-reference.cjs')();
  const versions=process.argv.slice(-2);
  const w=new BrowserWindow({show:false,webPreferences:{backgroundThrottling:false}});
  w.webContents.setAudioMuted(true);
  const runs=[],timing=[];
  for(const v of versions){
    const dir=v==='source'?root:path.join(root,'dist',v,'Wildbound-win32-x64/resources/app');
    await w.loadFile(path.join(dir,'index.html'),{query:{tools:'1'}});
    const r=await w.webContents.executeJavaScript('('+render.toString()+')('+[process.argv.includes('--counts'),process.argv.includes('--aboard')].join(',')+')');
    const times=r.results.slice(3).map(f=>f.submit).sort((a,b)=>a-b);
    const row={version:v,medianSubmitMs:times[7],idleSurfaces:r.allocations,poseHits:r.results.reduce((a,f)=>a+f.hits,0)};
    console.log(row);
    if(Object.keys(r.costs).length){
      console.table(Object.entries(r.costs).sort((a,b)=>b[1].calls-a[1].calls)
        .map(([op,s])=>({op,calls:s.calls,ms:+s.ms.toFixed(2)})));
      row.costs=r.costs;
    }
    timing.push(row);
    if(process.argv.includes('--sheet'))fs.writeFileSync(path.join(out,'moving-cast-'+path.basename(v)+'.png'),Buffer.from(r.results[8].png,'base64'));
    runs.push(r.results.map(f=>PNG.sync.read(Buffer.from(f.png,'base64')).data));
  }
  let changed=0,visible=0,moving=0;
  for(const [i,a] of runs[0].entries()){
    const b=runs[1][i];
    if(i&&!a.equals(runs[0][i-1]))moving++;
    for(let j=0;j<a.length;j+=4){
      if(a[j+3])visible++;
      if(a.readUInt32LE(j)!==b.readUInt32LE(j))changed++;
    }
  }
  verify();
  const summary={frames:runs[0].length,changed,visible,moving,timing,corrected:process.argv.includes('--fix-reference-tint')};
  fs.writeFileSync(path.join(out,'moving-cast-'+Date.now()+'.json'),JSON.stringify(summary,null,2));
  console.log({frames:runs[0].length,changed,visible,moving});
  w.destroy();app.exit(changed||!visible||moving<17?1:0);
}).catch(e=>{console.error(e);app.exit(1);});
setTimeout(()=>app.exit(2),120000);
