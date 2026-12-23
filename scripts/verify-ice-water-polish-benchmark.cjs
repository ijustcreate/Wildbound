const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const outRoot=path.resolve(__dirname,'..'),root=process.env.WILDBOUND_ICE_BENCH_ROOT||outRoot;
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{env,cwd:root,encoding:'utf8',timeout:150000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-ice-art-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:720,height:540,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];
 w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),140000);
 try{
  await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  const output=path.join(outRoot,'test-output','ice-water-polish-benchmark',process.env.WILDBOUND_ICE_BENCH_LABEL||'candidate');fs.mkdirSync(output,{recursive:true});
  for(const image of result.images)fs.writeFileSync(path.join(output,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,images:result.images.map(i=>i.name),shader:result.shader,metrics:result.metrics,muted:w.webContents.isAudioMuted(),errors},null,2));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const [{Game},{Renderer},{enterWildLands},{stopRailwayStream},{nativeWildIceDepthAt,hitNativeWildIce},{drawWildIceLakeDamage},{prepareWaterSurface,waterShaderStatus}]=await Promise.all([
 import('./src/core.mjs'),import('./src/render.mjs'),import('./src/wild-lands.mjs'),import('./src/railway-stream.mjs'),import('./src/wild-native-biomes.mjs'),import('./src/wild-ice-lake-art.mjs'),import('./src/water-surface.mjs')]);
 const assets=wildboundPolishTest.assets,g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Ice explorer');g.environment='ice';g.start();g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;g.bloom=3;g.enemies=[];enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);
 const deep={x:8784,y:2576};Object.assign(p,{...deep,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:true,underWildIce:false,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0,ui:null});
 const c=Object.assign(document.createElement('canvas'),{width:800,height:600});document.body.append(c);const r=new Renderer(c,assets);r.dynamicShadows=false;
 for(let tries=0;tries<30&&!prepareWaterSurface();tries++)await new Promise(res=>setTimeout(res,80));
 const coords=[];
 for(let dy=-2;dy<=2;dy++)for(let dx=-3;dx<=3;dx++){
 if(Math.abs(dx)+Math.abs(dy)>4||dx===3&&dy===0)continue;
 const x=deep.x+dx*32,y=deep.y+dy*32;if(nativeWildIceDepthAt(t,x,y)==='water'){coords.push([x,y]);for(let i=0;i<10;i++)hitNativeWildIce(t,x,y);}
 }
 const bounds={left:deep.x-150,right:deep.x+150,top:deep.y-125,bottom:deep.y+125},perf=Object.assign(document.createElement('canvas'),{width:300,height:250}),pc=perf.getContext('2d');
 pc.translate(-bounds.left,-bounds.top);const measure=(arr,draw)=>{const s=performance.now();draw();arr.push(performance.now()-s);};const draw=()=>drawWildIceLakeDamage(pc,t,bounds,g);
 const fixed=[],moving=[];for(let i=0;i<100;i++)measure(fixed,draw);
 const original=g.time;for(let i=0;i<48;i++){g.time=original+i/6;measure(moving,draw);}g.time=original;
 const stat=arr=>{const s=arr.slice(5).sort((a,b)=>a-b);return {median:s[Math.floor(s.length*.5)],p95:s[Math.floor(s.length*.95)]};}
 r.cameraOverride={...deep,zoom:2.1};Object.assign(r.camera,r.cameraOverride);for(let i=0;i<3;i++){r.trainScene=null;r.draw(g,.016);}
 return {checks:['real native large connected opening ('+coords.length+' cells)'],images:[{name:'large-hole',data:c.toDataURL('image/png')}],shader:waterShaderStatus(),metrics:{cold:fixed[0],warm:stat(fixed),changing:stat(moving)}};
}
