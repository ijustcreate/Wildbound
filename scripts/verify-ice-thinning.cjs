const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{env,cwd:root,encoding:'utf8',timeout:150000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-lightsaber-heat-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:720,height:540,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),120000);
 try{
  await w.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  const output=path.join(root,'test-output','ice-thinning');fs.mkdirSync(output,{recursive:true});
  for(const image of result.images)fs.writeFileSync(path.join(output,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,images:result.images.map(i=>i.name),errors}));
  clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1);}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {nativeWildTile}=await import('./src/wild-native-biomes.mjs');
 const {wildIceRenderPatches,wildIceMeltAt}=await import('./src/wild-ice-heat.mjs');
 const {drawIceDamagePatches}=await import('./src/wild-ice-lake-art.mjs');
 const assets=wildboundPolishTest.assets,g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Thinning QA');
 g.start();g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;
 enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 const c=document.createElement('canvas');c.width=720;c.height=540;c.style.cssText='position:fixed;inset:0;width:720px;height:540px';document.body.append(c);const r=new Renderer(c,assets);r.dynamicShadows=false;
 const checks=[],images=[],ok=(m,v)=>{if(!v)throw Error(m);checks.push(m)};
 const place=(point)=>Object.assign(p,{...point,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0,ui:null});
 const tick=(n)=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.05,{keyboard:{}})}};
 const capture=(name)=>{r.cameraOverride={x:p.x,y:p.y,zoom:2.5};r.trainScene=null;r.draw(g,.016);images.push({name,data:c.toDataURL('image/png')});};
 const local=()=>wildIceRenderPatches(t).filter(v=>v.heat&&v.thinning>0);
 place({x:9208,y:5912});p.equipment.hand1='energy_blade_blue';p.energyBladeItem='energy_blade_blue';p.energyBladeActive=false;tick(16);
 ok('stowed blade has no darkening',local().length===0);capture('01-stowed');
 p.energyBladeActive=true;tick(17);
 const early=local();ok('nearby ice visually thins before opening',early.length>0&&early.every(v=>v.progress>0&&v.progress<1));capture('02-thinning-early');
 tick(16);const late=local();ok('actual progress increases before opening',late.length>0&&Math.max(...late.map(v=>v.progress))>Math.max(...early.map(v=>v.progress)));
 ok('only local near-footprint tiles are tinted',late.every(v=>Math.hypot(v.x+8-p.x,v.y+8-p.y)<22));
 ok('melt radius remains larger than visible tint radius',wildIceRenderPatches(t).filter(v=>v.heat).length>late.length);
 capture('03-thinning-late');
 const bounds={left:p.x-64,right:p.x+64,top:p.y-64,bottom:p.y+64};const overlay=document.createElement('canvas');overlay.width=overlay.height=128;const ctx=overlay.getContext('2d');ctx.fillStyle='#9eb6be';ctx.fillRect(0,0,128,128);ctx.translate(-bounds.left,-bounds.top);
 const n=drawIceDamagePatches(ctx,g,t,bounds,late);ok('actual renderer draws only tinted patches',n===late.length);const pixels=ctx.getImageData(0,0,128,128).data;ok('native renderer darkens intact texture',pixels.some((v,i)=>i%4===0&&v<158));
 p.energyBladeActive=false;tick(17);ok('tint fades away after blade retracts',local().length===0&&!wildIceMeltAt(t,p.x,p.y));capture('04-cooling');
 p.energyBladeActive=true;tick(48);ok('heating still opens ice at normal timing',wildIceMeltAt(t,p.x,p.y));capture('05-melted');
 return {checks,images};
}