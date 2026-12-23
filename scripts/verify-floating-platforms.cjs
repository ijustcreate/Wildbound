const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{env,cwd:root,encoding:'utf8',timeout:150000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-floating-platforms-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:720,height:540,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),120000);
 try{
  await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  const output=path.join(root,'test-output','floating-platforms');fs.mkdirSync(output,{recursive:true});
  for(const image of result.images)fs.writeFileSync(path.join(output,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,images:result.images.map(i=>i.name),errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {floatingPlatforms,floatingRider}=await import('./src/floating-platforms.mjs');
 const {wildHomestead}=await import('./src/wild-homestead-layout.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Float explorer');g.start();g.persist=()=>{};g.onSound=()=>{};
 const assets=wildboundPolishTest.assets;g.spriteLibrary=assets.library;
 enterWildLands(g,{persistent:true,homeStart:true,finalGame:true});g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);g.enemies=[];
 const t=g.trainTest,canvas=document.createElement('canvas');canvas.style.cssText='position:fixed;inset:0;width:720px;height:540px';document.body.append(canvas);
 const r=new Renderer(canvas,assets);r.dynamicShadows=false;
 const checks=[],images=[],ok=(label,v)=>{if(!v)throw Error(label);checks.push(label);};
 function place(f){Object.assign(p,{x:f.x,y:f.y,room:null,trainRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:true,jumpHeight:0,jumpVelocity:0,groundHeight:0,ui:null});delete p.floatingPlatformId;}
 function jump(f){
  place(f);g.update(.016,{keyboard:{}});ok(f.id+' swims below deck',p.swimming&&!p.floatingPlatformId);
  g.update(.016,{keyboard:{jump:true}});
  for(let i=0;i<160&&!floatingRider(t,p);i++)g.update(.016,{keyboard:{jump:i<15}});
  ok(f.id+' actual input lands',floatingRider(t,p)&&!p.swimming);
 }
 function capture(f,name){
  r.cameraOverride={x:f.x,y:f.y,zoom:1.35};r.trainScene=null;r.draw(g,.016);
  images.push({name,data:canvas.toDataURL('image/png')});
 }
 const raft=floatingPlatforms(t)[0];ok('pool has circular raft',raft?.kind==='raft');jump(raft);capture(raft,'pool-float');
 for(let i=0;i<100&&!p.swimming;i++)g.update(.016,{keyboard:{x:1}});
 ok('step off raft into pool',p.swimming&&!p.floatingPlatformId);
 t.finalGame.opened=true;
 const logs=floatingPlatforms(t).filter(f=>f.kind==='log');ok('three sites and six logs',logs.length===6&&new Set(logs.map(f=>f.site)).size===3);
 for(const f of [logs[0],logs[2],logs[4]]){jump(f);capture(f,f.id);}
 return {checks,images};
}
