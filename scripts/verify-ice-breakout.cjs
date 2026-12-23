const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root,baseline=process.argv.includes('--baseline');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio',...process.argv.slice(2)],{env,cwd:root,encoding:'utf8',timeout:180000});
 console.log(r.stdout||'',r.stderr||'',r.error||'',r.status,r.signal);process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-ice-organic-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:900,height:650,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);console.log(e.message)});
 const timer=setTimeout(()=>{console.error('native timeout');app.exit(1)},155000);
 try{
  await w.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')('+JSON.stringify(baseline)+')');
  const output=path.join(root,'test-output','ice-breakout-'+(baseline?'alpha206-before':'candidate'));fs.mkdirSync(output,{recursive:true});
  for(const image of result.images)fs.writeFileSync(path.join(output,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,metrics:result.metrics,output,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(baseline){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {nativeWildIceDepthAt,nativeWildIceSubstrateDepthAt,tickNativeWildIceHeat,hitNativeWildIce}=await import('./src/wild-native-biomes.mjs');
 const {wildIceMeltAt,wildIceRenderPatches}=await import('./src/wild-ice-heat.mjs'),{updateTrainWater}=await import('./src/train-test.mjs');
 const {sampleTrainRoute}=await import('./src/train-track.mjs'),{wildIceRailAt,wildIceSurfaceProtectedAt}=await import('./src/wild-ice-rail-cover.mjs');
 const {stationHardscapeHeightAt}=await import('./src/railway-station.mjs');
 const {prepareWaterSurface}=await import('./src/water-surface.mjs'),assets=wildboundPolishTest.assets;
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Ice breakout QA');g.start();g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;enterWildLands(g,{persistent:true});
 const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 const canvas=document.createElement('canvas');canvas.width=900;canvas.height=650;canvas.style.cssText='position:fixed;inset:0;width:900px;height:650px';document.body.append(canvas);const r=new Renderer(canvas,assets);r.dynamicShadows=false;
 const checks=[],images=[],metrics={},ok=(label,v)=>{if(!v)throw Error(label+JSON.stringify({x:p.x,y:p.y,swimming:p.swimming,under:p.underWildIce,dive:p.diveDepth,open:wildIceRenderPatches(t).filter(v=>v.open).length}));checks.push(label);};
 const place=(a,x,y,diving=true)=>{Object.assign(a,{x,y,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:diving,underWildIce:false,underBridge:false,trainDeck:false,trainGround:0,diveDepth:diving?(baseline?.8:.65):0,breath:20,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0,ui:null});a.equipment.hand1=a.equipment.hand2=null;};
 const tick=(n,input={})=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.05,{keyboard:input});}};const impact=()=>{tick(2,{jump:true});tick(1);};
 const snap=n=>Math.floor(n/16)*16+8,nine=(x,y)=>Array.from({length:9},(_,i)=>[x+((i%3)-1)*16,y+(Math.floor(i/3)-1)*16]);
 const capture=(name,q=p,zoom=3)=>{r.cameraOverride={x:q.x,y:q.y,zoom};Object.assign(r.camera,r.cameraOverride);for(let i=0;i<10;i++){r.trainScene=null;r.draw(g,.016);}images.push({name,data:canvas.toDataURL('image/png')});};
 for(let i=0;i<30&&!prepareWaterSurface();i++)await new Promise(res=>setTimeout(res,80));
 const x=8792,y=2584;place(p,x,y);updateTrainWater(t,p);ok('actual diver is beneath intact deep lake',p.underWildIce&&p.swimming&&nine(x,y).every(([a,b])=>nativeWildIceDepthAt(t,a,b)==='water'));
 if(!baseline){
  capture('00a-ceiling-depth');
  tick(16,{attack:true});ok('held dive reaches deeper water',p.diveDepth===1&&p.underWildIce);capture('00b-deep-dive');
  const {drawUnderWildIceSwimmer}=await import('./src/wild-ice-lake-art.mjs');
  const stamp=document.createElement('canvas');stamp.width=stamp.height=120;const pen=stamp.getContext('2d');
  const count=(depth)=>{pen.clearRect(0,0,120,120);drawUnderWildIceSwimmer(pen,{...p,x:60,y:60,diveDepth:depth},0,48);const data=pen.getImageData(0,0,120,120).data;let n=0;for(let i=3;i<data.length;i+=4)if(data[i])n++;return n;};
  metrics.swimmerPixels={ceiling:count(.65),deep:count(1)};ok('deep silhouette occupies much less area',metrics.swimmerPixels.deep<metrics.swimmerPixels.ceiling*.55);
  impact();ok('deep jump does not crack or open ice',p.diveDepth>.65&&!wildIceRenderPatches(t).length);tick(12);ok('released dive rises fully to ceiling',p.diveDepth===.65);
 }
 for(let i=1;i<=10;i++){impact();if(i<10){ok('ceiling press '+i+' does not open or launch',p.underWildIce&&!p.jumpHeight&&!wildIceMeltAt(t,x,y));const crack=wildIceRenderPatches(t).find(v=>v.x===x-8&&v.y===y-8);ok('one fatigue increment per distinct press '+i,crack?.progress===i/10);if(i===9)capture('01-ninth-press-intact');}}
 ok('tenth actual jump breaks out without jumping above ice',p.swimming&&!p.underWildIce&&!p.jumpHeight);tick(24);ok('swimmer breathes on the surface',p.diveDepth<.12);capture('02-upward-breakout');
 const opened=wildIceRenderPatches(t).filter(v=>v.open);metrics.initialCells=opened.length;metrics.bounds={w:Math.max(...opened.map(v=>v.x+16))-Math.min(...opened.map(v=>v.x)),h:Math.max(...opened.map(v=>v.y+16))-Math.min(...opened.map(v=>v.y))};
 if(!baseline){
  ok('initial upward hole is a contiguous moderate 32 by 32 cell cluster',metrics.initialCells===4&&metrics.bounds.w===32&&metrics.bounds.h===32);
  const q=g.addPlayer('pad:0','Companion diver');const neighbor=opened.find(v=>v.x!==x-8||v.y!==y-8);place(q,neighbor.x+8,neighbor.y+8);updateTrainWater(t,q);ok('second swimmer surfaces in neighboring part of same new breakout',q.swimming&&!q.underWildIce);tick(24);ok('second swimmer recovers breath',q.diveDepth<.12);place(q,x+96,y,false);
  // Ten actual independent landings above the adjacent intact ice.
  const dry={x:x+96,y:y+96};
  place(p,dry.x,dry.y,false);for(let i=1;i<=10;i++){
   Object.assign(p,{jumpHeight:18,jumpVelocity:-90,jumpPeakHeight:18,jumpAge:.2,landTime:0,groundHeight:0});
   for(let j=0;j<30&&p.jumpHeight;j++)tick(1);
   ok('surface landing '+i+' completes',!p.jumpHeight);
   if(i<10)ok('surface ice remains intact before tenth hit',!wildIceMeltAt(t,dry.x,dry.y));
  }
  const side=wildIceRenderPatches(t).filter(v=>v.open&&Math.abs(v.x-dry.x)<35&&Math.abs(v.y-dry.y)<35);
  metrics.surfaceCells=side.length;metrics.surfaceBounds={w:Math.max(...side.map(v=>v.x+16))-Math.min(...side.map(v=>v.x)),h:Math.max(...side.map(v=>v.y+16))-Math.min(...side.map(v=>v.y))};
  ok('surface and ceiling openings use the same moderate dimensions',side.length===4&&metrics.surfaceBounds.w===32&&metrics.surfaceBounds.h===32&&p.swimming);
  const cracks=wildIceRenderPatches(t).filter(v=>!v.open&&!v.heat);ok('open holes retain irregular decaying rim cracks',cracks.length>=8&&new Set(cracks.map(v=>v.progress)).size>=2);
  metrics.rimCracks=cracks.length;capture('02b-surface-break-in');
  place(p,x,y);p.diveDepth=0;p.underWildIce=false;updateTrainWater(t,p);
  for(let i=0;i<160;i++){t.time+=.15;tickNativeWildIceHeat(g);}ok('breakout edge refreezes before occupied centre',wildIceMeltAt(t,x,y)&&nine(x,y).filter(([a,b])=>wildIceMeltAt(t,a,b)).length<4);capture('03-edge-refreeze');
  for(let i=0;i<100;i++){t.time+=.15;tickNativeWildIceHeat(g);}ok('occupied centre does not trap surface swimmer',wildIceMeltAt(t,x,y));p.diveDepth=.8;for(let i=0;i<100;i++){t.time+=.15;tickNativeWildIceHeat(g);}updateTrainWater(t,p);ok('fully submerged swimmer eventually permits closure and stays safely underneath',p.underWildIce&&p.swimming&&!wildIceMeltAt(t,x,y));
  const find=(center,predicate)=>{for(let dy=-6;dy<=6;dy++)for(let dx=-6;dx<=6;dx++){const x=snap(center.x)+dx*16,y=snap(center.y)+dy*16;if(nativeWildIceDepthAt(t,x,y)!=='water')continue;const protectedCells=nine(x,y).filter(([a,b])=>predicate(a,b)&&nativeWildIceSubstrateDepthAt(t,a,b)==='water');if(protectedCells.length&&nine(x,y).filter(([a,b])=>nativeWildIceDepthAt(t,a,b)).length>=3)return{x,y,protectedCells};}return null;};
  const rail=sampleTrainRoute(t.route,7632),nearRail=find(rail,(a,b)=>wildIceRailAt(t,a,b));const station={x:7666.812331779271,y:4270.04291433162},nearDeck=find(station,(a,b)=>stationHardscapeHeightAt(t.design,a,b)>0);
  for(const [name,point]of [['rail',nearRail],['platform',nearDeck]]){ok('located actual '+name+' adjacent deep ice',point);place(p,point.x,point.y);updateTrainWater(t,p);for(let i=0;i<10;i++)impact();ok(name+' side breakout surfaces player',p.swimming&&!p.underWildIce);ok(name+' surface remains protected across neighboring cells',point.protectedCells.every(([a,b])=>!wildIceMeltAt(t,a,b)));metrics[name+'Protected']=point.protectedCells.length;metrics[name+'Open']=nine(point.x,point.y).filter(([a,b])=>wildIceMeltAt(t,a,b)).length;ok(name+' side opening still wider than one cell',metrics[name+'Open']>1);capture('04-'+name+'-escape',point,2.3);}
 }
 return {checks,images,metrics};
}