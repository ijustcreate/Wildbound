// Run with Electron from the repo root. Measure pose cadence independently of wall time.
const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const assert=require('node:assert/strict');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-stride-')));
app.commandLine.appendSwitch('mute-audio');

async function measure(){
  const {Animator}=await import('./src/animation.mjs');
  const {frameLoad}=await import('./src/simulation-cadence.mjs');
  const {playerModelFor}=await import('./src/player-motion.mjs');
  const {PLAYER_RENDER_SIZE}=await import('./src/render-settings.mjs');
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=80;
  const ctx=canvas.getContext('2d'),results=[];
  for(const heavy of [false,true])for(const walking of [true,false]){
    const animator=new Animator({}),game={};
    animator.scenePass=true;
    animator.crowdGame=game;
    if(heavy)for(let i=0;i<4;i++)frameLoad(game,.05);
    const actor={id:1,device:0,isPlayer:true,sprite:'player',x:40,y:48,
      faceX:1,faceY:0,hp:10,equipment:{},moving:true,walking};
    const action=walking?'walk':'run';
    const stride=playerModelFor(actor).clips[action].stride;
    let last,changes=0;
    for(let i=0;i<=60;i++){
      ctx.clearRect(0,0,80,80);
      animator.scenePoses.clear();
      animator.draw(ctx,{...actor,step:i/60*.13*stride},i/60,PLAYER_RENDER_SIZE);
      const image=canvas.toDataURL();
      if(i&&image!==last)changes++;
      last=image;
    }
    results.push({heavy,action,changes});
    for(const [index,pose] of [{walking:!walking},{faceX:0,faceY:1},{moving:false}].entries()){
      animator.scenePoses.clear();
      animator.draw(ctx,{...actor,step:.13*stride,...pose},(61+index)/60,PLAYER_RENDER_SIZE);
    }
  }
  return results;
}

app.whenReady().then(async()=>{
  const win=new BrowserWindow({show:false});
  win.webContents.setAudioMuted(true);
  await win.loadFile(path.resolve('index.html'));
  await win.webContents.executeJavaScript('window.wildboundBoot.ready');
  const rows=await win.webContents.executeJavaScript('('+measure.toString()+')()');
  console.table(rows);
  // Allow adjacent identical pixels, but reject 12/15 Hz holds and whole clip frames.
  for(const row of rows)assert.ok(row.changes>45,JSON.stringify(row));
  app.exit(0);
}).catch(error=>{console.error(error);app.exit(1);});
