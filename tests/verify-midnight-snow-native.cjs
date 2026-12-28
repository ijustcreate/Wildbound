const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','midnight-snow-native');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-midnight-snow-')));app.commandLine.appendSwitch('mute-audio');
const timeout=setTimeout(()=>app.exit(2),120000);
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1280,height:720,useContentSize:true,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errs=[];win.webContents.on('console-message',e=>{if(e.level==='error')errs.push(e.message)});
 const shot=async name=>{await new Promise(r=>setTimeout(r,125));fs.writeFileSync(path.join(out,name+'.png'),(await win.webContents.capturePage()).toPNG())};
 try{
 await win.loadFile(path.join(process.cwd(),'tests','felix-arcade-checkpoints.browser.html'));
 for(let i=0;i<60&&!await win.webContents.executeJavaScript('typeof window.qa!=="undefined"');i++)await new Promise(r=>setTimeout(r,100));
 const run=s=>win.webContents.executeJavaScript(s);
 const active=await run(`(async()=>{
 const {createSurvivorGame}=await import('../src/felix-arcade-survivor.mjs'),{huntSnowIntensity}=await import('../src/felix-arcade-survivor-snow.mjs');
 const cv=document.createElement('canvas');cv.style.cssText='position:fixed;inset:0;margin:auto;max-width:96vw;max-height:88vh;width:min(96vw,156vh);height:auto;image-rendering:pixelated;z-index:999999;background:#101e29';document.body.append(cv);
 const game=createSurvivorGame({seed:4321,canvas:cv});await game.assetsReady;game.start();const save=game.exportSave();
 const active=Array.from({length:44},(_,i)=>i).find(t=>huntSnowIntensity(4321,t)===1);
 save.enemies=[];save.spawnClock=99;save.burstClock=99;save.waveBanner=0;
 window.snowNative=async(x,y,t)=>{
  save.p.x=x;save.p.y=y;save.time=t;save.p.weapons.forEach(w=>w.cd=99);
  if(!game.importSave(save))throw Error('fixture import failed');
  let n=0;
  const fill=CanvasRenderingContext2D.prototype.fillRect;
  CanvasRenderingContext2D.prototype.fillRect=function(...args){if(this.fillStyle==='#ecf5f8')n++;return fill.apply(this,args)};
  try{game.draw();}finally{CanvasRenderingContext2D.prototype.fillRect=fill;}
  return {count:n,width:cv.getBoundingClientRect().width,height:cv.getBoundingClientRect().height};
 };
 return active;
 })()`);
 const checks=[];
 for(const [name,x,y,t,expect] of [['snow-shower',1700,350,active,true],['snow-clear',1700,350,0,false],['forest-during-shower',400,350,active,false],['marsh-during-shower',400,1000,active,false],['desert-during-shower',1700,1100,active,false],['snow-seam',1120,350,active,true]]){
  const data=await run(`snowNative(${x},${y},${t})`);
  if((data.count>0)!==expect||data.width<1)throw Error(name+': '+JSON.stringify(data));checks.push({name,...data});await shot(name);
 }
 win.setContentSize(390,844);
 const data=await run(`snowNative(1700,350,${active})`);if(data.count<=0||data.width<1||data.width>390)throw Error('portrait '+JSON.stringify(data));checks.push({name:'snow-portrait',...data});await shot('snow-portrait');
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,active,errors:errs,muted:win.webContents.isAudioMuted()},null,2));
 console.log(JSON.stringify({checks,active,errors:errs}));clearTimeout(timeout);app.exit(errs.length?1:0);
 }catch(e){fs.writeFileSync(path.join(out,'error.txt'),String(e.stack||e));console.error(e,errs);clearTimeout(timeout);app.exit(1);}
});
