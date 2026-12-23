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
  const output=path.join(root,'test-output','water-landing-'+(baseline?'alpha207-before':'candidate'));fs.mkdirSync(output,{recursive:true});
  for(const image of result.images)fs.writeFileSync(path.join(output,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,metrics:result.metrics,output,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(baseline){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const ice=await import('./src/wild-native-biomes.mjs'),{waterAt}=await import('./src/environment.mjs');
 const {wildIceRenderPatches}=await import('./src/wild-ice-heat.mjs');
 const {drawIceDamagePatches}=await import('./src/wild-ice-lake-art.mjs'),{WaterInteractionRenderer}=await import('./src/water-interactions.mjs');
 const {prepareWaterSurface}=await import('./src/water-surface.mjs'),assets=wildboundPolishTest.assets;
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Water impact QA');g.start();g.persist=()=>{};const sound=[];g.onSound=id=>sound.push(id);g.spriteLibrary=assets.library;enterWildLands(g,{persistent:true});
 const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 const canvas=document.createElement('canvas');canvas.width=900;canvas.height=650;canvas.style.cssText='position:fixed;inset:0;width:900px;height:650px';document.body.append(canvas);const r=new Renderer(canvas,assets);r.dynamicShadows=false;
 const checks=[],images=[],metrics={},ok=(label,v)=>{if(!v)throw Error(label+' '+JSON.stringify({x:p.x,y:p.y,swimming:p.swimming,under:p.underWildIce,jump:p.jumpHeight,land:p.landTime,effects:g.effects,water:waterAt(g,p.x,p.y),sounds:sound}));checks.push(label);};
 const place=(x,y)=>{Object.assign(p,{x,y,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,underBridge:false,trainDeck:false,trainGround:0,diveDepth:0,breath:20,jumpHeight:18,jumpVelocity:-90,jumpPeakHeight:18,jumpAge:.2,groundHeight:0,slideX:0,slideY:0,landTime:0,ui:null});p.equipment.hand1=p.equipment.hand2=null;g.effects=[];sound.length=0;};
 const tick=(n,input={})=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.05,{keyboard:input});}};const land=()=>{for(let i=0;i<30&&p.jumpHeight;i++)tick(1);ok('actual downward contact reaches surface',p.jumpHeight===0);};
 const capture=(name,zoom=3)=>{r.cameraOverride={x:p.x,y:p.y,zoom};Object.assign(r.camera,r.cameraOverride);for(let i=0;i<6;i++){r.trainScene=null;r.draw(g,.016);}images.push({name,data:canvas.toDataURL('image/png')});};
 const contacts=()=>g.effects.filter(e=>e.particle==='jump-splash'),sounds=()=>sound.filter(s=>s==='splash').length;
 for(let i=0;i<30&&!prepareWaterSurface();i++)await new Promise(res=>setTimeout(res,80));
 const x=8792,y=2584,shallow={x:9200,y:5712};for(let i=0;i<10;i++)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)ice.hitNativeWildIce(t,x+dx*16,y+dy*16);
 for(let i=0;i<10;i++)ice.hitNativeWildIce(t,shallow.x,shallow.y);
 place(x,y);land();metrics.deepCount=contacts().length;metrics.deepSound=sounds();if(!baseline){ok('deep melted ice emits one actual impact and sound',contacts().length===1&&sounds()===1&&p.swimming);}
 tick(3);capture('01-deep-ice-landing');const deep=contacts()[0];
 if(!baseline){
  const saved=g.effects;const tile=()=>{const c=document.createElement('canvas');c.width=c.height=96;const pen=c.getContext('2d',{willReadFrequently:true});pen.translate(48-x,48-y);drawIceDamagePatches(pen,g,t,{left:x-48,right:x+48,top:y-48,bottom:y+48},wildIceRenderPatches(t));return {pixels:pen.getImageData(0,0,96,96).data,url:c.toDataURL('image/png')};};
  g.effects=[];const before=tile();g.effects=[deep];const after=tile();g.effects=saved;let diff=0,outside=0;
  for(let py=0;py<96;py++)for(let px=0;px<96;px++){const i=(py*96+px)*4;if([0,1,2,3].some(k=>Math.abs(before.pixels[i+k]-after.pixels[i+k])>3)){diff++;if(Math.abs(px-48)>=24||Math.abs(py-48)>=24)outside++;}}
  metrics.clippedRipplePixels=diff;metrics.outsideWetPixels=outside;ok('native water-only render shows visible impact ring inside actual hole',diff>15&&outside===0);images.push({name:'02-water-ripple-only',data:after.url});
  tick(6);ok('standing swimmer does not repeat impact or sound',sounds()===1);p.jumpCooldown=0;tick(1,{jump:true});ok('actual jump from open water begins',p.jumpHeight>0);land();ok('landing again emits exactly one additional splash',sounds()===2&&contacts().length>=1);tick(3);capture('03-jump-return');
 }
 place(shallow.x,shallow.y);land();metrics.shallowCount=contacts().length;if(!baseline)ok('shallow melt creates one smaller splash without swimming',contacts().length===1&&sounds()===1&&!p.swimming&&contacts()[0].scale<deep.scale);tick(3);capture('04-shallow-landing');
 for(const [px,py]of [[8920,2584],[9080,6056]]){place(px,py);land();ok('solid ice or dry grass landing has no splash',!contacts().length&&!sounds());}
 const spot={x:11040,y:3040};ok('ordinary Wilds deep water located',waterAt(g,spot.x,spot.y)==='water');
 place(spot.x,spot.y);land();metrics.ordinaryCount=contacts().length;if(!baseline){ok('ordinary water fall splashes once and begins swimming',contacts().length===1&&sounds()===1&&p.swimming);const wr=new WaterInteractionRenderer();p.landTime=0;ok('normal water shader sees actual impact without requiring landTime',wr.collectImpacts(g,()=>true).landings===1);const idx=wr.impactIndex;wr.collectImpacts(g,()=>true);ok('renderer never duplicates same ripple',idx===wr.impactIndex);}
 tick(3);capture('05-ordinary-water-fall',1.65);
 return {checks,metrics,images};
}