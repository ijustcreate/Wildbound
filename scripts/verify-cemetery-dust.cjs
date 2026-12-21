const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),appRoot=path.resolve(process.env.WILDBOUND_VERIFY_APP||root);
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const child=spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:180000,windowsHide:true});
 process.stdout.write(child.stdout||'');process.stderr.write(child.stderr||'');if(child.error)console.error(child.error);
 process.exit(child.status??1);
}
const {app,BrowserWindow}=require('electron');
const out=path.join(root,'test-output','cemetery-dust');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-dust-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1240,height:780,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const errors=[];win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 try{
  await win.loadFile(path.join(appRoot,'index.html'),{query:{tools:'1'}});
  const images=await win.webContents.executeJavaScript('('+survey+')()');
  images.forEach((data,i)=>fs.writeFileSync(path.join(out,'night-'+i+'.png'),Buffer.from(data.split(',')[1],'base64')));
  console.log(JSON.stringify({frames:images.length,muted:win.webContents.isAudioMuted(),errors}));
  app.exit(errors.length?1:0);
 }catch(e){console.error(e);app.exit(1);}
});
async function survey(){
 await wildboundBoot.ready;
 const tools=wildboundPolishTest;
 const [{Game},{Renderer},{enterWildLands}]=await Promise.all([
  import('./src/core.mjs'),import('./src/render.mjs'),import('./src/wild-lands.mjs')
 ]);
 const frame=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;
 await new Promise(resolve=>frame(resolve));window.Worker=undefined;
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Reviewer');
 g.persist=g.onSound=()=>{};g.spriteLibrary=tools.assets.library;tools.game=g;
 if(!enterWildLands(g,{persistent:true,homeStart:true}).ok)throw Error('Enter Wild Lands');
 g.trainTest.noticeUntil=0;g.sky.elapsed=320;
 Object.assign(p,{x:3900,y:6400,trainGround:0,trainVisualLift:0,groundHeight:0,jumpHeight:0,ui:null,invuln:999});
 tools.show('play');
 const canvas=document.getElementById('game-canvas'),renderer=new Renderer(canvas,tools.assets),images=[];
 renderer.cameraOverride={x:3900,y:6400,zoom:1.4};
 for(const t of [120,120.5,121,121.5]){
  g.trainTest.time=t;renderer.draw(g,.05,{sealCapture:true});images.push(canvas.toDataURL());
 }
 return images;
}
