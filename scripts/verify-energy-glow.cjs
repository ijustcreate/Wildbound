const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const result=require('node:child_process').spawnSync(path.join(root,'node_modules/electron/dist/electron.exe'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:150000});
 process.stdout.write(result.stdout||'');process.stderr.write(result.stderr||'');process.exit(result.status??1);
}
const {app,BrowserWindow}=require('electron'),out=path.join(root,'test-output/energy-glow');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));app.commandLine.appendSwitch('mute-audio');app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:800,webPreferences:{backgroundThrottling:false}}),errors=[];
 w.webContents.setAudioMuted(true);w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
 try{
  await w.loadFile(path.join(root,'index.html'));await w.webContents.executeJavaScript('wildboundBoot.ready');
  const shots=await w.webContents.executeJavaScript(`(async()=>{
   window.requestAnimationFrame=()=>0;
   const {Game}=await import('./src/core.mjs'),{Assets}=await import('./src/assets.mjs'),{Renderer}=await import('./src/render.mjs'),{generateWorld}=await import('./src/world.mjs');
   const assets=new Assets();await assets.load();
   const canvas=document.createElement('canvas');canvas.style.cssText='position:fixed;left:0;top:0;width:1200px;height:720px';document.body.append(canvas);
   const r=new Renderer(canvas,assets);r.setDynamicShadows(false);
   const g=new Game(()=>.5),p=g.addPlayer('keyboard');g.start();
   Object.assign(g,generateWorld(42,'forest'),{seed:42,environment:'forest',generatedEnvironment:'forest',phase:'play',openingBoard:false,bloom:3,event:null,weather:null,enemies:[]});
   g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;
   g.scenery=[];g.portals=[];g.effects=[];g.enemies=[];
   Object.assign(p,{x:480,y:500,faceX:1,faceY:0,equipment:{hand1:'energy_blade_blue'},energyBladeActive:true});
   g.sky={elapsed:340};g.time=15;
   const shots={};const shot=name=>{
    r.cameraOverride={x:p.x,y:p.y,zoom:1};Object.assign(r.camera,r.cameraOverride);
    r.draw(g,.016);shots[name]=canvas.toDataURL();
   };
   shot('blue-night');p.equipment.hand1='sister_saber_red';shot('red-night');
   for(let i=0;i<10;i++)g.update(.05,{keyboard:{x:1}});
   if(!g.effects.some(f=>f.type==='energyMotionTail'))throw Error('Missing movement trail');
   shot('red-trail');g.attack(p);for(let i=0;i<3;i++)g.update(.05);
   shot('red-swing');return shots;
  })()`);
  for(const [name,data] of Object.entries(shots))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
  console.log(JSON.stringify({shots:Object.keys(shots),errors}));w.destroy();app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack);w.destroy();app.exit(1);}
});
