if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const result=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{env,encoding:'utf8',timeout:120000});
 process.stdout.write(result.stdout||'');process.stderr.write(result.stderr||'');
 if(result.error)console.error(result.error);process.exit(result.status??1);
}
const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output','hollowdeep-gallery');
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1280,height:850,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 try{
  await win.loadFile(path.join(root,'index.html'));
  await win.webContents.executeJavaScript('window.wildboundBoot.ready');
  const images=await win.webContents.executeJavaScript(`(async()=>{
   window.requestAnimationFrame=()=>0;
   const {Assets}=await import('./src/assets.mjs'),{Game}=await import('./src/core.mjs'),
   {Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),
   {wildLandsTravel,wildLandsInteract}=await import('./src/wild-lands-world.mjs');
   const assets=new Assets();await assets.load();
   const g=new Game(()=>.5,{deferWorld:true});g.environment='forest';g.seed=42;
   const p=g.addPlayer('keyboard','Cave review');g.start();g.phase='play';g.openingBoard=false;
   g.persist=()=>{};g.onSound=()=>{};g.weather=null;g.time=12;g.bloom=3;g.enemies=[];g.spriteLibrary=assets.library;
   enterWildLands(g);wildLandsTravel(g,'caverns');
   const party=g.players[0];wildLandsInteract(g,party);
   if(g.trainTest.design.activeRoom!=='caverns')throw Error('Cave entry failed');
   g.trainTest.preparing=false;g.trainTest.streamDisabled=true;g.trainTest.terrainStream=null;
   const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=850;document.body.append(canvas);
   const r=new Renderer(canvas,assets),images={};
   for(const [name,x,y] of [['gallery',8000,4384],['amber',7144,4620],['lower',8800,5312]]){
    Object.assign(party,{x,y});r.camera={x,y,zoom:1};r.draw(g,0);images[name]=canvas.toDataURL();
   }return images;
  })()`);
  for(const [name,url] of Object.entries(images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(url.split(',')[1],'base64'));
  console.log(out);app.exit(0);
 }catch(e){fs.writeFileSync(path.join(out,'error.txt'),String(e.stack||e));console.error(e);app.exit(1);}
});
