const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const result=require('node:child_process').spawnSync(path.join(root,'node_modules/electron/dist/electron.exe'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:180000});
 process.stdout.write(result.stdout||'');process.stderr.write(result.stderr||'');process.exit(result.status??1);
}
const {app,BrowserWindow}=require('electron'),out=path.join(root,'test-output/whale-fishing');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));app.commandLine.appendSwitch('mute-audio');app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:800,webPreferences:{backgroundThrottling:false}}),errors=[];
 w.webContents.setAudioMuted(true);w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
 try{
  await w.loadFile(path.join(root,'index.html'));await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript(`(async()=>{
   window.requestAnimationFrame=()=>0;
   const {Game}=await import('./src/core.mjs'),{Assets}=await import('./src/assets.mjs'),{Renderer}=await import('./src/render.mjs'),{generateWorld}=await import('./src/world.mjs');
   const {enterWhale,whaleRoomStep}=await import('./src/whale.mjs'),{castFishing,tickFishing}=await import('./src/water-fishing.mjs');
   const assets=new Assets();await assets.load();
   const canvas=document.createElement('canvas');canvas.style.cssText='width:1200px;height:720px';document.body.append(canvas);
   const r=new Renderer(canvas,assets);r.setDynamicShadows(false);
   const g=new Game(()=>.5);const p=g.addPlayer('keyboard');g.start();
   Object.assign(g,generateWorld(42,'forest'),{seed:42,environment:'forest',generatedEnvironment:'forest',phase:'play',openingBoard:false,bloom:3,event:null,weather:null,enemies:[]});
   g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;g.time=15;
   const shots={};const shot=n=>{r.draw(g,.016);shots[n]=canvas.toDataURL();};
   enterWhale(g,p);p.whaleFade=0;shot('ship-exterior');
   Object.assign(p,{whaleDeck:true,whaleCabin:true,swimming:false,roomX:455,roomY:280});shot('ship-cabin');
   Object.assign(p,{whaleCabin:false,roomX:735,roomY:341,equipment:{hand1:'whale_fishing_pole'}});
   whaleRoomStep(g,p,{interact:true},{},.02);
   if(!p.waterFishing)throw Error('Whale cast failed');
   p.waterFishing.age=p.waterFishing.bobAt;shot('whale-bite');
   whaleRoomStep(g,p,{jump:true},{},.01);
   if(p.waterFishing||!p.inventory.some(i=>['silverfin','amber_perch','blue_darter','castaway_boot'].includes(i?.type)))throw Error('Catch failed');
   p.room=null;p.whaleFade=0;p.x=480;p.y=500;p.faceX=1;p.faceY=0;
   g.terrain=Array.from({length:2500},(_,i)=>i%50>=16?'shallow':'grass');
   g.scenery=[];g.portals=[];g.enemies=[];g.effects=[];
   const worldRenderer=new Renderer(canvas,assets);worldRenderer.setDynamicShadows(false);
   if(!castFishing(g,p))throw Error('World cast failed');
   p.waterFishing.age=p.waterFishing.bobAt;
   for(let i=0;i<25;i++)worldRenderer.draw(g,.1);
   worldRenderer.draw(g,.016);shots['world-bite']=canvas.toDataURL();
   tickFishing(g,p,{jump:true},{},.01);
   return {shots,checks:['ship exterior','cabin cutaway','whale bite and catch','world cast and bite']};
  })()`);
  for(const [name,data] of Object.entries(result.shots))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
  delete result.shots;result.errors=errors;console.log(JSON.stringify(result));w.destroy();app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack);w.destroy();app.exit(1);}
});
