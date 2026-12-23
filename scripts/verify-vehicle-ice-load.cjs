const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{env,cwd:root,encoding:'utf8',timeout:240000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-vehicle-ice-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:720,height:540,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];
 w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),220000);
 try{
  await w.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  const output=path.join(root,'test-output','vehicle-ice-load',target===root?'source':'packaged');fs.mkdirSync(output,{recursive:true});
  for(const image of result.images)fs.writeFileSync(path.join(output,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  const report={target,checks:result.checks,images:result.images.map(i=>i.name),errors};fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {nativeWildIceDepthAt}=await import('./src/wild-native-biomes.mjs');
 const {waterAt}=await import('./src/environment.mjs'),{wildIceMeltDepthAt,wildIceRenderPatches}=await import('./src/wild-ice-heat.mjs');
 const {usePortableVanKey,tickHovercarPlayer,nearHovercar}=await import('./src/museum-hovercar.mjs');
 const {give}=await import('./src/items.mjs'),{sampleTrainRoute}=await import('./src/train-track.mjs');
 const {wildIceSurfaceProtectedAt,wildIceRailAt}=await import('./src/wild-ice-rail-cover.mjs');
 const {tickVehicleEffects}=await import('./src/house-vehicles.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Ice motorist');g.start();g.persist=()=>{};g.onSound=()=>{};
 const assets=wildboundPolishTest.assets;g.spriteLibrary=assets.library;
 enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 const c=document.createElement('canvas');c.width=900;c.height=620;c.style.cssText='position:fixed;inset:0;width:900px;height:620px';document.body.append(c);const r=new Renderer(c,assets);r.dynamicShadows=false;
 const checks=[],images=[],ok=(label,v)=>{if(!v)throw Error(label);checks.push(label);};
 const place=(a,x,y)=>Object.assign(a,{x,y,faceX:1,faceY:0,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0,ui:null,invuln:999});
 const tick=(n,input={})=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.05,{keyboard:input});}};
 function shot(name,x=p.x,y=p.y){r.cameraOverride={x,y,zoom:1.2};r.trainScene=null;r.draw(g,.016);images.push({name,data:c.toDataURL('image/png')});}
 place(p,8500,2570);p.equipment.hand1=p.equipment.hand2=null;
 ok('native Frostmere deep ice',nativeWildIceDepthAt(t,p.x,p.y)==='water');
 give(p.inventory,'mystery_machine_key',1);
 const index=p.inventory.findIndex(i=>i?.type==='mystery_machine_key');
 ok('actual portable vehicle summon',usePortableVanKey(g,p,index));
 const v=g.relicHovercars.find(v=>v.carryItem==='mystery_machine_key');
 ok('van placed on deep frozen ground',v&&nativeWildIceDepthAt(t,v.x,v.y)==='water');
 ok('native van entry',tickHovercarPlayer(g,p,{},true,0)&&p.vehicleId===v.id);
 // Reproduce a vehicle that entered the lake at road speed; from rest on ice
 // the slow van correctly breaks through before it can accelerate.
 v.speed=120;v.engineOn=true;const x0=v.x;tick(45,{y:-1});ok('actual driving across ice '+JSON.stringify({dx:v.x-x0,x:v.x,y:v.y,speed:v.speed,submerging:v.submerging,rider:p.vehicleId,van:v.id,heading:v.heading}),v.x-x0>180&&v.speed>64&&!v.submerging&&p.vehicleId===v.id);
 ok('fast crossing creates no open ice',!wildIceRenderPatches(t).some(c=>c.open));shot('01-fast-crossing',v.x,v.y);
 // Hold still at the committed actual location to test pressure independent of coast/brake timing.
 v.speed=0;v.moving=false;v.engineOn=false;tick(14);
 ok('not prematurely submerged',!v.submerging&&wildIceMeltDepthAt(t,v.x,v.y)==null);
 ok('pressure fatigue visible',wildIceRenderPatches(t).some(c=>!c.open&&c.progress>=.4));shot('02-stressed',v.x,v.y);
 tick(8);ok('one-second slow load creates round opening and enters water',v.submerging&&v.waterEntry.ice&&wildIceMeltDepthAt(t,v.x,v.y)==='water');
 const open=wildIceRenderPatches(t).filter(c=>c.open);
 ok('sparse vehicle footprint covers many fine cells',open.length>20&&open.length<150&&open.every(c=>!wildIceSurfaceProtectedAt(t,c.x+8,c.y+8)));
 tick(16);ok('actual sinking sequence, rider stays seated until safely submerged',v.sink>0&&p.vehicleId===v.id);shot('03-sinking',v.x,v.y);
 tick(65);ok('rider ejected into water in the created opening',v.ridersEjected&&v.sink===1&&p.vehicleId==null&&p.swimming&&waterAt(g,p.x,p.y)==='water');
 ok('sunken portable van no reentry',nearHovercar(g,p)!==v);shot('04-swimmer',v.x,v.y);
 // Actual swimming movement on the surface hole is available, not a blocked car seat.
 const px=p.x,py=p.y;tick(8,{x:1});ok('ejected player retains movement',Math.hypot(p.x-px,p.y-py)>2);
 const route=sampleTrainRoute(t.route,7632);
 ok('real protected track on native frozen water',wildIceRailAt(t,route.x,route.y));
 const parked={id:'rail-test-car',x:route.x,y:route.y,w:96,h:144,speed:0,heading:route.a,seats:{}};
 for(let i=0;i<26;i++){g.time+=.05;t.time+=.05;tickVehicleEffects(g,parked,.05);}
 ok('parked vehicle on actual track cannot fracture protected cell',!parked.submerging&&wildIceMeltDepthAt(t,route.x,route.y)==null);shot('05-protected-rail',route.x,route.y);
 // Test the existing summon/recovery path when a sunk van is recalled to dry ground.
 place(p,8100,2500);ok('recall after sinking',usePortableVanKey(g,p,index));
 ok('one recovered portable vehicle, no duplicate or retained sinking state',g.relicHovercars.filter(q=>q.carryItem==='mystery_machine_key').length===1&&v.sink===0&&!v.submerging&&v.occupiable!==false);
 return {checks,images};
}
