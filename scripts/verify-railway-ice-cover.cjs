const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root,tag=process.env.WILDBOUND_TEST_TAG||'source';
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{env,cwd:root,encoding:'utf8',timeout:180000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-rail-ice-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:880,height:650,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];
 w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),160000);
 try{
  await w.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  const output=path.join(root,'test-output','railway-ice-cover-'+tag);fs.mkdirSync(output,{recursive:true});
  for(const image of result.images)fs.writeFileSync(path.join(output,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,metrics:result.metrics,images:result.images.map(i=>i.name),errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {nativeWildIceDepthAt,nativeWildIceSubstrateDepthAt,hitNativeWildIce}=await import('./src/wild-native-biomes.mjs');
 const {waterAt}=await import('./src/environment.mjs'),{wildIceMeltAt,wildIceRenderPatches,hitWildIce,WILD_ICE_BREAK_HITS}=await import('./src/wild-ice-heat.mjs');
 const {ICE_CELL}=await import('./src/ice-thermal.mjs'),{wildIceRailAt,wildIceOverheadAt,wildIceIndoorFloorAt}=await import('./src/wild-ice-rail-cover.mjs');
 const {stationHardscapeHeightAt}=await import('./src/railway-station.mjs'),{sampleTrainRoute}=await import('./src/train-track.mjs');
 const {updateTrainWater}=await import('./src/train-test.mjs'),{HOGSMEADE_BUILDINGS}=await import('./src/hogsmeade-layout.mjs');
 const {prepareWaterSurface}=await import('./src/water-surface.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Ice explorer');g.start();g.persist=()=>{};g.onSound=()=>{};
 const assets=wildboundPolishTest.assets;g.spriteLibrary=assets.library;
 enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 const c=document.createElement('canvas');c.width=880;c.height=650;c.style.cssText='position:fixed;inset:0;width:880px;height:650px';document.body.append(c);const r=new Renderer(c,assets);r.dynamicShadows=false;
 const checks=[],images=[],metrics={},ok=(label,v)=>{if(!v)throw Error(label+' '+JSON.stringify({x:p.x,y:p.y,swimming:p.swimming,under:p.underWildIce,bridge:p.underBridge,breath:p.breath,depth:p.diveDepth}));checks.push(label);};
 const place=q=>Object.assign(p,{x:q.x,y:q.y,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,underBridge:false,trainDeck:false,trainGround:0,diveDepth:0,breath:20,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0,ui:null});
 const tick=(n,input={})=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.05,{keyboard:input});}};
 const patch=a=>wildIceRenderPatches(t).find(v=>a.x>=v.x&&a.x<v.x+ICE_CELL&&a.y>=v.y&&a.y<v.y+ICE_CELL);
 function capture(name,q=p,zoom=1.65){r.cameraOverride={x:q.x,y:q.y,zoom};Object.assign(r.camera,r.cameraOverride);r.trainScene=null;r.draw(g,.016);r.trainScene=null;r.draw(g,.016);images.push({name,data:c.toDataURL('image/png')});}
 function screenWindow(x,y){const cx=Math.round(c.width*x/880),cy=Math.round(c.height*y/650);return Array.from(r.ctx.getImageData(cx-4,cy-4,8,8).data);}
 for(let tries=0;tries<30&&!prepareWaterSurface();tries++)await new Promise(res=>setTimeout(res,80));
 const q=sampleTrainRoute(t.route,7632),n={x:-Math.sin(q.a),y:Math.cos(q.a)};
 const center=(x,y)=>({x:Math.floor(x/ICE_CELL)*ICE_CELL+ICE_CELL/2,y:Math.floor(y/ICE_CELL)*ICE_CELL+ICE_CELL/2});
 const start=center(q.x-50*n.x,q.y-50*n.y);
 ok('Frostmere stock rail covers actual connected deep lake',wildIceRailAt(t,q.x,q.y)&&nativeWildIceSubstrateDepthAt(t,q.x,q.y)==='water'&&nativeWildIceDepthAt(t,q.x,q.y)===null);
 place(start);p.equipment.hand1=p.equipment.hand2=null;
 for(let i=0;i<WILD_ICE_BREAK_HITS;i++)hitNativeWildIce(t,p.x,p.y);
 updateTrainWater(t,p);ok('near uncovered opening permits surface swim',p.swimming&&!p.underWildIce&&wildIceMeltAt(t,p.x,p.y));capture('01-open-near-rail');
 for(let i=0;i<60&&((p.x-q.x)*n.x+(p.y-q.y)*n.y)<-3;i++)tick(1,{...n,attack:true});
 ok('actual input swims under railway without losing oxygen state',wildIceRailAt(t,p.x,p.y)&&p.swimming&&p.underWildIce&&p.underBridge);capture('02-under-track');
 const under={x:p.x,y:p.y},breath=p.breath,before=JSON.stringify(patch(under)??null);
 for(let i=0;i<12;i++){tick(2,{jump:true});tick(1);}
 ok('repeated jump input under rails neither opens ice nor launches',p.swimming&&p.underWildIce&&!p.jumpHeight&&JSON.stringify(patch(under)??null).replace(/"remaining":[0-9.]+/,'"remaining":0')===before.replace(/"remaining":[0-9.]+/,'"remaining":0'));
 ok('covered swimmer continues consuming breath',p.breath<breath&&p.diveDepth>=.65);
 for(let i=0;i<70&&(wildIceRailAt(t,p.x,p.y)||nativeWildIceDepthAt(t,p.x,p.y)!=='water');i++)tick(1,n);
 ok('player swam to connected far side using ordinary directional input',!wildIceRailAt(t,p.x,p.y)&&p.swimming&&p.underWildIce&&((p.x-q.x)*n.x+(p.y-q.y)*n.y)>25);
 capture('03-far-side-under-ice');
 for(let i=0;i<WILD_ICE_BREAK_HITS;i++){tick(2,{jump:true});tick(1);}
 ok('ten far-side presses break only uncovered ice and surface swimmer',p.swimming&&!p.underWildIce&&wildIceMeltAt(t,p.x,p.y));
 tick(20);ok('uncovered opening permits breath recovery',p.diveDepth<.12);capture('04-far-side-escape');
 const station={x:7666.812331779271,y:4270.04291433162};
 ok('real Frostmere station platform deck remains above deep ice',stationHardscapeHeightAt(t.design,station.x,station.y)>0&&wildIceOverheadAt(t,station.x,station.y)&&nativeWildIceSubstrateDepthAt(t,station.x,station.y)==='water');
 place({x:station.x+120,y:station.y-80});capture('05-platform-intact',station,2.2);capture('05b-platform-stable',station,2.2);const pixelsBefore=screenWindow(270,470),edgeBefore=screenWindow(175,500);
 const sc=center(station.x,station.y);let opened=0;
 // Seed only the immutable water volume. This deliberately forces the
 // overlap fixture even though gameplay strikes are protected by the deck.
 for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){const x=sc.x+dx*ICE_CELL,y=sc.y+dy*ICE_CELL,depth=nativeWildIceSubstrateDepthAt(t,x,y);if(!depth)continue;for(let i=0;i<WILD_ICE_BREAK_HITS;i++)hitWildIce(t,x,y,depth);opened++;}
 ok('forced under-deck opening fixture contains actual water tile',opened>4&&wildIceMeltAt(t,station.x,station.y));
 capture('06-platform-over-open-lake',station,2.2);const pixelsAfter=screenWindow(270,470),edgeAfter=screenWindow(175,500);
 metrics.platformPixelDelta=pixelsAfter.reduce((sum,v,i)=>sum+Math.abs(v-pixelsBefore[i]),0)/pixelsAfter.length;
 metrics.exposedLakePixelDelta=edgeAfter.reduce((sum,v,i)=>sum+Math.abs(v-edgeBefore[i]),0)/edgeAfter.length;
 ok('actual platform raster stays unchanged over melted cell '+metrics.platformPixelDelta,metrics.platformPixelDelta<8);
 ok('exposed lake edge visibly changes in same scene '+metrics.exposedLakePixelDelta,metrics.exposedLakePixelDelta>15);
 place(station);updateTrainWater(t,p);ok('walker remains dry on deck above deliberately opened cell',!p.swimming&&!p.underWildIce&&p.trainGround>0&&waterAt(g,p.x,p.y)==='grass');
 p.swimming=true;p.diveDepth=.8;updateTrainWater(t,p);ok('swimmer remains under platform above opened water',p.swimming&&p.underWildIce&&p.underBridge);
 const broom=HOGSMEADE_BUILDINGS[0];place(broom);p.equipment.hand1='torch';capture('07-broomsticks-before',broom,2.1);tick(30);
 ok('real indoor torch cannot melt Three Broomsticks wooden floor',wildIceIndoorFloorAt(t,p.x,p.y)&&!wildIceMeltAt(t,p.x,p.y)&&!p.swimming&&waterAt(g,p.x,p.y)==='grass'&&!patch(p));capture('08-broomsticks-lit',broom,2.1);
 return {checks,metrics,images};
}
