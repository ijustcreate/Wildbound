const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const run=require('node:child_process').spawnSync(path.join(root,'node_modules/electron/dist/electron.exe'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:180000});
 process.stdout.write(run.stdout||'');process.stderr.write(run.stderr||'');process.exit(run.status??1);
}
const {app,BrowserWindow}=require('electron'),out=path.join(root,'test-output/whale-camera');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));app.commandLine.appendSwitch('mute-audio');app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1280,height:800,webPreferences:{backgroundThrottling:false}}),errors=[];
 w.webContents.setAudioMuted(true);w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
 try{
  await w.loadFile(path.join(root,'index.html'));await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript(`(async()=>{
   window.requestAnimationFrame=()=>0;
   const {Game}=await import('./src/core.mjs'),{Assets}=await import('./src/assets.mjs'),{Renderer}=await import('./src/render.mjs'),{generateWorld}=await import('./src/world.mjs');
   const {enterWhale,washAshore}=await import('./src/whale.mjs'),{HeroUI}=await import('./src/hero-ui.mjs');
   const assets=new Assets();await assets.load();
   const canvas=document.createElement('canvas');canvas.style.cssText='width:1200px;height:720px';document.body.append(canvas);
   const host=document.createElement('div');document.body.append(host);const ui=new HeroUI(host),r=new Renderer(canvas,assets);r.setDynamicShadows(false);
   const g=new Game(()=>.5);g.addPlayer('keyboard','P1');g.addPlayer('pad:0','P2');g.start();
   Object.assign(g,generateWorld(42,'forest'),{seed:42,environment:'forest',generatedEnvironment:'forest',phase:'play',openingBoard:false,bloom:3,event:null,weather:null,enemies:[]});
   g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;g.time=20;
   const [a,b]=g.players;Object.assign(a,{x:500,y:500});Object.assign(b,{x:530,y:500});
   const shots={};const shot=name=>{shots[name]=canvas.toDataURL();};
   enterWhale(g,a);a.whaleFade=0;ui.draw(g,r);if(host.querySelector('.room-view'))throw Error('Popup opened');
   r.draw(g,.016);if(r.splitViews?.length!==2)throw Error('Expected separate world and whale panes');shot('mixed');
   g.time=(g.whaleStartedAt||0)+31;a.roomX=160;a.roomY=350;r.draw(g,.016);shot('surge');
   const hp=b.hp;b.hp=0;r.draw(g,.016);shot('surge-full');b.hp=hp;
   a.whaleDeck=true;a.whaleCabin=true;a.roomX=455;a.roomY=280;r.draw(g,.016);shot('cabin-mixed');
   enterWhale(g,b);b.whaleFade=0;b.whaleDeck=true;b.whaleCabin=true;b.roomX=480;b.roomY=280;
   r.draw(g,.016);if(r.splitViews?.length>1)throw Error('Same cabin should fill screen');shot('cabin-full');
   b.room=null;b.x=530;b.y=500;washAshore(g,a);a.whaleFade=0;
   for(let i=0;i<25;i++)r.draw(g,.1);if(r.splitViews?.length>1)throw Error('World did not rejoin');shot('returned');
   ui.draw(g,r);if(host.querySelector('.room-view'))throw Error('Popup remained after return');
   const {enterWildLands}=await import('./src/wild-lands.mjs');
   enterWildLands(g,{persistent:true});g.trainTest.preparing=false;
   const [swimmer,shore]=g.players;Object.assign(swimmer,{x:500,y:-2000,swimming:true,whaleShore:{x:1200,y:-800}});
   Object.assign(shore,{x:3300,y:6000});enterWhale(g,swimmer);swimmer.whaleFade=0;
   r.draw(g,.016);if(r.splitViews?.length!==2)throw Error('Wild Lands and whale did not split');shot('wild-lands-mixed');
   washAshore(g,swimmer);if(swimmer.room)throw Error('Wild Lands shore return failed');
   return {shots,checks:['mixed panes','cabin pane','shared full-screen cabin','shore return and camera rejoin','Wild Lands split and shore return','no room popup']};
  })()`);
  for(const [name,data] of Object.entries(result.shots))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
  delete result.shots;result.errors=errors;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));w.destroy();app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack);w.destroy();app.exit(1);}
});
