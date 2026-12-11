const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),stage=process.argv.includes('--baseline')?'before':'after';
const out=path.join(root,'test-output','wild-aggro',stage);
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wild-aggro-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1100,height:720,webPreferences:{backgroundThrottling:false}});
 const web=win.webContents;web.setAudioMuted(true);
 try{
  await win.loadFile(path.join(process.env.WILDBOUND_VERIFY_APP||root,'index.html'),{query:{tools:'1'}});
  await web.executeJavaScript('('+scene+')()');web.debugger.attach('1.3');
  await web.debugger.sendCommand('Profiler.enable');await web.debugger.sendCommand('Profiler.startPreciseCoverage',{callCount:true,detailed:false});
  const {image,...report}=await web.executeJavaScript('window.runAggroSample()');
  const coverage=await web.debugger.sendCommand('Profiler.takePreciseCoverage');
  report.navigateEnemy=0;report.findPath=0;
  for(const f of coverage.result.find(m=>m.url.endsWith('/navigation.mjs')).functions){
   if(['navigateEnemy','findPath'].includes(f.functionName))report[f.functionName]=f.ranges[0].count;
  }
  report.muted=web.isAudioMuted();fs.writeFileSync(path.join(out,'scene.png'),Buffer.from(image.split(',')[1],'base64'));
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log(report);app.exit(0);
 }catch(e){fs.writeFileSync(path.join(out,'failure.txt'),String(e.stack));app.exit(1);}
});
async function scene(){
 await wildboundBoot.ready;const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;await new Promise(resolve=>raf(resolve));
 window.Worker=undefined;
 const [{Game},{enterWildLands},{Renderer},{tickWildBiomeSpawns,wildBiomeTargets,wildBiomeSafe}]=await Promise.all(['core','wild-lands','render','wild-biome-spawns'].map(s=>import('./src/'+s+'.mjs')));
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Woodland scout');
 g.persist=g.onSound=()=>{};enterWildLands(g,{persistent:true});g.openingBoard=false;const t=g.trainTest;t.preparing=false;t.streamDisabled=true;
 Object.assign(p,{x:6000,y:4800,invuln:100});for(let i=0;i<20;i++){t.time+=.36;tickWildBiomeSpawns(g);}
 const wolf=g.enemies.find(e=>e.kind==='wolf'&&e.wildSpawnKey);if(!wolf)throw Error('Forest wolves missing');
 g.enemies=[];const actors=[];
 for(const [i,radius] of [75,105,156,184,219,248,271,298,330,351,400,510].entries()){
  const angle=i*2.39996,x=p.x+Math.cos(angle)*radius,y=p.y+Math.sin(angle)*radius;
  const e={...structuredClone(wolf),id:g.nextId++,wildSpawnKey:'review-'+i,group:'review-'+i,x,y,homeX:x,homeY:y};g.enemies.push(e);actors.push(e);
 }
 if(wildBiomeSafe(t,p.x,p.y))throw Error('Test point unexpectedly safe');
 const renderer=new Renderer(document.getElementById('game-canvas'),wildboundPolishTest.assets);
 wildboundPolishTest.game=g;wildboundPolishTest.renderer=renderer;wildboundPolishTest.show('play');g.spriteLibrary=wildboundPolishTest.assets.library;
 renderer.cameraOverride={x:p.x,y:p.y,zoom:1.75};renderer.setDynamicShadows(false);renderer.draw(g,.016,{sealCapture:true});
 window.runAggroSample=()=>{
  const eligible=actors.filter(e=>wildBiomeTargets(g,e,[p]).length).length,times=[],drawTimes=[],frameTimes=[];
  for(let i=0;i<90;i++){const start=performance.now();g.time+=1/60;g.tickCombatActors(1/60);const mid=performance.now();
   renderer.draw(g,1/60,{sealCapture:true});const end=performance.now();times.push(mid-start);drawTimes.push(end-mid);frameTimes.push(end-start);}
  const stats=a=>{const first=a[0],sorted=a.slice(1).sort((a,b)=>a-b);return {first,median:sorted[44],p95:sorted[84],worst:Math.max(...a)};};
  return {actors:actors.length,eligible,simulationMs:stats(times),drawMs:stats(drawTimes),combinedCpuMs:stats(frameTimes),image:renderer.canvas.toDataURL()};
 };
}
