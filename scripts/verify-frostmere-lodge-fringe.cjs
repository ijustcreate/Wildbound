const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{env,cwd:root,encoding:'utf8',timeout:150000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-ice-heat-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1040,height:720,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];
 w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),120000);
 try{
  await w.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')('+JSON.stringify(process.env.WILDBOUND_BASELINE==='1')+')');
  const output=path.join(root,'test-output','frostmere-lodge-fringe',process.env.WILDBOUND_BASELINE==='1'?'before':target===root?'after':'packaged');fs.mkdirSync(output,{recursive:true});
  for(const image of result.images)fs.writeFileSync(path.join(output,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,images:result.images.map(i=>i.name),errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});

async function verify(baseline){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {nativeWildTile,nativeWildBiome,nativeWildWorld,nativeWildIceSubstrateDepthAt,nativeWildIceDepthAt,hitNativeWildIce}=await import('./src/wild-native-biomes.mjs');
 const {waterAt}=await import('./src/environment.mjs'),{wildIceMeltAt}=await import('./src/wild-ice-heat.mjs');
 const {wildLandsTrailDistance}=await import('./src/wild-lands-geography.mjs');
 const {sampleTrainRoute}=await import('./src/train-track.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Snow explorer');g.start();g.persist=()=>{};g.onSound=()=>{};
 const assets=wildboundPolishTest.assets;g.spriteLibrary=assets.library;
 enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 const c=document.createElement('canvas');c.width=1040;c.height=720;c.style.cssText='position:fixed;inset:0;width:1040px;height:720px';document.body.append(c);const r=new Renderer(c,assets);r.dynamicShadows=false;
 const checks=[],images=[],ok=(label,v)=>{if(!v)throw Error(label);checks.push(label);};
 const place=(a,point)=>Object.assign(a,{...point,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0,ui:null});
 function capture(name,x,y){r.cameraOverride={x,y,zoom:2.15};r.trainScene=null;r.draw(g,.016);images.push({name,data:c.toDataURL('image/png')});}
 const tick=(n,input={})=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.05,{keyboard:input});}};
 p.equipment.hand1=p.equipment.hand2=null;
 const fringe=[],seam=[],lake=[];
 for(let y=3440;y<=3856;y+=32)for(let x=6576;x<=7088;x+=32){
   if(((x-6832)/270)**2+((y-3648)/210)**2<1&&nativeWildBiome(t.design,x,y)==='ice')fringe.push({x,y,kind:nativeWildTile(t,x,y),depth:nativeWildIceSubstrateDepthAt(t,x,y),wet:waterAt(g,x,y)});
 }
 for(let y=3440;y<=3856;y+=32)for(let x=8176;x<=8688;x+=32){
  if(((x-8432)/250)**2+((y-3648)/210)**2>=1)continue;
  const distance=wildLandsTrailDistance(x,y),kind=nativeWildTile(t,x,y),depth=nativeWildIceSubstrateDepthAt(t,x,y);
  if(distance<110)seam.push({x,y,kind,depth,wet:waterAt(g,x,y)});
  if(distance>140&&depth)lake.push({x,y,kind,depth});
 }
 place(p,{x:7070,y:3620});capture('01-western-lodge',7040,3610);
 place(p,{x:8440,y:3700});capture('02-eastern-lake-path',8440,3750);
 if(baseline){
  ok('baseline west has frozen ground',fringe.some(q=>q.kind==='ice'||q.wet==='shallow'||q.wet==='water'));
  ok('baseline eastern path overlays ice',seam.some(q=>q.kind==='ice'));
 }else {
  ok('entire marked west fringe is dry snow',fringe.length>0&&fringe.every(q=>q.kind==='snow'&&!q.depth&&q.wet==='grass'));
  ok('eastern path buffer is dry snow rather than overlapping ice',seam.length>0&&seam.every(q=>q.kind==='snow'&&!q.depth&&q.wet==='grass'));
  ok('eastern pond core remains actual deep frozen water',lake.some(q=>q.depth==='water'));
  const candidate=fringe.filter(q=>q.x>6890&&q.y>3520&&q.y<3720).find(q=>!g.blocked(q.x,q.y,6)&&!g.blocked(q.x+32,q.y,6));
  ok('dry walkable former fringe',candidate);place(p,candidate);
  p.equipment.hand1='torch';tick(30);
  ok('lit torch never melts former fringe',!p.swimming&&!p.underWildIce&&waterAt(g,p.x,p.y)==='grass'&&!wildIceMeltAt(t,p.x,p.y));
  const start=p.x;tick(7,{x:1});
  ok('real walking across formerly icy ground remains dry',p.x>start+5&&!p.swimming&&!p.underWildIce&&waterAt(g,p.x,p.y)==='grass');
  for(let i=0;i<12;i++)hitNativeWildIce(t,p.x,p.y);
  ok('former fringe cannot crack from landings',!wildIceMeltAt(t,p.x,p.y));
  const preserved=sampleTrainRoute(t.route,7632);
  ok('existing protected rail water preserved',nativeWildIceSubstrateDepthAt(t,preserved.x,preserved.y)==='water'&&!nativeWildIceDepthAt(t,preserved.x,preserved.y));
  ok('authored giant northern lake preserved',nativeWildIceSubstrateDepthAt(t,8792,2568)==='water');
 }
 console.log('FRINGE COUNTS',fringe.length,seam.length,lake.length);
 return {checks,images};
}
