const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{env,encoding:'utf8',timeout:180000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-buried-monarchs-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:390,height:720,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),160000);
 try{
  await w.loadFile(path.join(__dirname,'..','index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  console.log(JSON.stringify({result,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs');
 const {treasureSites}=await import('./src/treasure-sites.mjs'),{tickDiagonCritters,visitDiagonCritters}=await import('./src/diagon-critters.mjs');
 const {drawCritter}=await import('./src/diagon-critter-art.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {tickDig}=await import('./src/digging.mjs');
 const assets=wildboundPolishTest.assets,g=new Game(()=>.5,{deferWorld:true});g.addPlayer('keyboard','Treasure scout');g.start();g.persist=()=>{};g.spriteLibrary=assets.library;g.openingBoard=false;
 enterWildLands(g,{persistent:true});g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);
 const p=g.players[0];p.equipment.hand1='shovel';
 const canvas=document.createElement('canvas');canvas.style.cssText='position:fixed;inset:0;width:390px;height:720px';document.body.append(canvas);
 const r=new Renderer(canvas,assets);r.dynamicShadows=false;
 const markerCanvas=document.createElement('canvas');markerCanvas.width=64;markerCanvas.height=64;const pen=markerCanvas.getContext('2d');
 const report=[];
 for(const site of treasureSites(g).filter(s=>s.item.startsWith('buried_'))){
  Object.assign(p,{x:site.x,y:site.y+21,faceX:0,faceY:-1,attack:0,stun:0,swimming:false,jumpHeight:0,groundHeight:0,trainRide:null,room:null});
  g.trainTest.time+=1.1;tickDiagonCritters(g,.016);
  let marker;visitDiagonCritters(g,a=>{if(a.siteId===site.id)marker=a},a=>Math.hypot(a.x-site.x,a.y-site.y)<80);
  if(marker?.kind!=='monarch_butterfly')throw Error(site.id+' missing monarch');
  let orange=0;
  for(const phase of [0,.12,.24,.36,.48]){
   pen.clearRect(0,0,64,64);drawCritter(pen,{...marker,x:32,y:36,phase:0,moving:false,altitude:0},phase);
   const data=pen.getImageData(0,0,64,64).data;let frameOrange=0;
   for(let i=0;i<data.length;i+=4)if(data[i+3]>0&&data[i]>180&&data[i+1]<180&&data[i+1]>data[i+2]+30)frameOrange++;
   orange=Math.max(orange,frameOrange);
  }
  if(!orange)throw Error(site.id+' no orange monarch art');
  r.trainScene=null;r.cameraOverride={x:site.x,y:site.y,zoom:1.3};g.trainTest.noticeUntil=0;r.draw(g,.016);
  if(!p.equipment.hand1)throw Error('shovel missing');
  g.attack(p);if(!p.digTarget)throw Error(site.id+' no shovel target');p.attack=.29;tickDig(g,p);
  if(!g.loot.some(l=>l.type===site.item)||!g.trainTest.digging.found[site.id])throw Error(site.id+' no actual loot');
  report.push({id:site.id,orangePixels:orange,loot:site.item});
 }
 return report;
}
